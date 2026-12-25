// Custos de produção (Higgsfield + ElevenLabs) para o painel. Só responde com a senha certa no cabeçalho "x-senha".
// GET /api/custos?de=2026-12-01&ate=2026-12-31 → {dolar, iof, higgsfield:{linhas}|{semChave}|{erro}, elevenlabs:{plano, linhas}|...}
// Sem a chave de uma ferramenta, ela volta {semChave:true} e o painel segue com a outra.
import { senhaCerta } from '../funil/senha.js';
import { higgsfieldPorDia, elevenlabs, cotacaoDolar, IOF } from '../funil/custos.js';
import { diaBrasilia } from '../funil/contador.js';

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const tenta = async (f) => {
  try { const v = await f(); return v === null ? { semChave: true } : v; } catch (e) { return { erro: e.message }; }
};

export async function GET(request) {
  if (!senhaCerta(request.headers.get('x-senha'))) return Response.json({ erro: 'senha' }, { status: 401 });
  const q = new URL(request.url).searchParams;
  const hoje = diaBrasilia();
  const de = DATA.test(q.get('de') || '') ? q.get('de') : hoje;
  const ate = DATA.test(q.get('ate') || '') ? q.get('ate') : hoje;
  const [dolar, hf, el] = await Promise.all([
    cotacaoDolar(),
    tenta(async () => { const l = await higgsfieldPorDia(de, ate); return l && { linhas: l }; }),
    tenta(() => elevenlabs(de, ate)),
  ]);
  return Response.json({ de, ate, dolar, iof: IOF, higgsfield: hf, elevenlabs: el }, { headers: { 'Cache-Control': 'no-store' } });
}
