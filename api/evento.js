// Recebe cada passo do funil que a página manda (navigator.sendBeacon) e soma 1 no contador do dia.
// Responde sempre 204: a página não espera resposta, e um erro aqui nunca pode atrapalhar o lead.
import { contar } from '../funil/contador.js';

export async function POST(request) {
  try {
    const texto = await request.text();
    if (texto.length > 500) return new Response(null, { status: 204 });
    await contar(JSON.parse(texto));
  } catch (e) {
    console.error('[evento]', e.message);
  }
  return new Response(null, { status: 204 });
}
