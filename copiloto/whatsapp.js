// API oficial do WhatsApp (Cloud API da Meta). Variáveis na Vercel:
// WHATSAPP_TOKEN (token permanente do usuário do sistema), WHATSAPP_PHONE_ID (id do número),
// WHATSAPP_APP_SECRET (chave secreta do app, para conferir a assinatura do webhook),
// WHATSAPP_API_VERSION (opcional, padrão v23.0).
import crypto from 'node:crypto';

const base = () => `https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION || 'v23.0'}`;
const auth = () => ({ Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}` });

async function enviar(corpo) {
  const r = await fetch(`${base()}/${process.env.WHATSAPP_PHONE_ID}/messages`, {
    method: 'POST',
    headers: { ...auth(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', ...corpo }),
  });
  if (!r.ok) throw new Error(`WhatsApp ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return r.json();
}

export const enviarTexto = (para, texto) =>
  enviar({ recipient_type: 'individual', to: para, type: 'text', text: { body: texto.slice(0, 4096), preview_url: false } });

// Até 3 botões de resposta, título de até 20 caracteres.
export const enviarBotoes = (para, texto, botoes) =>
  enviar({
    recipient_type: 'individual',
    to: para,
    type: 'interactive',
    interactive: {
      type: 'button',
      body: { text: texto.slice(0, 1024) },
      action: { buttons: botoes.slice(0, 3).map((b) => ({ type: 'reply', reply: { id: b.id, title: b.titulo.slice(0, 20) } })) },
    },
  });

// Marca como lida e mostra "digitando..." enquanto a IA pensa. Falha aqui não pode travar a resposta.
export async function lidaDigitando(idMensagem) {
  try {
    await enviar({ status: 'read', message_id: idMensagem, typing_indicator: { type: 'text' } });
  } catch (e) {
    console.warn('digitando falhou', e.message);
  }
}

// Baixa foto ou áudio que ele mandou. Devolve { bytes, mime }.
export async function baixarMidia(idMidia) {
  const meta = await fetch(`${base()}/${idMidia}`, { headers: auth() });
  if (!meta.ok) throw new Error(`mídia ${meta.status}`);
  const { url, mime_type } = await meta.json();
  const arq = await fetch(url, { headers: auth() });
  if (!arq.ok) throw new Error(`download ${arq.status}`);
  return { bytes: Buffer.from(await arq.arrayBuffer()), mime: mime_type };
}

// Confere que o webhook veio mesmo da Meta (cabeçalho X-Hub-Signature-256).
export function assinaturaValida(corpoBruto, cabecalho) {
  const segredo = process.env.WHATSAPP_APP_SECRET;
  if (!segredo || !cabecalho?.startsWith('sha256=')) return false;
  const esperado = crypto.createHmac('sha256', segredo).update(corpoBruto, 'utf8').digest('hex');
  const recebido = cabecalho.slice(7);
  return esperado.length === recebido.length && crypto.timingSafeEqual(Buffer.from(esperado), Buffer.from(recebido));
}
