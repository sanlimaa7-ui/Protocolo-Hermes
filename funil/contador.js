// Contador próprio do funil, para o dashboard. Usa o mesmo Redis da Upstash do Copiloto (integração da Vercel).
// Cada dia (fuso de Brasília, o mesmo da conta de anúncios) é um hash "fn:AAAA-MM-DD".
// Campo do hash: "evento|manchete|criativo|preço", valor: quantas sessões chegaram nesse passo.
// Exemplo: "InitiateCheckout|C|criativo-4|p47" → 3.

const URL_REDIS = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN_REDIS = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const GUARDA_DIAS = 400;

// Só os eventos que a página dispara. Qualquer outra coisa é ignorada, para ninguém encher o banco de lixo.
const EVENTOS = /^(PageView|QuizStart|Quiz\d{2}_[a-z0-9_]{1,30}|QuizComplete|ResultView|PlanView|VSLView|VideoPronto|SalesVisible|InitiateCheckout|VideoSemOferta)$/;

const limpa = (x, n) => String(x ?? '').replace(/[^\w.-]/g, '').slice(0, n);

// Dia no fuso de Brasília (UTC-3, sem horário de verão).
export const diaBrasilia = (ms = Date.now()) => new Date(ms - 3 * 3600e3).toISOString().slice(0, 10);

export async function pipeline(comandos) {
  const r = await fetch(`${URL_REDIS()}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN_REDIS()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(comandos),
  });
  const j = await r.json();
  if (!Array.isArray(j)) throw new Error(`Redis: ${JSON.stringify(j).slice(0, 200)}`);
  const erro = j.find((x) => x && x.error);
  if (erro) throw new Error(`Redis: ${erro.error}`);
  return j.map((x) => x.result);
}

// Recebe {e, v, c, p} da página. Devolve o campo gravado, ou null se o evento não vale.
export function campoDoEvento(corpo) {
  const ev = String(corpo?.e || '');
  if (!EVENTOS.test(ev)) return null;
  return [ev, limpa(corpo.v, 2) || '-', limpa(corpo.c, 40) || 'direto', limpa(corpo.p, 6) || '-'].join('|');
}

export async function contar(corpo, ms = Date.now()) {
  const campo = campoDoEvento(corpo);
  if (!campo) return null;
  const chave = `fn:${diaBrasilia(ms)}`;
  await pipeline([
    ['HINCRBY', chave, campo, 1],
    ['EXPIRE', chave, GUARDA_DIAS * 24 * 3600],
  ]);
  return campo;
}

// Lê os dias de "de" até "ate" (AAAA-MM-DD, inclusive). Devolve linhas {dia, evento, manchete, criativo, preco, n}.
export async function ler(de, ate) {
  const dias = [];
  for (let t = Date.parse(de + 'T12:00:00Z'); t <= Date.parse(ate + 'T12:00:00Z') && dias.length < 120; t += 864e5) {
    dias.push(new Date(t).toISOString().slice(0, 10));
  }
  if (!dias.length) return [];
  const hashes = await pipeline(dias.map((d) => ['HGETALL', `fn:${d}`]));
  const linhas = [];
  hashes.forEach((h, i) => {
    // A API REST devolve o HGETALL como lista [campo, valor, campo, valor...].
    for (let k = 0; h && k < h.length; k += 2) {
      const [evento, manchete, criativo, preco] = String(h[k]).split('|');
      linhas.push({ dia: dias[i], evento, manchete, criativo, preco, n: Number(h[k + 1]) });
    }
  });
  return linhas;
}
