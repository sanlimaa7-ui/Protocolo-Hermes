// Testa a contagem de vendas sem internet: node scripts/venda-teste.mjs
// O script Lua roda aqui numa versão equivalente em JS; o Lua de verdade precisa de um teste no preview.
const B = new Map(); let caiu = false, cmds = [];
const soma = (k, f, n) => B.set(k, { ...B.get(k), [f]: (B.get(k)?.[f] || 0) + Number(n) });
const evalua = (_lua, _n, id, dia, val, tipo, o, cent, qtd) => {
  const e = B.get(id);
  if (tipo === 'paga') { if (e) return 'repetida'; B.set(id, 'paga'); B.set(val, cent); soma(dia, 'Venda|' + o, qtd); soma(dia, 'VendaCent|' + o, cent); return 'contada'; }
  if (e === 'volta') return 'repetida'; B.set(id, 'volta'); if (e !== 'paga') return 'devolvida sem venda';
  soma(dia, 'Venda|' + o, -qtd); soma(dia, 'VendaCent|' + o, -B.get(val)); return 'descontada';
};
process.env.KV_REST_API_URL = 'https://redis.teste'; process.env.KV_REST_API_TOKEN = 'x';
globalThis.fetch = async (u, o) => { if (!String(u).startsWith('https://redis.teste')) throw new Error('rede: ' + u); if (caiu) throw new Error('fora'); const c = JSON.parse(o.body); cmds.push(...c); return Response.json(c.map(([, ...a]) => ({ result: evalua(...a) }))); };
const log = console.log; console.log = (...a) => String(a[0]).startsWith('[') || log(...a); console.error = () => {};
const { POST } = await import('../api/venda.js');
const meta = (o) => Object.entries(o).map(([meta_key, meta_value]) => ({ meta_key, meta_value }));
const UTM = { utm_content: 'hermes-C-v41', utm_term: 'criativo-4', utm_source: 'meta' };
const manda = async (id, currentStatus, m = UTM, sale = {}, token = 'tk') => { const r = await POST(new Request('https://x/api/venda', { method: 'POST', headers: { 'x-webhook-token': token }, body: JSON.stringify({ type: 'sale', currentStatus, sale: { id, seller_balance: 35.01, paid_at: '2026-12-28T12:21:51.000000Z', ...sale }, client: { name: 'Fulano', email: 'f@f.com' }, saleMetas: Array.isArray(m) ? m : meta(m) }) })); return r.status === 200 ? (await r.json()).feito : r.status; };
let falhas = 0; const T = (n, v) => { if (!v) falhas++; log(v ? 'ok   ' : 'FALHA', n); };
const dia = () => B.get('fn:2026-12-28') || {};
T('sem GREENN_TOKEN: 401', await manda(1, 'paid') === 401);
process.env.GREENN_TOKEN = 'tk';
T('token errado: 401', await manda(1, 'paid', UTM, {}, 'x') === 401);
T('venda paga soma 1 e R$ 35,01', await manda(1, 'paid') === 'contada' && dia()['Venda|C|criativo-4|v41'] === 1 && dia()['VendaCent|C|criativo-4|v41'] === 3501);
T('aviso repetido não soma', await manda(1, 'paid') === 'repetida' && dia()['Venda|C|criativo-4|v41'] === 1);
T('Pix aguardando não conta', await manda(2, 'waiting_payment') === 'ignorado');
T('outro produto ou sem origem não conta', await manda(3, 'paid', {}) === 'fora do funil' && await manda(3, 'paid', []) === 'fora do funil');
T('compra de teste não conta', await manda(4, 'paid', { ...UTM, utm_source: 'teste' }) === 'fora do funil');
T('sem anúncio vira direto', await manda(5, 'paid', { utm_content: 'hermes-D-app47' }) === 'contada' && dia()['Venda|D|direto|app47'] === 1);
T('order bump soma receita, não venda', await manda(6, 'paid', UTM, { bump_id: 9, seller_balance: 15 }) === 'contada' && dia()['Venda|C|criativo-4|v41'] === 1 && dia()['VendaCent|C|criativo-4|v41'] === 5001);
T('reembolso desconta venda e valor, uma vez', await manda(1, 'refunded', UTM, { seller_balance: 0 }) === 'descontada' && await manda(1, 'refunded') === 'repetida' && dia()['Venda|C|criativo-4|v41'] === 0 && dia()['VendaCent|C|criativo-4|v41'] === 1500);
T('pago atrasado depois do reembolso não volta', await manda(1, 'paid') === 'repetida');
T('venda às 23h de Brasília fica no dia certo', await manda(7, 'paid', UTM, { paid_at: '2026-12-30T02:00:00.000000Z' }) === 'contada' && !!B.get('fn:2026-12-29'));
caiu = true; T('Redis fora: 500, a venda não some calada', await manda(8, 'paid') === 500); caiu = false;
T('nada pessoal vai para o banco', !/Fulano|f@f/.test(JSON.stringify([...B]) + JSON.stringify(cmds)));
log(falhas ? falhas + ' falha(s)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
