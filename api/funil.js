// Leitura do contador do funil, para o dashboard. Só responde com a senha certa no cabeçalho "x-senha".
// A senha fica na variável DASHBOARD_SENHA da Vercel (o San cadastra; nunca vai para o Git nem para o chat).
// GET /api/funil?de=2026-12-25&ate=2026-12-31  →  {linhas:[{dia, evento, manchete, criativo, preco, n}]}
import { timingSafeEqual } from 'node:crypto';
import { ler, diaBrasilia } from '../funil/contador.js';

const senhaCerta = (dada) => {
  const certa = process.env.DASHBOARD_SENHA || '';
  if (!certa || !dada) return false;
  const a = Buffer.from(String(dada)), b = Buffer.from(certa);
  return a.length === b.length && timingSafeEqual(a, b);
};

const DATA = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(request) {
  if (!senhaCerta(request.headers.get('x-senha'))) {
    return Response.json({ erro: 'senha' }, { status: 401 });
  }
  const q = new URL(request.url).searchParams;
  const hoje = diaBrasilia();
  const de = DATA.test(q.get('de') || '') ? q.get('de') : hoje;
  const ate = DATA.test(q.get('ate') || '') ? q.get('ate') : hoje;
  try {
    return Response.json({ de, ate, linhas: await ler(de, ate) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return Response.json({ erro: e.message }, { status: 500 });
  }
}
