// Webhook da Greenn para o painel: cada venda paga soma 1 no dia, com o criativo, a manchete e a VSL de onde veio.
// Ligar em TODAS as ofertas do Hermes (o /api/treino-venda é só na oferta do app). Mesmo token: GREENN_TOKEN.
import { contarVenda } from '../funil/venda.js';
import { senhaCerta } from '../funil/senha.js';

export async function POST(request) {
  if (!senhaCerta(request.headers.get('x-webhook-token'), process.env.GREENN_TOKEN || '')) return Response.json({ erro: 'token' }, { status: 401 });
  let corpo;
  try { corpo = await request.json(); } catch { return Response.json({ erro: 'json' }, { status: 400 }); }
  try {
    const feito = await contarVenda(corpo);
    console.log('[venda]', feito, corpo?.sale?.id, corpo?.currentStatus);
    return Response.json({ feito });
  } catch (e) {
    console.error('[venda]', corpo?.sale?.id, e.message);
    return Response.json({ erro: 'falhou' }, { status: 500 });
  }
}
