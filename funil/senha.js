// Confere a senha do painel (variável DASHBOARD_SENHA da Vercel), sem vazar tempo de comparação.
import { timingSafeEqual } from 'node:crypto';

export function senhaCerta(dada) {
  const certa = process.env.DASHBOARD_SENHA || '';
  if (!certa || !dada) return false;
  const a = Buffer.from(String(dada)), b = Buffer.from(certa);
  return a.length === b.length && timingSafeEqual(a, b);
}
