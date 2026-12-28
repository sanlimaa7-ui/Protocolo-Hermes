// Webhook da Greenn para o app Treino Hermes: venda paga libera o e-mail; reembolso ou chargeback retira.
// A Greenn manda o token da conta no cabeçalho X-Webhook-Token; aqui ele fica na variável GREENN_TOKEN da Vercel.
// Tudo que chega aqui libera o app: no painel da Greenn, ligar este endereço só no produto ou oferta do app.
// Docs: https://apiadm.greenn.com.br/docs/api#/webhooks/saleUpdated
import { registrarVenda } from '../treino/acesso.js';
import { senhaCerta } from '../funil/senha.js';

export async function POST(request) {
  if (!senhaCerta(request.headers.get('x-webhook-token'), process.env.GREENN_TOKEN || '')) return Response.json({ erro: 'token' }, { status: 401 });
  let corpo;
  try { corpo = await request.json(); } catch { return Response.json({ erro: 'json' }, { status: 400 }); }
  try {
    const feito = await registrarVenda(corpo);
    console.log('[treino-venda]', feito, corpo?.sale?.id, corpo?.currentStatus);
    return Response.json({ feito });
  } catch (e) {
    console.error('[treino-venda]', corpo?.sale?.id, e.message);
    return Response.json({ erro: 'falhou' }, { status: e instanceof TypeError && /^venda sem/.test(e.message) ? 422 : 500 });
  }
}
