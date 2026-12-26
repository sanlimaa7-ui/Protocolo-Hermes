// Saldo da operação para o painel. Só responde com a senha certa no cabeçalho "x-senha".
// GET  /api/saldo → {inicio, receita, custos, saldo, itens:[{grupo, nome, brl, obs}], faltas, assinaturas}
// POST /api/saldo {assinaturas:[{nome, valor, moeda}]} → grava as assinaturas e devolve o saldo novo.
import { senhaCerta } from '../funil/senha.js';
import { saldo, gravarAssinaturas } from '../funil/saldo.js';

const sem = { headers: { 'Cache-Control': 'no-store' } };

export async function GET(request) {
  if (!senhaCerta(request.headers.get('x-senha'))) return Response.json({ erro: 'senha' }, { status: 401 });
  try { return Response.json(await saldo(), sem); } catch (e) { return Response.json({ erro: e.message }, { status: 502 }); }
}

export async function POST(request) {
  if (!senhaCerta(request.headers.get('x-senha'))) return Response.json({ erro: 'senha' }, { status: 401 });
  try {
    const corpo = JSON.parse((await request.text()).slice(0, 5000));
    await gravarAssinaturas(corpo.assinaturas);
    return Response.json(await saldo(), sem);
  } catch (e) { return Response.json({ erro: e.message }, { status: 400 }); }
}
