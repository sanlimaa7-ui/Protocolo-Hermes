#!/usr/bin/env node
/**
 * higgsfield-avatar.mjs
 * Gera clipes curtos de avatar com a API oficial da Higgsfield e salva o MP4
 * na pasta de mídia do fluxo de motion design.
 *
 * Modos (o padrão é --dry-run, que nunca toca na rede):
 *   --dry-run          Mostra o payload, o endpoint e a pasta de saída. Não gasta nada.
 *   --estimate         Pede o custo oficial em USD (POST /estimate/...). Não gera vídeo.
 *   --run              Busca a estimativa e PARA. Só gera se também receber --yes.
 *   --run --yes        Gera de verdade (PAGO). Use só depois do "ok" explícito do usuário.
 *   --resume <id>      Retoma um request já enviado: espera terminar e baixa o vídeo.
 *
 * Docs: https://docs.higgsfield.ai/docs/llms.txt
 * Uso completo: node scripts/higgsfield-avatar.mjs --help
 */

import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const API = 'https://api.higgsfield.ai';
const DEFAULT_OUT = '~/EDIT-IA-PRO/videos'; // ~ = pasta do usuário: /Users/<você> no Mac, C:\Users\<você> no Windows
const TERMINAL = new Set(['completed', 'failed', 'nsfw', 'canceled']);

// ---------------------------------------------------------------------------
// Modelos. "wan3" é o padrão econômico para testes; "seedance25" é qualidade máxima.
// Campos conferidos na documentação oficial em 2026-12-16.
// ---------------------------------------------------------------------------
const MODELS = {
  wan3: {
    label: 'Wan 3.0 (econômico, padrão para testes)',
    base: 'alibaba/wan-3.0',
    duration: [2, 30],
    defaultResolution: '480p',
    aspects: ['16:9', '4:3', '1:1', '3:4', '9:16', 'adaptive'],
    seed: true,
    i2vAspect: true,
  },
  seedance25: {
    label: 'Seedance 2.5 (qualidade máxima)',
    base: 'bytedance/seedance-2.5',
    duration: [4, 30],
    defaultResolution: '1080p',
    aspects: ['16:9', '4:3', '1:1', '3:4', '9:16', '21:9'],
    seed: false,
    i2vAspect: false, // image-to-video do Seedance 2.5 segue a proporção da imagem
  },
};
const ALIASES = {
  'wan': 'wan3', 'wan3': 'wan3', 'wan-3': 'wan3', 'wan-3.0': 'wan3', 'wan3.0': 'wan3',
  'seedance': 'seedance25', 'seedance25': 'seedance25', 'seedance-2.5': 'seedance25', 'seedance2.5': 'seedance25',
};
const RESOLUTIONS = ['480p', '720p', '1080p'];
const WORKFLOWS = ['text-to-video', 'image-to-video', 'reference-to-video'];

const MIME = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif',
  '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4',
};

