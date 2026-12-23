// Cérebro do Copiloto: uma chamada ao Claude por rodada, com saída em JSON (structured outputs).
// Variáveis na Vercel: ANTHROPIC_API_KEY; opcionais COPILOTO_MODELO (padrão claude-opus-5-5) e
// COPILOTO_ESFORCO (low | medium | high; padrão medium). Transcrição de áudio: ELEVENLABS_API_KEY (opcional).
import Anthropic from '@anthropic-ai/sdk';
import { SISTEMA } from './prompt.js';

let cliente;
const claude = () => (cliente ??= new Anthropic());

const texto = { type: 'string' };
export const ESQUEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['nome_usuario', 'mulher', 'mulher_nova', 'notas_novas', 'lidas', 'tipo', 'termometro', 'sinais', 'agora', 'opcoes', 'quando', 'nao_mande', 'texto'],
  properties: {
    nome_usuario: texto,
    mulher: texto,
    mulher_nova: { type: 'boolean' },
    notas_novas: { type: 'array', items: texto },
    lidas: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['de', 'texto'],
        properties: { de: { type: 'string', enum: ['ela', 'ele'] }, texto },
      },
    },
    tipo: { type: 'string', enum: ['sugestoes', 'esperar', 'mensagem'] },
    termometro: { type: 'string', enum: ['QUENTE', 'MORNA', 'FRIA', 'ENROLANDO', ''] },
    sinais: texto,
    agora: texto,
    opcoes: {
      type: 'array',
      items: { type: 'object', additionalProperties: false, required: ['estilo', 'texto'], properties: { estilo: texto, texto } },
    },
    quando: texto,
    nao_mande: texto,
    texto,
  },
};

// conteudo: blocos da mensagem do usuário (texto + imagens), montados em fluxo.js.
// Devolve o objeto do ESQUEMA, ou null se o modelo recusou.
export async function pensar(conteudo) {
  const modelo = process.env.COPILOTO_MODELO || 'claude-opus-5-5';
  const pedido = {
    model: modelo,
    max_tokens: 16000,
    // O prompt de sistema é fixo: fica em cache entre as chamadas e custa menos.
    system: [{ type: 'text', text: SISTEMA, cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: conteudo }],
    output_config: { effort: process.env.COPILOTO_ESFORCO || 'medium', format: { type: 'json_schema', schema: ESQUEMA } },
  };
  // Se o filtro de segurança recusar, a API tenta de novo em outro modelo recomendado (não existe no Haiku).
  if (!modelo.startsWith('claude-haiku')) {
    pedido.betas = ['server-side-fallback-2026-07-01'];
    pedido.fallbacks = 'default';
  }
  const resposta = await claude().beta.messages.create(pedido);

  if (resposta.stop_reason === 'refusal') {
    console.warn('recusa', resposta.stop_details?.category ?? null);
    return null;
  }
  if (resposta.stop_reason === 'max_tokens') throw new Error('resposta cortada (max_tokens)');
  const bloco = resposta.content.find((b) => b.type === 'text');
  if (!bloco) throw new Error('resposta sem texto');
  console.log('uso', JSON.stringify({ modelo: resposta.model, ...resposta.usage }));
  return validar(JSON.parse(bloco.text));
}

// O formato já vem garantido pela API; aqui só se arruma o que o prompt pede e o esquema não expressa.
export function validar(r) {
  r.opcoes = (r.opcoes || []).filter((o) => o.texto?.trim()).slice(0, 3);
  if (r.tipo === 'sugestoes' && r.opcoes.length === 0) r.tipo = r.texto ? 'mensagem' : 'esperar';
  for (const o of r.opcoes) o.texto = o.texto.trim().replace(/^["“]|["”]$/g, '');
  return r;
}

// Áudio que ele encaminhou vira texto (ElevenLabs Scribe). Sem chave, devolve null e a IA pede um resumo.
export async function transcrever({ bytes, mime }) {
  if (!process.env.ELEVENLABS_API_KEY) return null;
  const form = new FormData();
  form.append('model_id', process.env.ELEVENLABS_STT_MODELO || 'scribe_v2');
  form.append('language_code', 'por');
  form.append('file', new Blob([bytes], { type: mime }), 'audio.ogg');
  const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
    method: 'POST',
    headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY },
    body: form,
  });
  if (!r.ok) {
    console.warn('transcrição falhou', r.status);
    return null;
  }
  return (await r.json()).text?.trim() || null;
}
