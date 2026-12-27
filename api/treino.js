// Entrega o conteúdo do app Treino Hermes só para quem comprou.
// GET  → conteúdo, se o aparelho já entrou (cookie). POST {email} → entra e já devolve o conteúdo.
import dados from '../treino/dados.js';
import { entrar, sessaoVale } from '../treino/acesso.js';

const COOKIE = 'hermes_treino';
const SEM_CACHE = { 'Cache-Control': 'private, no-store' };
const erro = (e, status) => Response.json({ erro: e }, { status, headers: SEM_CACHE });

export async function GET(request) {
  try {
    const c = new RegExp(`(?:^|; )${COOKIE}=([^;]+)`).exec(request.headers.get('cookie') || '')?.[1];
    return (await sessaoVale(c)) ? Response.json(dados, { headers: SEM_CACHE }) : erro('entrar', 401);
  } catch (e) {
    console.error('[treino]', e.message);
    return erro('servidor', 500);
  }
}

export async function POST(request) {
  let email;
  try {
    const t = await request.text();
    if (t.length > 500) return erro('email', 400);
    email = JSON.parse(t)?.email;
  } catch {
    return erro('email', 400);
  }
  try {
    const ip = request.headers.get('x-real-ip') || (request.headers.get('x-forwarded-for') || '').split(',')[0].trim();
    const r = await entrar(email, ip);
    if (r.erro) return erro(r.erro, r.erro === 'tentativas' ? 429 : 403);
    return Response.json(dados, { headers: { ...SEM_CACHE, 'Set-Cookie': `${COOKIE}=${r.sessao}; Path=/api/treino; Max-Age=34560000; HttpOnly; Secure; SameSite=Lax` } });
  } catch (e) {
    console.error('[treino]', e.message);
    return erro('servidor', 500);
  }
}
