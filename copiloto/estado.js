// Memória do Copiloto no Redis da Upstash (integração da Vercel), pela API REST: sem dependência.
// A integração cria KV_REST_API_URL e KV_REST_API_TOKEN (ou UPSTASH_REDIS_REST_URL/_TOKEN) na Vercel.
// Nada de imagem ou áudio fica salvo: só o texto da conversa, as notas sobre ela e as últimas sugestões.

const URL_REDIS = () => process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN_REDIS = () => process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const UM_ANO = 400 * 24 * 3600;

export async function redis(...comando) {
  const r = await fetch(URL_REDIS(), {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN_REDIS()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(comando),
  });
  const j = await r.json();
  if (j.error) throw new Error(`Redis: ${j.error}`);
  return j.result;
}

export function usuarioVazio() {
  return { nome: '', ativa: '', mulheres: {}, criado: Date.now() };
}

export async function lerUsuario(wa) {
  const v = await redis('GET', `cop:u:${wa}`);
  return v ? JSON.parse(v) : null;
}

export async function salvarUsuario(wa, u) {
  await redis('SET', `cop:u:${wa}`, JSON.stringify(u), 'EX', UM_ANO);
}

export async function apagarUsuario(wa) {
  await redis('DEL', `cop:u:${wa}`, `cop:p:${wa}`, `cop:ult:${wa}`);
}

// true na primeira vez que o id aparece: a Meta às vezes entrega o mesmo webhook duas vezes.
export async function primeiraVez(idMensagem) {
  return (await redis('SET', `cop:m:${idMensagem}`, '1', 'NX', 'EX', 2 * 24 * 3600)) === 'OK';
}

// Fila curta por número: ele costuma encaminhar várias mensagens seguidas. Responde-se uma vez só, no fim.
export async function enfileirar(wa, item) {
  await redis('RPUSH', `cop:p:${wa}`, JSON.stringify(item));
  await redis('EXPIRE', `cop:p:${wa}`, 600);
  await redis('SET', `cop:ult:${wa}`, item.id, 'EX', 600);
}

export async function ultimoId(wa) {
  return redis('GET', `cop:ult:${wa}`);
}

export async function esvaziarFila(wa) {
  const itens = (await redis('LRANGE', `cop:p:${wa}`, 0, -1)) || [];
  await redis('DEL', `cop:p:${wa}`);
  return itens.map((x) => JSON.parse(x));
}

// Quem pode usar: os números da variável COPILOTO_LIBERADOS (piloto) e o conjunto cop:liberados (compradores).
export async function liberado(wa) {
  const lista = (process.env.COPILOTO_LIBERADOS || '').split(',').map((x) => x.replace(/\D/g, '')).filter(Boolean);
  if (lista.includes(wa)) return true;
  return (await redis('SISMEMBER', 'cop:liberados', wa)) === 1;
}

// Avisa quem não é cliente uma vez por dia, para não gastar mensagem à toa.
export async function avisarNaoCliente(wa) {
  return (await redis('SET', `cop:aviso:${wa}`, '1', 'NX', 'EX', 24 * 3600)) === 'OK';
}

// Respostas da IA por dia, para o custo não fugir do controle.
export async function contarUso(wa) {
  const dia = new Date().toISOString().slice(0, 10);
  const n = await redis('INCR', `cop:uso:${wa}:${dia}`);
  if (n === 1) await redis('EXPIRE', `cop:uso:${wa}:${dia}`, 3 * 24 * 3600);
  return n;
}