// ---------------------------------------------------------------------------
function loadEnv() {
  const file = path.join(ROOT, '.env');
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m || line.trim().startsWith('#')) continue;
    let v = m[2].trim();
    if (/^(['"]).*\1$/.test(v)) v = v.slice(1, -1);
    else v = v.replace(/\s+#.*$/, '');
    if (process.env[m[1]] === undefined) process.env[m[1]] = v;
  }
}

function parseArgs(argv) {
  const a = { images: [], audios: [] };
  const flags = new Set(['dry-run', 'estimate', 'run', 'yes', 'no-audio', 'thinking', 'help']);
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (!t.startsWith('--')) die(`Argumento inesperado: ${t}`);
    const [k, inline] = t.slice(2).split(/=(.*)/s);
    if (flags.has(k)) { a[k] = true; continue; }
    const v = inline ?? argv[++i];
    if (v === undefined) die(`Falta valor para --${k}`);
    if (k === 'image') a.images.push(v);
    else if (k === 'audio') a.audios.push(v);
    else a[k] = v;
  }
  return a;
}

function die(msg) { console.error(`\n✖ ${msg}\n`); process.exit(1); }

function apiKey() {
  const k = process.env.HIGGSFIELD_API_KEY?.trim();
  if (k) {
    if (!k.includes(':')) die('HIGGSFIELD_API_KEY deve ter o formato KEY_ID:KEY_SECRET (os dois valores do console.higgsfield.ai).');
    return k;
  }
  if (process.env.HF_API_KEY_ID && process.env.HF_API_KEY_SECRET) return `${process.env.HF_API_KEY_ID}:${process.env.HF_API_KEY_SECRET}`;
  die('HIGGSFIELD_API_KEY não definida. Cole sua chave no arquivo .env (formato KEY_ID:KEY_SECRET).');
}

async function api(method, urlPath, body, extraHeaders = {}) {
  const url = urlPath.startsWith('http') ? urlPath : `${API}/${urlPath.replace(/^\//, '')}`;
  const res = await fetch(url, {
    method,
    headers: { Authorization: `Key ${apiKey()}`, 'Content-Type': 'application/json', Accept: 'application/json', ...extraHeaders },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = { raw: text }; }
  if (!res.ok) throw new Error(`HTTP ${res.status} em ${method} ${url}: ${text.slice(0, 500)}`);
  return json;
}

// Aceita "~/..." e caminhos relativos à raiz do repo.
function expandHome(p) {
  if (p === '~' || p.startsWith('~/')) return path.join(os.homedir(), p.slice(1));
  return path.resolve(ROOT, p);
}

const isUrl = (s) => /^https?:\/\//i.test(s);

async function uploadFile(p) {
  const abs = path.resolve(process.cwd(), p);
  await stat(abs).catch(() => die(`Arquivo não encontrado: ${p}`));
  const ext = path.extname(abs).toLowerCase();
  const contentType = MIME[ext];
  if (!contentType) die(`Tipo de arquivo não suportado para upload: ${ext}`);
  const up = await api('POST', 'files/generate-upload-url', { content_type: contentType });
  const bytes = await readFile(abs);
  // Nunca mandar a chave da Higgsfield para a URL pré-assinada do storage.
  const put = await fetch(up.upload_url, { method: 'PUT', headers: up.upload_headers ?? { 'Content-Type': contentType }, body: bytes });
  if (!put.ok) throw new Error(`Upload falhou (${put.status}) para ${p}`);
  console.log(`  ↑ upload ok: ${p}`);
  return up.public_url;
}

async function resolveMedia(list, { offline }) {
  const out = [];
  for (const item of list) out.push(isUrl(item) ? item : offline ? `<upload:${item}>` : await uploadFile(item));
  return out;
}

function slug(s) {
  return (s || 'avatar').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'avatar';
}

function buildRequest(a, model, images, audios) {
  const workflow = a.workflow ?? (audios.length ? 'reference-to-video' : images.length ? 'image-to-video' : 'text-to-video');
  if (!WORKFLOWS.includes(workflow)) die(`--workflow inválido. Use: ${WORKFLOWS.join(', ')}`);

  const duration = Number(a.duration ?? 5);
  const [dmin, dmax] = model.duration;
  if (!Number.isInteger(duration) || duration < dmin || duration > dmax) die(`--duration deve ser inteiro entre ${dmin} e ${dmax} para ${model.label}.`);

  const resolution = a.resolution ?? model.defaultResolution;
  if (!RESOLUTIONS.includes(resolution)) die(`--resolution inválida. Use: ${RESOLUTIONS.join(', ')}`);

  const aspect = a.aspect ?? '9:16';
  if (!model.aspects.includes(aspect)) die(`--aspect inválido para ${model.label}. Use: ${model.aspects.join(', ')}`);

  if (!a.prompt && workflow !== 'image-to-video') die('--prompt é obrigatório.');

  const body = { duration, resolution, generate_audio: !a['no-audio'] };
  if (a.prompt) body.prompt = a.prompt;

  if (workflow === 'text-to-video') {
    body.aspect_ratio = aspect;
  } else if (workflow === 'image-to-video') {
    if (images.length !== 1) die('image-to-video precisa de exatamente uma --image (primeiro frame do avatar).');
    body.image_url = images[0];
    if (a['end-image']) body.end_image_url = a['end-image'];
    if (model.i2vAspect) body.aspect_ratio = aspect;
    else if (a.aspect) console.warn(`  ⚠ ${model.label} image-to-video ignora --aspect: a proporção segue a imagem enviada.`);
  } else {
    if (!images.length && !audios.length) die('reference-to-video precisa de pelo menos uma --image ou --audio.');
    if (images.length) body.image_urls = images;
    if (audios.length) body.audio_urls = audios;
    body.aspect_ratio = aspect;
  }
  if (a.seed !== undefined) {
    if (!model.seed) console.warn(`  ⚠ ${model.label} não aceita --seed; ignorado.`);
    else body.seed = Number(a.seed);
  }
  if (a.thinking && model === MODELS.wan3) body.enable_thinking = true;

  return { workflow, endpoint: `${model.base}/${workflow}`, body };
}

// Quando a API não manda o total, só a tabela por segundo, calcula taxa × duração.
// Só vale para o texto que declara exatamente essa fórmula; qualquer outro formato
// (ex.: cobrança por token ou pela entrada) devolve null e a resposta crua é exibida.
function costFromTable(desc, { resolution, duration }) {
  if (typeof desc !== 'string') return null;
  if (!/USD per video second/i.test(desc) || !/selected rate × output duration in seconds/i.test(desc)) return null;
  const rate = desc.match(new RegExp(`\\b${resolution}:\\s*\\$(\\d+(?:\\.\\d+)?)`, 'i'));
  return rate ? { usd: Number(rate[1]) * duration, rate: Number(rate[1]) } : null;
}

async function estimate(endpoint, body) {
  const r = await api('POST', `estimate/${endpoint}`, body);
  const usd = r.usd ?? r.cost_usd ?? r.price ?? r.amount;
  if (usd !== undefined) return { usd: Number(usd), raw: r };
  const calc = costFromTable(r.pricing_description, body);
  return { usd: calc?.usd ?? null, rate: calc?.rate, raw: r };
}

function printSummary({ model, req, outDir, mode }) {
  const b = req.body;
  console.log(`\n=== Higgsfield · ${mode} ===`);
  console.log(`Modelo      : ${model.label}`);
  console.log(`Endpoint    : POST ${API}/${req.endpoint}`);
  console.log(`Fluxo       : ${req.workflow}`);
  console.log(`Duração     : ${b.duration}s`);
  console.log(`Resolução   : ${b.resolution}`);
  console.log(`Proporção   : ${b.aspect_ratio ?? '(segue a imagem)'}`);
  console.log(`Áudio gerado: ${b.generate_audio ? 'sim' : 'não'}`);
  console.log(`Pasta saída : ${outDir}${existsSync(outDir) ? '' : ' (será criada)'}`);
  console.log('Payload     :', JSON.stringify(b, null, 2));
}

async function poll(statusUrl, { intervalMs = 5000, timeoutMs = 20 * 60 * 1000 } = {}) {
  const t0 = Date.now();
  let last;
  while (Date.now() - t0 < timeoutMs) {
    const s = await api('GET', statusUrl);
    if (s.status !== last) { console.log(`  status: ${s.status}`); last = s.status; }
    if (TERMINAL.has(s.status)) { if (s.status !== "completed") console.log(`  request_id resposta: ${JSON.stringify(s).slice(0, 500)}`); return s; }
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error(`Tempo esgotado esperando ${statusUrl}. Retome depois com --resume <request_id>.`);
}

async function download(result, outDir, baseName, meta) {
  const url = result.video?.url ?? result.videos?.[0]?.url;
  if (!url) throw new Error(`Request terminou sem video.url: ${JSON.stringify(result).slice(0, 400)}`);
  await mkdir(outDir, { recursive: true });
  const file = path.join(outDir, `${baseName}.mp4`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download falhou (${res.status})`);
  await writeFile(file, Buffer.from(await res.arrayBuffer()));
  await writeFile(path.join(outDir, `${baseName}.json`), JSON.stringify({ ...meta, request_id: result.request_id, video_url: url, expires_at: result.expires_at, saved_at: new Date().toISOString() }, null, 2));
  console.log(`\n✔ Clipe salvo em ${path.relative(process.cwd(), file) || file}`);
  console.log('  (os arquivos na Higgsfield expiram em 7 dias; a cópia local é a definitiva)');
  return file;
}

function help() {
  console.log(`
Uso: node scripts/higgsfield-avatar.mjs [modo] [opções]

Modos (padrão: --dry-run)
  --dry-run             Só mostra o que seria enviado. Sem rede, sem custo.
  --estimate            Consulta o custo oficial em USD. Não gera nada.
  --run                 Mostra a estimativa e para (pede --yes para gerar).
  --run --yes           GERA DE VERDADE (pago). Só após o "ok" do usuário.
  --resume <request_id> Espera um request já enviado e baixa o vídeo.

Opções
  --model <wan3|seedance25>   padrão: wan3 (econômico). seedance25 = qualidade máxima
  --prompt "<texto>"          descrição da cena/fala do avatar
  --image <arquivo|URL>       foto do avatar (1 = image-to-video; com --audio = reference-to-video)
  --audio <arquivo|URL>       áudio da fala (WAV/MP3) para sincronizar a boca (reference-to-video)
  --end-image <URL>           último frame (image-to-video)
  --workflow <text-to-video|image-to-video|reference-to-video>  força o fluxo
  --duration <s>              padrão 5 (wan3: 2–30, seedance25: 4–30)
  --aspect <9:16|16:9|1:1|4:3|3:4|...>  padrão 9:16
  --resolution <480p|720p|1080p>  padrão: wan3=480p, seedance25=1080p
  --out <pasta>               padrão: $HIGGSFIELD_OUTPUT_DIR ou ${DEFAULT_OUT}
  --name <nome>               nome-base do arquivo (sem extensão)
  --seed <n>                  só wan3
  --no-audio                  não gerar trilha de áudio
  --thinking                  ativa "deep thinking" (só wan3)
`);
}

// ---------------------------------------------------------------------------
async function main() {
  loadEnv();
  const a = parseArgs(process.argv.slice(2));
  if (a.help) return help();

  const outDir = expandHome(a.out || process.env.HIGGSFIELD_OUTPUT_DIR || DEFAULT_OUT);

  if (a.resume) {
    const s = await poll(`requests/${a.resume}/status`);
    if (s.status !== 'completed') die(`Request ${a.resume} terminou como "${s.status}" (falhas e nsfw não são cobrados).`);
    await download(s, outDir, a.name ?? `resume-${a.resume}`, { resumed: true });
    return;
  }

  const key = ALIASES[(a.model ?? 'wan3').toLowerCase()];
  if (!key) die(`--model inválido. Use: ${Object.keys(MODELS).join(', ')}`);
  const model = MODELS[key];
  const mode = a.run ? 'run' : a.estimate ? 'estimate' : 'dry-run';

  const images = await resolveMedia(a.images, { offline: mode === 'dry-run' });
  const audios = await resolveMedia(a.audios, { offline: mode === 'dry-run' });
  const req = buildRequest(a, model, images, audios);
  printSummary({ model, req, outDir, mode });

  if (mode === 'dry-run') {
    console.log('\n(dry-run) Nada foi enviado. Para ver o custo oficial: troque --dry-run por --estimate.\n');
    return;
  }

  const est = await estimate(req.endpoint, req.body);
  const usdTxt = est.usd != null && !Number.isNaN(est.usd) ? `US$ ${est.usd.toFixed(4)}${est.rate ? ` (calculado: ${req.body.duration}s × US$ ${est.rate}/s em ${req.body.resolution})` : ''}` : `(resposta: ${JSON.stringify(est.raw)})`;
  console.log(`\nCusto estimado: ${usdTxt}`);

  if (mode === 'estimate') return;
  if (!a.yes) {
    console.log('\n⏸  Parado antes de gerar. Mostre modelo, duração, resolução e custo ao usuário.');
    console.log('   Só depois do "ok" dele, rode o mesmo comando com --yes.\n');
    return;
  }

  console.log('\n▶ Enviando geração PAGA...');
  const sub = await api('POST', req.endpoint, req.body, { 'Idempotency-Key': randomUUID() });
  console.log(`  request_id: ${sub.request_id}`);
  const result = await poll(sub.status_url ?? `requests/${sub.request_id}/status`);
  if (result.status !== 'completed') die(`Geração terminou como "${result.status}" (falhas e nsfw não são cobrados).`);

  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..+/, '').replace('T', '-');
  const baseName = `${a.name ?? slug(a.prompt)}_${key}_${req.body.duration}s_${(req.body.aspect_ratio ?? 'img').replace(':', 'x')}_${stamp}`;
  await download(result, outDir, baseName, { model: key, endpoint: req.endpoint, body: req.body, estimated_usd: est.usd });
}

main().catch((e) => die(e.message));
