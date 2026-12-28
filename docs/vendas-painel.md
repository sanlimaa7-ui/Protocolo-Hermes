# Vendas da Greenn no painel

A Meta não recebe a compra: o evento `Purchase` está na lista de eventos restritos do pixel, por causa da categoria que ela deu a ele. Por isso a venda não aparece no Gerenciador. O painel conta a venda direto da Greenn, com o criativo, a manchete e a VSL de origem.

| Parte | Arquivo |
|---|---|
| Recebe a venda da Greenn | `api/venda.js` |
| Soma no dia | `funil/venda.js` |
| Teste sem internet | `node scripts/venda-teste.mjs` |

## Ligar

1. **Vercel → Settings → Environment Variables:** `GREENN_TOKEN` = o token de webhook da conta na Greenn (o mesmo do app). Colar só na Vercel. Depois, fazer um novo deploy.
2. **Greenn → Produtos → Meus Produtos → engrenagem → Entrega e integrações → Adicionar entrega → Webhook:**
   - URL: `https://protocolohermes.vercel.app/api/venda`
   - Eventos: Venda Paga, Venda Reembolsada e Chargeback realizado.
   - Em todas as ofertas do Hermes. O `/api/treino-venda` continua só na oferta do app.

## Regras

- Só entra venda com `utm_content=hermes-<manchete>-<VSL>`. Compra feita no modo teste não conta.
- Receita = valor líquido, já sem a taxa da Greenn. Reembolso desconta no dia da venda.
- Nenhum dado do comprador é gravado, e nada é enviado à Meta.
