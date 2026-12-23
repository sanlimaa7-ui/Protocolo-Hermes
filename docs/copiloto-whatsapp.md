# Copiloto no WhatsApp: como ligar

O Copiloto é um número de WhatsApp nosso. O cliente encaminha para ele as mensagens dela (texto, foto, áudio ou print). O bot responde com o termômetro, 3 opções prontas (uma por mensagem, para copiar fácil) e os botões "Mandei a 1ª/2ª/3ª".

Usa a **API oficial da Meta**: o número do cliente não é conectado a nada e não corre risco de bloqueio.

## Onde está o código

| O quê | Arquivo |
|---|---|
| Webhook que a Meta chama | `api/whatsapp.js` |
| Prompt do cérebro (as leis das Mensagens Magnéticas) | `copiloto/prompt.js` |
| Chamada ao Claude e transcrição de áudio | `copiloto/cerebro.js` |
| Fluxo: memória por mulher, botões, respostas | `copiloto/fluxo.js` |
| Memória no Redis | `copiloto/estado.js` |
| Envio pelo WhatsApp | `copiloto/whatsapp.js` |
| Teste sem rede | `node scripts/copiloto-teste.mjs` |

O site do funil não muda: o bot só acrescenta o endereço `/api/whatsapp`.

## Passo a passo do piloto (com o número de teste grátis da Meta)

O número de teste da Meta conversa com até 5 números cadastrados. Para o piloto, isso basta: não precisa de chip.

### 1. Merge do PR
O webhook precisa de um endereço fixo e público. As prévias da Vercel pedem login, e a Meta não consegue entrar nelas. Por isso, o bot só funciona depois do merge, em `https://protocolohermes.vercel.app/api/whatsapp`. O merge não muda nada na página.

### 2. Memória (Redis)
Vercel → projeto → **Storage** → **Create Database** → **Upstash for Redis** (plano grátis) → conectar ao projeto. As variáveis `KV_REST_API_URL` e `KV_REST_API_TOKEN` aparecem sozinhas.

### 3. Chave do Claude
console.anthropic.com → **API Keys** → criar → colar na Vercel como `ANTHROPIC_API_KEY`. Coloque créditos em **Billing** e, se quiser, um limite de gasto mensal.

### 4. Meta: portfólio separado (importante)
Crie um **portfólio novo** em business.facebook.com (ex.: "Copiloto Hermes"). **Não use o da SANAPSE EDUC.** Se a Meta implicar com o WhatsApp, a conta de anúncios fica protegida.

### 5. Meta: o app
1. developers.facebook.com → **Meus apps** → **Criar app** → caso de uso **WhatsApp** (conectar-se com clientes) → escolha o portfólio novo.
2. **WhatsApp → Configuração da API**: aparece o número de teste. Em "Para", cadastre o seu WhatsApp (chega um código).
3. Copie o **Identificador do número de telefone** → Vercel `WHATSAPP_PHONE_ID`.
4. **Configurações do app → Básico → Chave secreta do app** → Vercel `WHATSAPP_APP_SECRET`.

### 6. Meta: token permanente
Configurações do negócio (do portfólio novo) → **Usuários do sistema** → **Adicionar** (administrador) → **Atribuir ativos**: o app e a conta do WhatsApp → **Gerar token**, sem validade, com as permissões `whatsapp_business_messaging` e `whatsapp_business_management` → Vercel `WHATSAPP_TOKEN`.

### 7. As outras variáveis na Vercel
- `WHATSAPP_VERIFY_TOKEN`: invente uma senha (ex.: `hermes-copiloto-2026`). A mesma vai no passo 8.
- `COPILOTO_LIBERADOS`: o seu número com DDI, só dígitos (ex.: `5511999990000`). Para liberar mais gente no piloto, separe por vírgula.
- Opcional: `ELEVENLABS_API_KEY` (a mesma do `.env`), para o bot transcrever áudios.

Depois de salvar as variáveis: **Deployments → Redeploy** do último deploy de produção.

### 8. Ligar o webhook
Meta → WhatsApp → **Configuração** → Webhook → **Editar**:
- URL de callback: `https://protocolohermes.vercel.app/api/whatsapp`
- Token de verificação: o mesmo de `WHATSAPP_VERIFY_TOKEN`
- **Verificar e salvar**. Depois, em "Campos do webhook", **assinar `messages`**.

### 9. Testar
Do seu WhatsApp, mande "oi" para o número de teste. Chegam as boas-vindas. Depois encaminhe mensagens reais de uma conversa e veja as opções.

Se nada chegar: Vercel → projeto → **Logs**, filtrando por `/api/whatsapp`.

## Comandos que o cliente pode usar
- Encaminhar mensagens dela, prints, fotos e áudios.
- Escrever normalmente: "quero chamar ela pra sair", "ela é enfermeira", "agora é a Ana, do trabalho".
- Tocar em **Mandei a 1ª/2ª/3ª** depois de mandar.
- **APAGAR TUDO**: apaga tudo o que o bot sabe dele (LGPD).

## Custos (dezembro de 2026)
- **Claude:** o modelo padrão é o Claude Opus 5.5 ($4 por milhão de tokens de entrada e $20 por milhão de saída). Cada resposta deve custar em torno de 3 a 5 centavos de dólar. É uma estimativa: o valor real aparece no log `uso` de cada chamada. O Claude Haiku 5.5 ($0,10 e $0,50) sai umas 40 vezes mais barato. Para trocar, basta definir `COPILOTO_MODELO=claude-haiku-5-5` na Vercel, sem mexer no código. Vale comparar os dois no piloto, com os mesmos prints.
- **WhatsApp:** 1.000 mensagens de serviço grátis por mês **por número** (somando todos os clientes). Depois, R$ 0,035 por mensagem. Cada resposta com 3 opções gasta 5 mensagens.
- **Limite:** 60 respostas da IA por cliente por dia (`COPILOTO_LIMITE_DIA`).

## Antes de vender (depois do piloto)
1. **Número de verdade:** um chip novo, que nunca teve WhatsApp, cadastrado no app. Depois, verificação do negócio e o nome de exibição ("Copiloto Hermes").
2. **Política do WhatsApp:** a política proíbe "facilitar serviços de namoro online". O Copiloto é coaching de comunicação, não um app de namoro, mas é zona cinzenta. Descreva o negócio como assistente de comunicação e conversas.
3. **Liberar compradores sozinho:** ligar o postback da Greenn (venda aprovada) para incluir o número do comprador em `cop:liberados`. Ainda não está feito.
4. **Termos de uso e privacidade:** as mensagens dela passam pelo bot. O bot não guarda imagem nem áudio, só o texto da conversa e as notas, e o cliente pode apagar tudo com "APAGAR TUDO".
