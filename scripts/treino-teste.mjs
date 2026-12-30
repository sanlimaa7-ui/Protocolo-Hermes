// Testa a trava do app Treino Hermes sem internet e sem tocar no Redis de verdade: node scripts/treino-teste.mjs
const B = new Map();
const cmd = {
  GET: (k) => B.get(k) ?? null,
  SET: (k, v, ...o) => (o.includes('NX') && B.has(k) ? null : (B.set(k, String(v)), 'OK')),
  INCR: (k) => { const n = Number(B.get(k) || 0) + 1; B.set(k, String(n)); return n; },
  HSET: (k, f, v) => { B.set(k, { ...B.get(k), [f]: v }); return 1; },
  HSETNX: (k, f, v) => (B.get(k)?.[f] ? 0 : (B.set(k, { ...B.get(k), [f]: v }), 1)),
  HVALS: (k) => Object.values(B.get(k) || {}),
  LPUSH: (k, v) => { B.set(k, [v, ...(B.get(k) || [])]); return 1; },
  LTRIM: (k, a, b) => { B.set(k, (B.get(k) || []).slice(a, b + 1)); return 'OK'; },
  LPOS: (k, v) => { const i = (B.get(k) || []).indexOf(v); return i < 0 ? null : i; },
};
process.env.KV_REST_API_URL = 'https://redis.teste'; process.env.KV_REST_API_TOKEN = 'x';
process.env.DASHBOARD_SENHA = 'painel';
let caiu = false;
const rede = globalThis.fetch;
globalThis.fetch = async (u, o) => {
  if (!String(u).startsWith('https://redis.teste')) return rede(u, o);
  if (caiu) throw new Error('redis fora do ar');
  return Response.json(JSON.parse(o.body).map(([c, ...a]) => ({ result: cmd[c](...a) })));
};
console.log = ((l) => (...a) => String(a[0]).startsWith('[') || l(...a))(console.log); console.error = () => {};

export const app = await import('../api/treino.js');
export const greenn = await import('../api/treino-venda.js');
const U = 'https://x/api/treino';
export const venda = (email, id, currentStatus, token = 'tk', mais = {}) => greenn.POST(new Request(U, { method: 'POST', headers: { 'x-webhook-token': token }, body: JSON.stringify({ type: 'sale', event: 'saleUpdated', currentStatus, sale: { id }, client: { email }, ...mais }) }));
const entra = (email, ip = '1.1.1.1') => app.POST(new Request(U, { method: 'POST', headers: { 'x-real-ip': ip }, body: JSON.stringify({ email }) }));
const abre = (cookie) => app.GET(new Request(U, { headers: cookie ? { cookie } : {} }));
const ck = (r) => r.headers.get('set-cookie').split(';')[0];

if (process.argv[1]?.endsWith('treino-teste.mjs')) {
  let falhas = 0;
  const T = (n, v) => { if (!v) falhas++; console.log(v ? 'ok   ' : 'FALHA', n); };
  T('sem GREENN_TOKEN nada passa, nem a senha do painel', (await venda('a@a.com', 1, 'paid', 'painel')).status === 401 && (await venda('a@a.com', 1, 'paid', '')).status === 401);
  process.env.GREENN_TOKEN = 'tk';
  T('token errado: 401', (await venda('a@a.com', 1, 'paid', 'xx')).status === 401 && (await entra('a@a.com')).status === 403);
  T('sem cookie: 401 e sem conteúdo', (await abre()).status === 401 && !(await (await abre()).text()).includes('LICOES'));
  T('Pix aguardando não libera', (await venda('a@a.com', 1, 'waiting_payment')).status === 200 && (await entra('a@a.com')).status === 403);
  T('outro tipo de aviso é ignorado', (await (await venda('a@a.com', 1, 'paid', 'tk', { type: 'lead' })).json()).feito === 'ignorado');
  await venda(' Ana@A.com ', 1, 'paid');
  const r = await entra('ana@a.COM '), c1 = ck(r);
  T('pagou: entra, mesmo com maiúscula e espaço', r.status === 200 && ((d) => d.LICOES.length === 7 && d.EXTRAS.length === 8)(await r.json()));
  T('cookie protegido', /HttpOnly; Secure; SameSite=Lax/.test(r.headers.get('set-cookie')));
  T('abre de novo com o cookie', (await abre(c1)).status === 200 && (await abre(`outro=1; ${c1}`)).status === 200);
  T('cookie adulterado: 401', (await abre(c1.slice(0, -1) + (c1.endsWith('0') ? '1' : '0'))).status === 401 && (await abre('hermes_treino=abc')).status === 401);
  T('e-mail nunca fica gravado', !JSON.stringify([...B]).toLowerCase().includes('ana@'));
  const cs = []; for (let i = 0; i < 5; i++) cs.push(ck(await entra('ana@a.com')));
  T('6º aparelho derruba só o mais antigo', (await abre(c1)).status === 401 && (await abre(cs[0])).status === 200 && (await abre(cs[4])).status === 200);
  await venda('ana@a.com', 1, 'refunded');
  T('reembolso tira o acesso na hora', (await abre(cs[4])).status === 401 && (await entra('ana@a.com')).status === 403);
  await venda('ana@a.com', 1, 'paid');
  T('aviso de pago atrasado não desfaz o reembolso', (await abre(cs[4])).status === 401);
  await venda('ana@a.com', 2, 'paid');
  T('comprou de novo: volta', (await abre(cs[4])).status === 200);
  await venda('bia@a.com', 7, 'paid'); await venda('bia@a.com', 8, 'paid'); await venda('bia@a.com', 7, 'chargedback');
  T('duas compras, uma estornada: continua', (await entra('bia@a.com')).status === 200);
  T('venda sem e-mail: 422', (await venda('', 9, 'paid')).status === 422);
  T('corpo inválido: 400', (await app.POST(new Request(U, { method: 'POST', body: '{' }))).status === 400 && (await app.POST(new Request(U, { method: 'POST', body: 'null' }))).status === 403);
  process.env.TREINO_LIBERADOS = 'San@x.com, teste@x.com';
  const cs2 = await entra('san@x.com');
  T('liberado na mão entra', cs2.status === 200 && (await abre(ck(cs2))).status === 200);
  process.env.TREINO_LIBERADOS = '';
  T('tirou da lista: sai', (await abre(ck(cs2))).status === 401);
  for (let i = 0; i < 20; i++) await entra(`n${i}@a.com`, '9.9.9.9');
  T('20 erros por hora bloqueiam aquele IP, e só ele', (await entra('bia@a.com', '9.9.9.9')).status === 429 && (await entra('bia@a.com', '8.8.8.8')).status === 200);
  caiu = true;
  T('Redis fora do ar: 500, nunca libera', (await abre(c1)).status === 500 && (await entra('bia@a.com')).status === 500 && (await venda('z@a.com', 3, 'paid')).status === 500);
  if (falhas) { console.log(falhas, 'falha(s)'); process.exit(1); }
}
