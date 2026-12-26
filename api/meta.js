// Gasto da Meta para o painel. Só responde com a senha certa no cabeçalho "x-senha".
// GET /api/meta?de=2026-12-25&ate=2026-12-31 → {imposto, linhas:[{dia, criativo, anuncio, campanha, gasto, ...}], unicos:{ad_id: cliques únicos}}
// Sem META_TOKEN na Vercel devolve {semToken:true}: o painel mostra o aviso e segue com o resto.
import { senhaCerta } from '../funil/senha.js';
import { gastoPorDia, unicosPorAnuncio, IMPOSTO } from '../funil/meta.js';
import { diaBrasilia } from '../funil/contador.js';

const DATA = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(request) {
  if (!senhaCerta(request.headers.get('x-senha'))) return Response.json({ erro: 'senha' }, { status: 401 });
  const q = new URL(request.url).searchParams;
  const hoje = diaBrasilia();
  const de = DATA.test(q.get('de') || '') ? q.get('de') : hoje;
  const ate = DATA.test(q.get('ate') || '') ? q.get('ate') : hoje;
  try {
    const [linhas, unicos] = await Promise.all([gastoPorDia(de, ate), unicosPorAnuncio(de, ate)]);
    if (linhas === null) return Response.json({ semToken: true, imposto: IMPOSTO });
    return Response.json({ de, ate, imposto: IMPOSTO, linhas, unicos }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return Response.json({ erro: e.message }, { status: 502 });
  }
}
