// Webhook do Copiloto no WhatsApp (API oficial da Meta).
// GET: verificação da Meta (WHATSAPP_VERIFY_TOKEN). POST: mensagens recebidas.
// Responde 200 na hora e trabalha depois (waitUntil), porque a Meta reenvia o que demora a responder.
import { waitUntil } from '@vercel/functions';
import { assinaturaValida, enviarTexto, lidaDigitando } from '../copiloto/whatsapp.js';
import * as estado from '../copiloto/estado.js';
import { itemDoWebhook, processar } from '../copiloto/fluxo.js';

// Espera depois da última mensagem antes de responder: ele costuma encaminhar várias de uma vez.
const JANELA_MS = Number(process.env.COPILOTO_JANELA_MS || 6000);
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

export function GET(request) {
  const q = new URL(request.url).searchParams;
  if (q.get('hub.mode') === 'subscribe' && q.get('hub.verify_token') && q.get('hub.verify_token') === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new Response(q.get('hub.challenge'), { status: 200 });
  }
  return new Response('proibido', { status: 403 });
}

export async function POST(request) {
  const bruto = await request.text();
  if (!assinaturaValida(bruto, request.headers.get('x-hub-signature-256'))) {
    return new Response('assinatura inválida', { status: 401 });
  }
  let corpo;
  try {
    corpo = JSON.parse(bruto);
  } catch {
    return new Response('json inválido', { status: 400 });
  }
  waitUntil(tratar(corpo).catch((e) => console.error('webhook falhou', e)));
  return new Response('ok', { status: 200 });
}

async function tratar(corpo) {
  const ultimos = new Map(); // número -> id da última mensagem deste webhook
  for (const entrada of corpo.entry || []) {
    for (const mudanca of entrada.changes || []) {
      for (const m of mudanca.value?.messages || []) {
        const wa = m.from;
        if (!(await estado.primeiraVez(m.id))) continue;
        if (!(await estado.liberado(wa))) {
          if (await estado.avisarNaoCliente(wa)) {
            await enviarTexto(wa, process.env.COPILOTO_MSG_NAO_CLIENTE || 'Oi! Este é o Copiloto do Protocolo Hermes, exclusivo para clientes. Se você já comprou, fala com o suporte que a gente libera o seu número.');
          }
          continue;
        }
        const item = itemDoWebhook(m);
        if (!item) continue;
        await lidaDigitando(m.id);
        await estado.enfileirar(wa, item);
        ultimos.set(wa, m.id);
      }
    }
  }
  await Promise.all(
    [...ultimos].map(async ([wa, id]) => {
      await espera(JANELA_MS);
      if ((await estado.ultimoId(wa)) !== id) return; // chegou mensagem mais nova: quem responde é a outra execução
      const itens = await estado.esvaziarFila(wa);
      if (itens.length) await processar(wa, itens);
    }),
  );
}
