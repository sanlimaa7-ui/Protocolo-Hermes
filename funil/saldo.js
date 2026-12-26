// Saldo da operação desde o início do Hermes: receita − (Meta Ads com imposto + IA + assinaturas).
// Ferramentas de IA por uso: Higgsfield (US$ por geração). Assinaturas: ElevenLabs (lida da API) e as que o San
// digita no painel (Claude, VTurb, Gemini...), guardadas no Redis em "dash:assinaturas".
// Dólar → real: cotação do dia + IOF do cartão internacional (funil/custos.js).
// Receita: por enquanto o valor das compras no pixel da Meta (bruto). Quando o postback da Greenn entrar, trocar pela venda líquida.
import { gastoPorDia } from './meta.js';
import { higgsfieldPorDia, elevenlabs, cotacaoDolar, IOF } from './custos.js';
import { pipeline, diaBrasilia } from './contador.js';

export const INICIO = process.env.OPERACAO_INICIO || '2026-12-16'; // decisão do San (26/12)
const CHAVE = 'dash:assinaturas';
const PADRAO = [
  { id: 'claude', nome: 'Claude (Pro)', valor: 20, moeda: 'USD' },
  { id: 'vturb', nome: 'VTurb', valor: 97, moeda: 'BRL' },
  { id: 'gemini', nome: 'Gemini (Google AI Pro)', valor: 96.99, moeda: 'BRL' },
];

export async function lerAssinaturas() {
  const [v] = await pipeline([['GET', CHAVE]]);
  try { const l = JSON.parse(v); if (Array.isArray(l)) return l; } catch {}
  return PADRAO;
}

export async function gravarAssinaturas(lista) {
  if (!Array.isArray(lista) || lista.length > 12) throw new Error('lista inválida');
  const limpa = lista.map((a, i) => ({
    id: String(a.id || 'a' + i).replace(/[^\w-]/g, '').slice(0, 20) || 'a' + i,
    nome: String(a.nome || '').trim().slice(0, 40),
    valor: Math.max(0, Math.round((Number(String(a.valor).replace(',', '.')) || 0) * 100) / 100),
    moeda: a.moeda === 'USD' ? 'USD' : 'BRL',
  })).filter((a) => a.nome);
  await pipeline([['SET', CHAVE, JSON.stringify(limpa)]]);
  return limpa;
}

// Quantas mensalidades já foram cobradas: uma no dia do início e mais uma a cada mês completo.
export function cobrancas(inicio, hoje) {
  const [a, m, d] = inicio.split('-').map(Number), [A, M, D] = hoje.split('-').map(Number);
  return Math.max(1, (A - a) * 12 + (M - m) + (D >= d ? 1 : 0));
}

const tenta = async (f) => { try { return await f(); } catch (e) { return { erro: e.message }; } };
const r2 = (x) => Math.round(x * 100) / 100;
const f2 = (x) => Number(x).toFixed(2).replace('.', ',');

export async function saldo() {
  const hoje = diaBrasilia(), n = cobrancas(INICIO, hoje);
  const [dolar, meta, hf, el, ass] = await Promise.all([
    cotacaoDolar(), tenta(() => gastoPorDia(INICIO, hoje)), tenta(() => higgsfieldPorDia(INICIO, hoje)),
    tenta(() => elevenlabs(INICIO, hoje)), tenta(lerAssinaturas),
  ]);
  const brlDe = (usd) => usd * dolar.brl * (1 + IOF);
  const itens = [], faltas = [];
  let receita = 0;
  const falta = (nome, x) => faltas.push(`${nome}: ${x === null ? 'falta a chave na Vercel' : x?.erro || 'sem dados'}`);

  if (Array.isArray(meta)) {
    receita = meta.reduce((t, l) => t + l.valorCompras, 0);
    itens.push({ grupo: 'Anúncios', nome: 'Meta Ads (com imposto)', brl: meta.reduce((t, l) => t + l.gastoComImposto, 0) });
  } else falta('Meta Ads', meta);

  if (Array.isArray(hf)) {
    const usd = hf.reduce((t, l) => t + l.usd, 0);
    itens.push({ grupo: 'IA', nome: 'Higgsfield', brl: brlDe(usd), obs: `US$ ${f2(usd)} em gerações` });
  } else falta('Higgsfield', hf);

  if (el && el.plano) {
    const p = el.plano, anual = /annual|year/i.test(String(p.periodo || ''));
    const mensal = anual ? p.mensalUsd / 12 : p.mensalUsd;
    itens.push({ grupo: 'IA', nome: `ElevenLabs (${p.tier || 'plano'})`, brl: brlDe(mensal * n + (p.excedenteUsd || 0)), obs: `${n} × US$ ${f2(mensal)}${p.excedenteUsd ? ` + US$ ${f2(p.excedenteUsd)} excedente` : ''}` });
  } else falta('ElevenLabs', el);

  const assinaturas = Array.isArray(ass) ? ass : PADRAO;
  if (!Array.isArray(ass)) falta('Assinaturas', ass);
  for (const a of assinaturas) {
    const mes = a.moeda === 'USD' ? brlDe(a.valor) : a.valor;
    itens.push({ grupo: 'Assinaturas', nome: a.nome, brl: mes * n, obs: a.valor ? `${n} × ${a.moeda === 'USD' ? 'US$ ' : 'R$ '}${f2(a.valor)}` : 'valor não informado' });
  }

  const custos = itens.reduce((t, i) => t + i.brl, 0);
  return {
    inicio: INICIO, hoje, cobrancas: n, dolar, iof: IOF,
    receita: r2(receita), receitaFonte: 'compras no pixel da Meta (valor bruto)',
    itens: itens.map((i) => ({ ...i, brl: r2(i.brl) })), custos: r2(custos), saldo: r2(receita - custos), faltas, assinaturas,
  };
}
