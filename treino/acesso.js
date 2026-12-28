// Trava do app Treino Hermes: só entra quem comprou. Usa o mesmo Redis da Upstash do Copiloto.
// O e-mail nunca é gravado: a chave é o hash dele.
//   tr:c:<hash>  hash   id da venda → paid | refunded   (tem acesso quem tem pelo menos uma venda paid)
//   tr:s:<hash>  lista  sessões dos aparelhos. O 6º aparelho derruba o mais antigo, sem precisar de suporte.
import { createHash, randomBytes } from 'node:crypto';
import { pipeline } from '../funil/contador.js';

export const APARELHOS = 5;
export const TENTATIVAS_HORA = 20;
const hash = (x) => createHash('sha256').update(x).digest('hex');
export const limpaEmail = (x) => String(x ?? '').trim().toLowerCase();
export const emailValido = (e) => e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

// Venda da Greenn (evento saleUpdated). Devolve o que foi feito, para o log.
export async function registrarVenda(corpo) {
  if (corpo?.type !== 'sale') return 'ignorado';
  const status = corpo.currentStatus || corpo.sale?.status;
  const email = limpaEmail(corpo.client?.email), venda = String(corpo.sale?.id ?? '');
  if (!['paid', 'refunded', 'chargedback'].includes(status)) return 'ignorado';
  if (!emailValido(email) || !venda) throw new TypeError('venda sem e-mail ou sem id');
  const k = `tr:c:${hash(email)}`;
  // NX no pago: se o aviso de pago chegar repetido depois do reembolso, o reembolso continua valendo.
  await pipeline([status === 'paid' ? ['HSETNX', k, venda, 'paid'] : ['HSET', k, venda, 'refunded']]);
  return status === 'paid' ? 'liberado' : 'retirado';
}

// Liberados na mão pela variável TREINO_LIBERADOS da Vercel (e-mails separados por vírgula): o San, testes e suporte.
const naMao = (h) => (process.env.TREINO_LIBERADOS || '').split(',').map(limpaEmail).filter(Boolean).some((e) => hash(e) === h);
const pagou = (h, vendas) => naMao(h) || (vendas || []).includes('paid');

// Devolve {sessao} | {erro: 'email' | 'tentativas'}.
export async function entrar(emailDigitado, ip) {
  const email = limpaEmail(emailDigitado), t = `tr:t:${hash(String(ip))}`;
  if (!emailValido(email)) return { erro: 'email' };
  const h = hash(email);
  const [n, vendas] = await pipeline([['GET', t], ['HVALS', `tr:c:${h}`]]);
  if (Number(n) >= TENTATIVAS_HORA) return { erro: 'tentativas' };
  if (!pagou(h, vendas)) {
    // Só o erro conta: no 4G muita gente divide o mesmo IP.
    await pipeline([['SET', t, 0, 'EX', 3600, 'NX'], ['INCR', t]]);
    return { erro: 'email' };
  }
  const token = randomBytes(32).toString('hex');
  await pipeline([['LPUSH', `tr:s:${h}`, token], ['LTRIM', `tr:s:${h}`, 0, APARELHOS - 1]]);
  return { sessao: `${h}.${token}` };
}

// Confere a cada abertura: reembolso ou aparelho antigo demais perde o acesso.
export async function sessaoVale(sessao) {
  const m = /^([0-9a-f]{64})\.([0-9a-f]{64})$/.exec(sessao || '');
  if (!m) return false;
  const [pos, vendas] = await pipeline([['LPOS', `tr:s:${m[1]}`, m[2]], ['HVALS', `tr:c:${m[1]}`]]);
  return pos !== null && pagou(m[1], vendas);
}
