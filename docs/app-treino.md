# App Treino Hermes: acesso só para comprador

Página: `/treino`. O cliente entra com o e-mail da compra, uma vez por aparelho.

| Parte | Arquivo |
|---|---|
| Conteúdo (lições, gabarito, Skill) | `treino/dados.js`, fora de `public/` |
| Regras de acesso | `treino/acesso.js` |
| Entrega o conteúdo a quem entrou | `api/treino.js` |
| Recebe a venda da Greenn | `api/treino-venda.js` |
| Teste sem internet | `node scripts/treino-teste.mjs` |

## Como funciona

- Venda paga libera o e-mail. Reembolso ou chargeback tira o acesso na próxima vez que o app abrir com internet.
- Cada compra vale para 5 aparelhos. O 6º derruba o mais antigo.
- O e-mail não fica gravado, só o hash dele.
- Não há código de confirmação: quem souber o e-mail de um comprador consegue entrar. O limite é de 20 erros por hora por conexão.

## Ligar

1. **Vercel → Settings → Environment Variables:**
   - `GREENN_TOKEN`: o token de webhook da conta na Greenn. Colar só na Vercel, nunca no chat.
   - `TREINO_LIBERADOS`: e-mails liberados na mão, separados por vírgula (o seu, testes e suporte).
   - O Redis (`KV_REST_API_URL` e `KV_REST_API_TOKEN`) já existe. Para testar no preview, marcar também o ambiente Preview nas quatro.
   - Fazer um novo deploy depois de salvar.
2. **Greenn → Produtos → Meus Produtos → engrenagem → Entrega e integrações → Adicionar entrega → Webhook:**
   - URL: `https://protocolohermes.vercel.app/api/treino-venda`
   - Eventos: Venda Paga, Venda Reembolsada e Chargeback realizado.
   - Escolher só a oferta do app: tudo que chega nesse endereço libera o app.
3. **E-mail de entrega da Greenn:** mandar o link `https://protocolohermes.vercel.app/treino`.
