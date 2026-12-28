// Vendas da Greenn no painel. Guarda só a soma do dia: nada de nome, e-mail ou telefone.
// Entra nos mesmos hashes do contador (fn:AAAA-MM-DD), com dois campos por origem:
//   "Venda|manchete|criativo|VSL"       vendas pagas (reembolso e chargeback descontam)
//   "VendaCent|manchete|criativo|VSL"   valor líquido em centavos (o que sobra depois da taxa da Greenn)
// Nada disso vai para a Meta: o Purchase é restrito pela categoria do pixel e não deve ser enviado por fora.
import { pipeline, diaBrasilia } from './contador.js';

const DIAS = 400 * 24 * 3600;
const limpa = (x, n) => String(x ?? '').replace(/[^\w.-]/g, '').slice(0, n);
const centavos = (x) => Math.round((Number(x) || 0) * 100);

// A página manda utm_content = hermes-<manchete>-<VSL> e utm_term = criativo-N. Sem o "hermes-" a venda não é deste funil.
export function origem(corpo) {
  const m = Object.fromEntries((Array.isArray(corpo?.saleMetas) ? corpo.saleMetas : []).map((x) => [x.meta_key, x.meta_value]));
  const c = /^hermes-([A-Z])-([\w]{1,6})$/.exec(m.utm_content || '');
  if (!c || m.utm_source === 'teste') return null;
  return [c[1], limpa(m.utm_term, 40) || 'direto', c[2]].join('|');
}

export async function contarVenda(corpo) {
  if (corpo?.type !== 'sale') return 'ignorado';
  const s = corpo.sale || {}, status = corpo.currentStatus || s.status, id = limpa(s.id, 30);
  const volta = ['refunded', 'chargedback'].includes(status);
  if (!id || (status !== 'paid' && !volta)) return 'ignorado';
  const o = origem(corpo);
  if (!o) return 'fora do funil';
  // A devolução desconta no dia da venda, para a receita daquele dia ficar certa.
  const pago = Date.parse(s.paid_at || ''), k = `fn:${diaBrasilia(Number.isNaN(pago) ? Date.now() : pago)}`;
  // A marca, a soma e o valor entram juntos: aviso repetido não soma duas vezes, e falha no meio não perde a venda.
  const [r] = await pipeline([['EVAL', LUA, 3, `vd:${id}`, k, `vd:v:${id}`, volta ? 'volta' : 'paga', o, centavos(s.seller_balance), s.bump_id ? 0 : 1, DIAS]]);
  return r;
}

const LUA = `
local e = redis.call('GET', KEYS[1])
if ARGV[1] == 'paga' then
  if e then return 'repetida' end
  redis.call('SET', KEYS[1], 'paga', 'EX', ARGV[5])
  redis.call('SET', KEYS[3], ARGV[3], 'EX', ARGV[5])
  redis.call('HINCRBY', KEYS[2], 'Venda|' .. ARGV[2], ARGV[4])
  redis.call('HINCRBY', KEYS[2], 'VendaCent|' .. ARGV[2], ARGV[3])
  redis.call('EXPIRE', KEYS[2], ARGV[5])
  return 'contada'
end
if e == 'volta' then return 'repetida' end
redis.call('SET', KEYS[1], 'volta', 'EX', ARGV[5])
if e ~= 'paga' then return 'devolvida sem venda' end
local v = redis.call('GET', KEYS[3]) or 0
redis.call('HINCRBY', KEYS[2], 'Venda|' .. ARGV[2], -tonumber(ARGV[4]))
redis.call('HINCRBY', KEYS[2], 'VendaCent|' .. ARGV[2], -tonumber(v))
return 'descontada'`;
