// Custos de produção para o painel: Higgsfield (vídeos e imagens) e ElevenLabs (vozes e trilhas). Só leitura.
// Chaves na Vercel (o San coloca): HIGGSFIELD_API_KEY (formato KEY_ID:KEY_SECRET) e ELEVENLABS_API_KEY.
// Tudo vem em dólar; o painel converte para real com a cotação do dia + IOF do cartão internacional.
//
// Higgsfield: GET /models/usage dá o custo em US$ por dia e por modelo (só gerações concluídas; falha e nsfw
//   não cobram). A própria Higgsfield avisa que pode atrasar algumas horas: o saldo oficial fica no console.
// ElevenLabs: o caixa é a assinatura (next_invoice) + excedente (current_overage). O consumo por dia
//   (usage-by-product-over-time) mostra quanto dos créditos do plano cada coisa gastou, em US$ equivalentes.

export const IOF = Number(process.env.CUSTO_IOF ?? 0.035); // IOF de compra internacional no cartão (3,5% desde 2025)
const DOLAR_FIXO = Number(process.env.COTACAO_DOLAR || 0); // se preenchido, ignora a cotação do dia

const dia = (ms) => new Date(ms).toISOString().slice(0, 10);
// Meia-noite de Brasília (UTC−3) do dia AAAA-MM-DD, em milissegundos.
const msBrasilia = (d) => Date.parse(d + 'T03:00:00Z');

// Cotação comercial do dólar (AwesomeAPI, sem chave). Guarda por 1 hora na instância.
let cache = null;
export async function cotacaoDolar() {
  if (DOLAR_FIXO) return { brl: DOLAR_FIXO, fonte: 'fixa (COTACAO_DOLAR)' };
  if (cache && Date.now() - cache.em < 3600e3) return cache.v;
  try {
    const j = await (await fetch('https://economia.awesomeapi.com.br/json/last/USD-BRL', { signal: AbortSignal.timeout(4000) })).json();
    const brl = Number(j?.USDBRL?.bid);
    if (!brl) throw new Error('sem cotação');
    cache = { em: Date.now(), v: { brl, fonte: 'dólar comercial do dia' } };
    return cache.v;
  } catch {
    return { brl: 5.5, fonte: 'estimada (falhou a cotação do dia)' };
  }
}

// Uma linha por dia e por modelo: {dia, modelo, qtd, usd}. A API aceita no máximo 31 dias por consulta.
export async function higgsfieldPorDia(de, ate, chave = process.env.HIGGSFIELD_API_KEY) {
  if (!chave) return null;
  const linhas = [];
  const fim = msBrasilia(ate) + 864e5;
  for (let ini = msBrasilia(de); ini < fim; ini += 31 * 864e5) {
    const ate31 = Math.min(fim, ini + 31 * 864e5);
    for (let page = 1; page <= 20; page++) {
      const q = new URLSearchParams({ start: new Date(ini).toISOString(), end: new Date(ate31).toISOString(), timeframe: 'day', bound_to_timeframe: 'true', limit: '100', page: String(page) });
      const r = await fetch('https://api.higgsfield.ai/models/usage?' + q, { headers: { Authorization: 'Key ' + chave, Accept: 'application/json' } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(`Higgsfield: ${j.detail || r.status}`);
      for (const b of j.time_series || []) {
        for (const x of b.results || []) {
          const usd = Number(x.cost) || 0;
          if (usd || Number(x.quantity)) linhas.push({ dia: String(b.bucket).slice(0, 10), modelo: x.model, qtd: Number(x.quantity) || 0, usd });
        }
      }
      if (!j.total || page * (j.limit || 100) >= j.total) break;
    }
  }
  return linhas.filter((l) => l.dia >= de && l.dia <= ate);
}

// Plano + consumo por dia e por produto (TTS = voz, STS = troca de voz, Music = trilha).
export async function elevenlabs(de, ate, chave = process.env.ELEVENLABS_API_KEY) {
  if (!chave) return null;
  const h = { 'xi-api-key': chave, 'Content-Type': 'application/json' };
  const rs = await fetch('https://api.elevenlabs.io/v1/user/subscription', { headers: h });
  const s = await rs.json().catch(() => ({}));
  if (!rs.ok) throw new Error(`ElevenLabs: ${s.detail?.message || s.detail || rs.status}`);
  const plano = {
    tier: s.tier,
    status: s.status,
    moeda: s.currency || 'usd',
    mensalUsd: (s.next_invoice?.amount_due_cents ?? 0) / 100,
    excedenteUsd: Number(s.current_overage?.amount || 0),
    creditosUsados: s.character_count,
    creditosLimite: s.character_limit,
    renova: s.next_character_count_reset_unix ? dia(s.next_character_count_reset_unix * 1000 - 3 * 3600e3) : null,
    periodo: s.billing_period,
  };
  const ru = await fetch('https://api.elevenlabs.io/v1/workspace/analytics/query/usage-by-product-over-time', {
    method: 'POST', headers: h,
    body: JSON.stringify({ start_time: msBrasilia(de), end_time: msBrasilia(ate) + 864e5 - 1, interval_seconds: 86400, group_by: ['product_type'], time_zone: 'America/Sao_Paulo' }),
  });
  const u = await ru.json().catch(() => ({}));
  const linhas = [];
  if (ru.ok) {
    const c = (nome) => (u.columns || []).indexOf(nome);
    const [iP, iT, iU, iC] = [c('product_type'), c('timestamp'), c('total_usage'), c('total_cost')];
    for (const r of u.rows || []) {
      const usd = Number(r[iC]) || 0, creditos = Number(r[iU]) || 0;
      if (usd || creditos) linhas.push({ dia: dia(Date.parse(r[iT]) - 3 * 3600e3), produto: r[iP], creditos, usd });
    }
  }
  return { plano, linhas: linhas.filter((l) => l.dia >= de && l.dia <= ate), consumoErro: ru.ok ? null : `consumo: ${ru.status}` };
}
