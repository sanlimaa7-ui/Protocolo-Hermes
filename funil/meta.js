// Gasto e resultados dos anúncios, pela API de Marketing da Meta (só leitura).
// Precisa de META_TOKEN na Vercel: token de usuário do sistema com a permissão ads_read na conta SANAPSE EDUC.
// O Gerenciador mostra o gasto SEM imposto. Desde 01/01/2026 a Meta cobra PIS/COFINS (9,25%) + ISS (2,9%)
// "por dentro": imposto = 12,15% do total pago, então total pago = gasto ÷ (1 − 0,1215).
// Fonte: https://www.facebook.com/business/help/471651647527469

export const CONTA = process.env.META_CONTA || '1372609094017983';
export const IMPOSTO = Number(process.env.META_IMPOSTO || 0.1215);
const VERSAO = process.env.META_API_VERSION || 'v24.0';

export const comImposto = (gasto) => gasto / (1 - IMPOSTO);

// O anúncio se chama "criativo-4 – mentalistas" e o link leva utm_term=criativo-4: é assim que o gasto
// encontra as visitas do contador do funil.
export const criativoDoAnuncio = (nome) => (String(nome || '').match(/criativo-\d+/i) || [String(nome || 'sem-nome')])[0].toLowerCase();

const acao = (lista, ...tipos) => {
  for (const t of tipos) {
    const a = (lista || []).find((x) => x.action_type === t);
    if (a) return Number(a.value) || 0;
  }
  return 0;
};

// Uma linha por anúncio e por dia, de "de" até "ate" (AAAA-MM-DD, fuso da conta = Brasília).
export async function gastoPorDia(de, ate, token = process.env.META_TOKEN) {
  if (!token) return null;
  const q = new URLSearchParams({
    level: 'ad',
    time_increment: '1',
    time_range: JSON.stringify({ since: de, until: ate }),
    fields: 'ad_id,ad_name,adset_name,campaign_name,spend,impressions,inline_link_clicks,actions,action_values',
    limit: '500',
    access_token: token,
  });
  let url = `https://graph.facebook.com/${VERSAO}/act_${CONTA}/insights?${q}`;
  const linhas = [];
  for (let paginas = 0; url && paginas < 20; paginas++) {
    const r = await fetch(url);
    const j = await r.json();
    if (j.error) throw new Error(`Meta: ${j.error.message}`);
    for (const x of j.data || []) {
      const gasto = Number(x.spend) || 0;
      linhas.push({
        dia: x.date_start,
        criativo: criativoDoAnuncio(x.ad_name),
        adId: x.ad_id,
        anuncio: x.ad_name,
        conjunto: x.adset_name,
        campanha: x.campaign_name,
        gasto,
        gastoComImposto: Math.round(comImposto(gasto) * 100) / 100,
        impressoes: Number(x.impressions) || 0,
        cliques: Number(x.inline_link_clicks) || 0,
        ic: acao(x.actions, 'offsite_conversion.fb_pixel_initiate_checkout', 'initiate_checkout'),
        compras: acao(x.actions, 'offsite_conversion.fb_pixel_purchase', 'purchase'),
        valorCompras: acao(x.action_values, 'offsite_conversion.fb_pixel_purchase', 'purchase'),
      });
    }
    url = j.paging?.next || null;
  }
  return linhas;
}

// Cliques únicos no link por anúncio, no período inteiro (somar os únicos de cada dia contaria
// duas vezes quem clicou em dias diferentes). É o "custo por clique no link único" do Gerenciador.
export async function unicosPorAnuncio(de, ate, token = process.env.META_TOKEN) {
  if (!token) return null;
  const q = new URLSearchParams({
    level: 'ad',
    time_range: JSON.stringify({ since: de, until: ate }),
    fields: 'ad_id,unique_inline_link_clicks',
    limit: '500',
    access_token: token,
  });
  let url = `https://graph.facebook.com/${VERSAO}/act_${CONTA}/insights?${q}`;
  const unicos = {};
  for (let paginas = 0; url && paginas < 20; paginas++) {
    const j = await (await fetch(url)).json();
    if (j.error) throw new Error(`Meta: ${j.error.message}`);
    for (const x of j.data || []) unicos[x.ad_id] = Number(x.unique_inline_link_clicks) || 0;
    url = j.paging?.next || null;
  }
  return unicos;
}
