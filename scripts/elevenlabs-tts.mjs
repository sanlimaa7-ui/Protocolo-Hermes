#!/usr/bin/env node
/**
 * elevenlabs-tts.mjs
 * Locução com a API oficial da ElevenLabs e recorte de trechos para o --audio da Higgsfield.
 *
 *   saldo    créditos restantes (grátis)
 *   vozes    vozes disponíveis (grátis)
 *   gerar    texto -> MP3 (gasta créditos; só gera com --yes)
 *   pausas   mostra onde estão as pausas de um áudio (local)
 *   cortar   recorta um trecho em WAV (local)
 *
 * Docs: https://elevenlabs.io/docs/llms.txt
 */

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const API = 'https://api.elevenlabs.io';
const DEFAULT_OUT = '~/EDIT-IA-PRO/videos/audio';
const FORMAT = 'mp3_44100_128';
const MODELS = {
  eleven_multilingual_v2: { maxChars: 10000 },
  eleven_flash_v2_5: { maxChars: 40000 },
};
const ALIASES = { multilingual: 'eleven_multilingual_v2', flash: 'eleven_flash_v2_5' };

function die(msg) { console.error(`\n✖ ${msg}\n`); process.exit(1); }

function loadEnv() {
  const file = path.join(ROOT, '.env');
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let v = m[2].trim();
    if (/^(['"]).*\1$/.test(v)) v = v.slice(1, -1);
    else v = v.replace(/\s+#.*$/, '');
    if (process.env[m[1]] === undefined) process.env[m[1]] = v;
  }
}

function parseArgs(argv) {
  const a = { _: [] };
  const flags = new Set(['yes', 'biblioteca', 'todas', 'help']);
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (!t.startsWith('--')) { a._.push(t); continue; }
    const [k, inline] = t.slice(2).split(/=(.*)/s);
    if (flags.has(k)) { a[k] = true; continue; }
    const v = inline ?? argv[++i];
    if (v === undefined) die(`Falta valor para --${k}`);
    a[k] = v;
  }
  return a;
}

async function api(urlPath, { method = 'GET', body } = {}) {
  const key = process.env.ELEVENLABS_API_KEY?.trim();
  if (!key) die('ELEVENLABS_API_KEY não definida. Cole sua chave no arquivo .env.');
  const res = await fetch(`${API}${urlPath}`, {
    method,
    redirect: 'error', // a chave nunca segue para outro host
    headers: { 'xi-api-key': key, ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) {
    const text = (await res.text()).slice(0, 500);
    const hint = res.status === 401 ? '\n  Confira a chave no .env e as permissões dela no painel da ElevenLabs.' : '';
    throw new Error(`HTTP ${res.status} em ${method} ${urlPath}: ${text}${hint}`);
  }
  return res;
}
const getJson = async (p) => (await api(p)).json();

function expandHome(p) {
  if (p === '~' || p.startsWith('~/')) return path.join(os.homedir(), p.slice(1));
  return path.resolve(process.cwd(), p);
}
const outDir = (a) => expandHome(a.out || process.env.ELEVENLABS_OUTPUT_DIR || DEFAULT_OUT);
const fmt = (n) => Number(n).toLocaleString('pt-BR');

function slug(s) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'locucao';
}

async function saldo() {
  const s = await getJson('/v1/user/subscription');
  console.log(`\nPlano    : ${s.tier} (${s.status})`);
  console.log(`Usado    : ${fmt(s.character_count)} de ${fmt(s.character_limit)} créditos`);
  console.log(`Restante : ${fmt(s.character_limit - s.character_count)}`);
  if (s.next_character_count_reset_unix) console.log(`Renova em: ${new Date(s.next_character_count_reset_unix * 1000).toLocaleDateString('pt-BR')}`);
}

const isPt = (v) => /^pt\b|portug/i.test(v.labels?.language ?? v.language ?? '')
  || (v.verified_languages ?? []).some((l) => l.language === 'pt');

function printVoice(v) {
  const l = v.labels ?? v;
  const info = [l.gender, l.age, l.accent, l.language, l.descriptive ?? l.description, l.use_case].filter(Boolean).join(', ');
  const pt = (v.verified_languages ?? []).find((x) => x.language === 'pt');
  console.log(`\n${isPt(v) ? '🇧🇷/🇵🇹 ' : ''}${v.name}  [${v.category}]`);
  console.log(`  id     : ${v.voice_id}`);
  if (info) console.log(`  perfil : ${info}`);
  if (pt) console.log(`  pt     : verificada${pt.locale ? ` (${pt.locale})` : ''}`);
  if (v.free_users_allowed !== undefined) console.log(`  plano grátis: ${v.free_users_allowed ? 'liberada' : 'não'}`);
  const preview = pt?.preview_url ?? v.preview_url;
  if (preview) console.log(`  ouvir  : ${preview}`);
}

async function vozes(a) {
  const q = new URLSearchParams({ page_size: '100' });
  if (a.busca) q.set('search', a.busca);
  if (a.biblioteca) {
    // Biblioteca pública (vozes da comunidade), filtrada por português.
    q.set('language', 'pt');
    q.set('page_size', String(Math.min(Number(a.limite ?? 20), 100)));
    const r = await getJson(`/v1/shared-voices?${q}`);
    r.voices.forEach(printVoice);
    console.log(`\n${r.voices.length} vozes da biblioteca${r.has_more ? ' (há mais; use --limite ou --busca)' : ''}.`);
    return;
  }
  const all = [];
  let token;
  do {
    if (token) q.set('next_page_token', token);
    const r = await getJson(`/v2/voices?${q}`);
    all.push(...r.voices);
    token = r.has_more ? r.next_page_token : null;
  } while (token);
  all.sort((x, y) => isPt(y) - isPt(x));
  all.forEach(printVoice);
  console.log(`\n${all.length} vozes na conta, ${all.filter(isPt).length} marcadas para português.`);
}

async function gerar(a) {
  const text = (a.texto ?? (a.arquivo ? await readFile(expandHome(a.arquivo), 'utf8') : '')).trim();
  if (!text) die('Informe --texto "..." ou --arquivo roteiro.txt');
  const voice = a.voz ?? process.env.ELEVENLABS_VOICE_ID;
  if (!voice) die('Informe --voz <voice_id> (veja em "vozes") ou defina ELEVENLABS_VOICE_ID no .env.');
  if (!/^[A-Za-z0-9]+$/.test(voice)) die('--voz deve ser o voice_id (só letras e números), não o nome.');
  const model = ALIASES[a.modelo] ?? a.modelo ?? 'eleven_multilingual_v2';
  if (!MODELS[model]) die(`--modelo inválido. Use: ${Object.keys(MODELS).join(' | ')}`);
  if (text.length > MODELS[model].maxChars) die(`Texto com ${fmt(text.length)} caracteres; o limite do ${model} é ${fmt(MODELS[model].maxChars)}.`);

  console.log(`\nModelo     : ${model}`);
  console.log(`Voz        : ${voice}`);
  console.log(`Caracteres : ${fmt(text.length)}${model === 'eleven_flash_v2_5' ? ' (Flash custa 50% menos por caractere na API)' : ''}`);
  console.log(`Saída      : ${outDir(a)}`);
  if (!a.yes) {
    console.log('\n⏸  Nada foi gerado nem cobrado. Para gerar, repita o comando com --yes.');
    return;
  }

  const body = { text, model_id: model };
  if (model === 'eleven_flash_v2_5') body.language_code = 'pt';
  const res = await api(`/v1/text-to-speech/${voice}?output_format=${FORMAT}`, { method: 'POST', body });
  const audio = Buffer.from(await res.arrayBuffer());
  const dir = outDir(a);
  await mkdir(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..+/, '').replace('T', '-');
  const base = path.join(dir, `${a.nome ? slug(a.nome) : slug(text)}_${stamp}`);
  await writeFile(`${base}.mp3`, audio);
  const cost = res.headers.get('character-cost');
  await writeFile(`${base}.json`, JSON.stringify({ voice_id: voice, model_id: model, output_format: FORMAT, characters: text.length, character_cost: cost && Number(cost), text, saved_at: new Date().toISOString() }, null, 2));
  console.log(`\n✔ Áudio salvo em ${base}.mp3${cost ? ` (custo informado: ${cost} créditos)` : ''}`);
}

function run(bin, args) {
  const r = spawnSync(bin, args, { encoding: 'utf8' });
  if (r.error) die(`Não foi possível executar ${bin}. O ffmpeg está instalado?`);
  if (r.status !== 0) die(`${bin} falhou:\n${r.stderr.slice(-600)}`);
  return r;
}

function inputFile(a) {
  if (!a.in) die('Informe --in <audio.mp3>');
  const f = expandHome(a.in);
  if (!existsSync(f)) die(`Arquivo não encontrado: ${f}`);
  return f;
}
const duration = (f) => Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).stdout);

function pausas(a) {
  const f = inputFile(a);
  const r = run('ffmpeg', ['-hide_banner', '-i', f, '-af', `silencedetect=noise=${Number(a.db ?? -35)}dB:d=${Number(a.min ?? 0.25)}`, '-f', 'null', '-']);
  console.log(`\nDuração total: ${duration(f).toFixed(2)}s\nPausas (bons pontos de corte):`);
  const starts = [...r.stderr.matchAll(/silence_start: (-?[\d.]+)/g)].map((m) => Math.max(0, Number(m[1])));
  const ends = [...r.stderr.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  if (!starts.length) console.log('  nenhuma (tente --db -30 ou --min 0.15)');
  starts.forEach((s, i) => console.log(`  ${s.toFixed(2)}s – ${ends[i]?.toFixed(2) ?? 'fim'}${ends[i] ? `  (cortar em ${((s + ends[i]) / 2).toFixed(2)})` : ''}`));
}

function cortar(a) {
  const f = inputFile(a);
  const total = duration(f);
  const start = Number(a.inicio ?? 0);
  const end = a.fim !== undefined ? Number(a.fim) : total;
  if (!(start >= 0 && end > start && start < total)) die(`Trecho inválido (--inicio/--fim em segundos; o áudio tem ${total.toFixed(2)}s).`);
  const dest = path.join(path.dirname(f), `${a.nome ? slug(a.nome) : `${path.parse(f).name}_${start}-${end.toFixed(2)}`}.wav`);
  if (existsSync(dest)) die(`Já existe: ${dest}. Use outro --nome.`);
  run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', f, '-ss', String(start), '-to', String(end), '-c:a', 'pcm_s16le', dest]);
  const len = duration(dest);
  console.log(`\n✔ Trecho salvo em ${dest} (${len.toFixed(2)}s)`);
  if (len > 30) console.log('  ⚠ Passa de 30s, o máximo de um clipe na Higgsfield. Corte em partes menores.');
  else console.log(`  Na Higgsfield use --duration ${Math.max(2, Math.ceil(len))} (wan3) ou ${Math.max(4, Math.ceil(len))} (seedance25).`);
}

function help() {
  console.log(`
Uso: node scripts/elevenlabs-tts.mjs <comando> [opções]

  saldo
  vozes   [--busca <termo>] [--biblioteca [--limite 20]]
  gerar   --voz <voice_id> (--texto "..." | --arquivo roteiro.txt)
          [--modelo multilingual|flash] [--nome <nome>] [--out <pasta>] [--yes]
  pausas  --in <audio> [--db -35] [--min 0.25]
  cortar  --in <audio> [--inicio <s>] [--fim <s>] [--nome <nome>]

Padrões: modelo eleven_multilingual_v2; saída ${DEFAULT_OUT}
`);
}

async function main() {
  loadEnv();
  const a = parseArgs(process.argv.slice(2));
  const cmd = { saldo, vozes, gerar, pausas, cortar }[a._[0]];
  if (a.help || !cmd) return help();
  await cmd(a);
}

main().catch((e) => die(e.message));
