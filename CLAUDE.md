# Protocolo Hermes

Funil de Direct Response low ticket: anúncio no Meta → quiz "Teste do Paradoxo" → página de resultado → página da VSL → checkout.
Os vídeos são 100% IA (Higgsfield + voz) com motion design em código.
O usuário (San) escreve em português: responda sempre em português, em frases curtas e diretas.

Este arquivo é lido em toda conversa do Claude Code aberta nesta pasta (VS Code, terminal ou app).
Ele é o mapa da operação. Quando algo mudar (link de checkout, versão da VSL, variação vencedora), atualize aqui.

## Onde está cada coisa

| O quê | Onde |
|---|---|
| Site do funil (quiz + resultado + VSL + vendas) | `public/index.html`, publicado em https://protocolohermes.vercel.app |
| Deploy | Automático: todo push no `main` do GitHub sobe na Vercel. Cada branch/PR ganha um preview |
| Script de avatar da Higgsfield | `scripts/higgsfield-avatar.mjs` (seção abaixo) |
| Script de locução da ElevenLabs | `scripts/elevenlabs-tts.mjs` (seção abaixo) |
| Chaves de API | `.env` na raiz (nunca vai para o Git). Modelo em `.env.example` |
| Pasta de edição de vídeo (skills, APIs, clipes) | `~/EDIT-IA-PRO` (Mac: `/Users/<você>/EDIT-IA-PRO`, Windows: `C:\Users\<você>\EDIT-IA-PRO`). Fica fora do repo e é liberada pelo `.claude/settings.local.json` |
| Clipes gerados | `~/EDIT-IA-PRO/videos` |
| Roteiros da Mini-VSL | `VSL Texto/` neste PC (não vai para o Git) e projeto no claude.ai (`mini-vsl/`). Em 2026-12-18: v22 aprovada (abertura nova); a v27 foi gravada e montada (3 preços, escassez pelo preço promocional, sem vagas). Em 2026-12-19: **v35 é a atual** (produto: "Protocolo Hermes: o Gabarito das Abordagens Invertidas"), 14 falas novas para o San gravar e inserir no áudio da v27; revelação do preço perto de 6:50. Em 2026-12-22: v36 (saiu "e pela confiança que ele passa") e v37 (saiu "porque o valor real é R$ 197" no aviso de sair para decidir depois; o R$ 197 continua na ancoragem). Ainda em 2026-12-22: v38 (garantia regravada pelo San: "é só pedir o reembolso… sem nenhuma burocracia… eu não mereço o seu dinheiro suado"; a VSL ficou com 9:35) e v39 (volta a fala "o homem que usa as palavras com leveza… tem a resposta na ponta da língua… é nesse que ela não para de pensar", da v11, antes de "Esse é o paradoxo"; o San vai gravar e converter para o Elvis). Em 2026-12-23: v40 (o depoimento do André vira o do Caio, 36 anos; a página mostra os dois) e **v41 é a atual** ("ela com certeza vai rir" vira "ela vai rir", cortado da gravação, sem regravar). Em 2026-12-26: **v43 no ar** (versão curta, 6:16, preço em 4:35; vídeo todo em desenho no estilo dos criativos, voz da ElevenLabs igual à dos anúncios; só R$ 37,90, vídeo VTurb `6b2fc325…`) |
| Bônus do Hermes (3 PDFs) | `VSL Texto/Bonus/` neste PC (não vai para o Git). Fonte: `fonte/montar.py`. Não podem entregar o conteúdo dos order bumps (Mensagens Magnéticas, Noite a Dois, Controle Total/Kegel) |
| Order bumps (capas) | `VSL Texto/Order bumps/capas/` (não vai para o Git). Fonte: `capa.html?c=1..4` (4 = capa do upsell), print com o Chrome headless em 1080×1080 |
| Upsell Copiloto de Conversas | `VSL Texto/Upsell Copiloto/` (não vai para o Git): o código (`Copiloto de Conversas - codigo.txt`, a fonte que vale), o guia em PDF (fonte `fonte/montar.py`, que lê o código do .txt) e a capa |
| Guia de configuração do VS Code | `docs/configurar-vscode-windows.md` |
| App Treino Hermes (`/treino`, só para comprador) | `public/treino/` (tela) + `treino/` (conteúdo e acesso) + `api/treino*.js`. Guia: `docs/app-treino.md`. Teste: `node scripts/treino-teste.mjs` |
| Copiloto no WhatsApp (upsell) | `api/whatsapp.js` + `copiloto/`. Guia de ligar: `docs/copiloto-whatsapp.md`. Teste: `node scripts/copiloto-teste.mjs` |

## As 6 etapas do funil e como o Claude opera cada uma

1. **Páginas e testes A/B.** Editar `public/index.html`. Desde 2026-12-22 o funil é um só, o do Paradoxo de Aristóteles (objeto `BASE`, era a variação E), porque é o que casa com a VSL. O teste A/B muda só a manchete da primeira tela: manchetes no objeto `VAR` (campo `h1`; peso 0 desliga uma). Desde 2026-12-28 só 2 no ar: C (Paradoxo, a da 1ª venda) e D ("Não é altura, aparência nem dinheiro"). Foto da tela 1: Gabriel no estúdio (`IMGS.gabriel`, a da 1ª venda); a selfie de celular fica de reserva para o teste de imagem. Para testar sem sujar os números: `?teste=1` (sem pixel e sem dashboard). Ordem dos próximos testes, segundo a aula de low ticket: manchete, depois imagem, depois o texto do botão. Decidir pela venda, não pelo clique na primeira tela. `?v=X` força uma variação, `#rascunho` pula o atraso e mostra o seletor. **Modo teste:** `?teste=1` (fica salvo no navegador; `?teste=0` desliga; o `#rascunho` também liga) não carrega o pixel, não conta no dashboard e manda `utm_source=teste` ao checkout. Testar sempre assim. O VTurb e o pixel da Greenn no checkout ainda contam a visita. Toda mudança vai num branch com PR: o preview da Vercel serve para o San testar antes do merge.
2. **VSL.** Roteiro aprovado → narração (ElevenLabs) → clipes de avatar (Higgsfield) → motion design em código → montagem com ffmpeg. Saída em `~/EDIT-IA-PRO`. São 3 vídeos iguais, um por preço: gravar a narração uma vez e refazer só as 4 falas com preço. Depois do áudio, ajustar o `delay` de cada preço em `OFERTAS` (`public/index.html`).
3. **Criativos de anúncio.** Mesmo pipeline da VSL, em 9:16 e 4:5, com ganchos curtos. Subir com o conector da Meta (`ads_creative_upload_media`).
4. **Campanhas no Meta Ads.** Pelo conector oficial da Meta (aparece no `/mcp` como `claude.ai Meta Ads`). Conta: **SANAPSE EDUC (1372609094017983)**. Tudo é criado **PAUSADO**.
5. **Análise.** Conector da Meta (insights e pixel) + eventos do pixel por variação. Responder sempre com: gasto, CPM, CTR, custo por QuizStart, taxa quiz→checkout, InitiateCheckout e compra por variação, e em que tela do quiz o lead sai (eventos `QuizNN` no pixel, `QuizNN_id` no dashboard).
6. **Escala.** Sugerir aumento/corte de orçamento com base nos números. O San aprova cada mudança de verba.

## Rastreamento

- Pixel do Meta: **1908072566872786** (no topo do script de `public/index.html`). Não usar o GTM: o GTM do portfólio é de outro negócio.
- Eventos com parâmetro `variant`: PageView, QuizStart, QuizNN (um por tela, só o número), QuizComplete, ResultView, SalesVisible, InitiateCheckout.
- Desde 2026-12-26: a Meta pôs o pixel na categoria **Dificuldades pessoais**. Isso bloqueia InitiateCheckout, AddToCart e AddPaymentInfo no navegador, e todo evento personalizado novo fica parado até o San confirmar em Configurações → Controles de dados → Gerenciar bloqueio de eventos. Não trocar a categoria nem driblar pelo servidor. O IC na prática é o ViewContent / conversão "Chegou ao Checkout" (disparados pelo checkout da Greenn). Nada de tema da pergunta nos nomes ou parâmetros do pixel.
- SalesVisible e InitiateCheckout levam também `preco`, `value` e `currency`. O checkout recebe `utm_content=hermes-X-pNN` (variação + preço).
- **Bloqueio de eventos (25/12):** a Meta bloqueia evento personalizado novo até o San confirmar em Gerenciador de Eventos → pixel → Configurações → Controles de dados → Gerenciar bloqueio de eventos → Revisar. Todo evento novo precisa dessa confirmação. O InitiateCheckout está "restrito" e não sai do navegador; por isso o clique de compra também manda o `CliqueCheckout` (personalizado, com `preco`/`value`/`currency`). Para conferir: `https://connect.facebook.net/signals/config/1908072566872786`, chave `eventValidation` (o cache leva até 20 min).
- `VideoSemOferta` no pixel = o VTurb tocou um vídeo que não está em `OFERTAS` (corrigir na hora).
- **Compra (28/12):** o `Purchase` também está em `restrictedEventNames`: a 1ª venda não apareceu na Meta por isso, não por erro da página ou da Greenn. Não reenviar pelo servidor. A venda entra no painel pelo webhook da Greenn → `/api/venda` (guia: `docs/vendas-painel.md`).

## Greenn (checkout)

- Escolhida em 2026-12-23: menor taxa (4,99% + R$ 1,00; a R$ 37,90 sobram R$ 35,01, contra R$ 32,00 na Kiwify), Pix liberado no mesmo dia, cartão em 30 dias. Integra com o VTurb por webhook.
- Conexão: servidor MCP oficial `https://apiadm.greenn.com.br/mcp/greenn`, como conector personalizado no claude.ai (aparece como `claude.ai Greenn`), conectado em 2026-12-23. Login por e-mail e senha (a conta criada pelo Google precisou de senha nova pelo "Esqueci minha senha"). Ajuda: https://greenn.com.br/ajuda/vendo/conectando-a-greenn-ao-claude-e-outras-ias-mcp/
- O MCP lista, cria e edita produtos e ofertas (preço, parcelamento) e lê vendas. Não faz saque, reembolso, nem mexe em vendas. Order bump, pixel do Meta e webhook do VTurb não aparecem nas ações: fazer no painel.
- Regra: criar ou editar produto/oferta só depois de mostrar a prévia ao San e receber "ok" para aquela mudança.
- Produto "Protocolo Hermes: O Gabarito das Abordagens Invertidas" (id `6n6aqdq`, garantia 7 dias), 3 ofertas com checkout abrindo à vista (até 12x). Em 2026-12-23 os links foram para `OFERTAS`:
  - R$ 37,90 `NDzdBf`: https://payfast.greenn.com.br/216736/offer/NDzdBf
  - R$ 47,90 `6Rkd01`: https://payfast.greenn.com.br/216736/offer/6Rkd01
  - R$ 57,90 `RUCeCp` (oferta padrão): https://payfast.greenn.com.br/216736/offer/RUCeCp. Renomeada em 2026-12-23 e aprovada de novo pela Greenn no mesmo dia.
- Order bumps criados em 2026-12-23 como produtos (tipo curso, garantia 7 dias), **ainda fora do checkout**. A Retórica Proibida saiu; o Kegel entrou. Ordem no checkout:
  1. Mensagens Magnéticas: o que mandar depois do número, R$ 17,90 (produto `z2ht9ez`, oferta `ivQSu8`, Relacionamentos)
  2. Noite a Dois: do carro até a porta do quarto, R$ 19,90 (produto `a5wx9wy`, oferta `t8vYlM`, Relacionamentos)
  3. Controle Total: Kegel para Homens, R$ 14,90 (produto `ym73u9k`, oferta `zW0gVn`, Sexualidade). Promessa moderada, com aviso de procurar urologista; nada de "malhe o pênis".
  - PDFs em `VSL Texto/Order bumps/` (fonte `fonte/montar.py`, reaproveita o visual dos bônus). Em 2026-12-23: os 3 PDFs anexados (produtos em análise na Greenn). O de Mensagens entrega só princípios, sem prompt de IA: a aplicação pronta fica para o upsell.
  - Falta: montar os 3 links com bump (um por preço, mesmos bumps nos três) e trocar os `checkout` de `OFERTAS`. O podcast recomenda validar a oferta sem bump primeiro.
- Upsell "Copiloto de Conversas" (2026-12-23): código para colar no ChatGPT/Gemini; ele manda o print da conversa e recebe termômetro + 3 mensagens prontas + quando mandar. Aplica as leis do bump Mensagens Magnéticas (o bump ensina, o upsell escreve). Código, guia e capa prontos; capa já subiu na Greenn. **Produto ainda não criado**: espera o "ok" do San e o preço (sugestão R$ 67,90). Falta também a página do upsell (1 clique, configurar no painel).

## VTurb (vídeo e teste A/B de preço)

- Conexão: servidor MCP oficial `https://mcp.vturb.com/mcp`, como conector personalizado no claude.ai (Configurações → Conectores), sem chave; vale em qualquer PC. Não usar `claude mcp add`: o login pelo terminal dá 403, porque o site do VTurb recusa o retorno para localhost (testado em 2026-12-18). Docs: https://docs.vturb.com/llms.txt
- Vídeos (v41, subidos em 2026-12-23, pasta "Protocolo Hermes" do VTurb): 37,90 `6b2c264a15ede64cd21de03a`, 47,90 `6b2c26765ed107dd5ab830d2`, 57,90 `6b2c269d5ed107dd5ab830d7`. Já estão em `OFERTAS`. Teste A/B criado em 2026-12-23 como **rascunho** (não divide tráfego): "Hermes v41 - preço 37,90 x 47,90 x 57,90", id `6b2c37fd6d2b30a373fb49e3`, 33,33/33,33/33,34. O MCP não devolve o código de incorporação: o San copia no painel e eu colo em `EMBED`. Iniciar só com "ok".
- Teste: R$ 37,90 × R$ 47,90 × R$ 57,90, um vídeo por preço, um único código de teste A/B na página (`EMBED`). O VTurb sorteia o vídeo e a página mostra o preço e o checkout dele (`OFERTAS`).
- Decidir pela **receita por visualização**, não só pela conversão. Para empatar com 100 vendas a 37,90, bastam 80 a 47,90 ou 66 a 57,90.
- Iniciar um teste não tem volta (só dá para apagar, e apagar perde os resultados). Pedir "ok" do San antes de iniciar, apagar ou mudar a divisão do tráfego.

## Copiloto no WhatsApp (upsell)

- Decidido em 2026-12-23: o upsell é um número de WhatsApp nosso, na **API oficial da Meta**. O cliente encaminha as mensagens dela e recebe o termômetro + 3 opções (uma por mensagem, para copiar) + botões "Mandei a 1ª/2ª/3ª". Ele copia e cola; encaminhar a nossa resposta para ela mostra "Encaminhada".
- O código do Copiloto para colar no ChatGPT (`VSL Texto/Upsell Copiloto/`) vira o downsell "faça você mesmo".
- WhatsApp num **portfólio do Meta Business separado** da SANAPSE EDUC, para um bloqueio não atingir a conta de anúncios. A política do WhatsApp proíbe "facilitar namoro online": descrever como coaching de comunicação.
- Cérebro: Claude, modelo em `COPILOTO_MODELO` (padrão `claude-opus-5-5`; o `claude-haiku-5-5` sai ~40x mais barato, comparar no piloto). Memória no Upstash Redis; não guarda imagem nem áudio. "APAGAR TUDO" apaga os dados do cliente.
- Piloto com o número de teste grátis da Meta e só os números de `COPILOTO_LIBERADOS`. Antes de vender: chip novo, verificação do negócio, postback da Greenn liberando compradores, termos de uso.
- **Recuperação massiva do upsell (decisão do San, 2026-12-23):** quem comprar só o front recebe, logo após o pagamento, o e-mail "acesse sua primeira aula". A "aula" é uma VSL nova do upsell. Depois vêm e-mails e WhatsApp até comprar o upsell. Gatilho: postback da Greenn → `/api/greenn` (a fazer), que também libera o número de quem comprou o upsell. Falta: ferramenta de e-mail, template de marketing do WhatsApp aprovado pela Meta (pago e com opt-in), roteiro da VSL-aula e a página dela.
- Chaves só na Vercel (o San coloca). Nunca no chat nem no Git.

## REGRAS OBRIGATÓRIAS (o San definiu, não negociar)

1. **Higgsfield (sem dinheiro novo, 2026-12-20):** usar só o saldo que resta, do jeito mais econômico. Quando acabar, não pedir recarga: inserção nova é só motion design em código. Sempre: nunca gerar nada pago sem antes mostrar **modelo, duração, resolução, proporção e custo estimado em USD** e receber "ok" para aquela geração. Detalhes na seção da Higgsfield.
2. **Meta Ads:** nunca ativar campanha, conjunto ou anúncio, nunca aumentar orçamento e nunca gastar verba sem "ok" explícito do San para aquela ação. Criar sempre pausado.
3. **Contas da Meta:** o login também enxerga contas de outros negócios. Só mexer na SANAPSE EDUC.
4. **Chaves:** nunca imprimir, commitar ou pedir chave de API no chat. O San cola as chaves no `.env` sozinho.
5. **Roteiros:** nunca sobrescrever versões anteriores da Mini-VSL; cada mudança vira uma versão nova (vN). Não mexer no trecho de Aristóteles nem no dos mentalistas sem pedido.
6. **Git:** nunca dar push direto no `main`. Branch + PR, e o San faz o merge.

## Integração Higgsfield (clipes de avatar)

Script: `scripts/higgsfield-avatar.mjs` (Node 18+, sem dependências). Ajuda: `node scripts/higgsfield-avatar.mjs --help`.

- API oficial: `https://api.higgsfield.ai`, docs em https://docs.higgsfield.ai/docs/llms.txt (conferidas em 2026-12-16).
- Autenticação: `HIGGSFIELD_API_KEY` no `.env`, formato `KEY_ID:KEY_SECRET` (criada em console.higgsfield.ai).
- Saída: `HIGGSFIELD_OUTPUT_DIR` no `.env`, ou `--out`. Padrão: `~/EDIT-IA-PRO/videos` (funciona no Mac e no Windows). A pasta é criada se não existir. Cada MP4 vem com um `.json` de metadados ao lado.

### Modelos

| `--model` | Endpoint base | Uso | Duração | Resolução padrão |
|---|---|---|---|---|
| `wan3` (padrão) | `alibaba/wan-3.0/<fluxo>` | Testes e rascunhos, econômico | 2–30 s | 480p |
| `seedance25` | `bytedance/seedance-2.5/<fluxo>` | Versão final, qualidade máxima | 4–30 s | 1080p |

O fluxo é escolhido pelas entradas (ou por `--workflow`):
- só `--prompt` → `text-to-video`
- `--image` (foto do avatar) → `image-to-video` (no Seedance 2.5 a proporção segue a imagem)
- `--audio` (fala em WAV/MP3), com ou sem `--image` → `reference-to-video` (avatar falando o áudio)

Arquivos locais em `--image`/`--audio` são enviados pelo upload oficial (`/files/generate-upload-url`) a partir do modo `--estimate`. Genjutsu não está no script: na API ele é vídeo-para-vídeo (troca de movimento/estilo), não gera avatar.

### Modos

| Comando | O que faz | Custa? |
|---|---|---|
| `--dry-run` (padrão) | Mostra endpoint, payload e pasta. Sem rede. | Não |
| `--estimate` | Pede o custo oficial em USD (`POST /estimate/<endpoint>`) | Não gera vídeo |
| `--run` | Mostra a estimativa e para | Não gera vídeo |
| `--run --yes` | Gera, espera, baixa o MP4 para a pasta de saída | **SIM, pago** |
| `--resume <request_id>` | Retoma um request que já foi enviado e baixa | Já foi cobrado |

Antes de qualquer `--run --yes`: rodar `--estimate` com os mesmos parâmetros, mostrar modelo, duração, resolução, proporção e custo em USD, e esperar o "ok". Um "ok" vale para uma geração. Se um parâmetro mudar, estimar e pedir de novo.
Falhas e conteúdo `nsfw` não são cobrados. Os arquivos ficam na Higgsfield só por 7 dias; a cópia local é a que vale.

## Integração ElevenLabs (locução)

Script: `scripts/elevenlabs-tts.mjs` (Node 18+; `pausas` e `cortar` precisam de ffmpeg/ffprobe). Ajuda: `--help`.

- API oficial: `https://api.elevenlabs.io`, docs em https://elevenlabs.io/docs/llms.txt (conferidas em 2026-12-16).
- Autenticação: `ELEVENLABS_API_KEY` no `.env`. Mesmas regras da chave da Higgsfield: nunca ler, imprimir, commitar ou pedir no chat.
- Opcionais no `.env`: `ELEVENLABS_VOICE_ID` (voz padrão) e `ELEVENLABS_OUTPUT_DIR` (padrão `~/EDIT-IA-PRO/videos/audio`).
- Modelos: `eleven_multilingual_v2` (padrão, versão final) e `eleven_flash_v2_5` (`--modelo flash`, testes; 50% mais barato por caractere).

| Comando | O que faz | Custa? |
|---|---|---|
| `saldo` | Créditos usados e restantes | Não |
| `vozes` | Vozes da conta, as de português primeiro (`--busca`) | Não |
| `vozes --biblioteca` | Vozes da comunidade em português (`--limite`, `--busca`) | Não |
| `gerar` (sem `--yes`) | Mostra modelo, voz, caracteres e pasta. Sem rede | Não |
| `gerar ... --yes` | Gera o MP3 + `.json` de metadados | **SIM, créditos** |
| `pausas --in` | Lista as pausas do áudio, para escolher os cortes | Não (local) |
| `cortar --in --inicio --fim` | Salva o trecho em WAV ao lado do original | Não (local) |

**Regra de créditos:** antes de `gerar --yes`, mostrar ao usuário modelo, voz, número de caracteres e saldo, e esperar o "ok" daquela geração.

## Fluxo completo: locução → trechos → avatar

1. **Saldo e voz:** `node scripts/elevenlabs-tts.mjs saldo` e `vozes`. O usuário escolhe a voz.
2. **Locução:** testar com `--modelo flash`; gerar a final com o padrão.
   ```bash
   node scripts/elevenlabs-tts.mjs gerar --voz <voice_id> --arquivo roteiro.txt --nome vsl-gancho
   # depois do "ok": mesmo comando com --yes
   ```
3. **Recorte:** `pausas --in <mp3>` e depois `cortar`, sempre no meio de uma pausa. Trechos curtos (uma ou duas frases; no máximo 30 s, o limite de um clipe).
   ```bash
   node scripts/elevenlabs-tts.mjs cortar --in ~/EDIT-IA-PRO/videos/audio/<arquivo>.mp3 --inicio 0 --fim 6.4 --nome vsl-gancho-01
   ```
4. **Avatar:** passar o WAV no `--audio`, com o `--duration` que o `cortar` sugeriu, seguindo a regra de custo da Higgsfield (estimar → "ok" → `--yes`).
   ```bash
   node scripts/higgsfield-avatar.mjs --estimate --model wan3 --image avatar.png \
     --audio ~/EDIT-IA-PRO/videos/audio/vsl-gancho-01.wav --prompt "..." --duration 7 --aspect 9:16 --name vsl-gancho-01
   ```
5. **Entrega:** clipes MP4 em `~/EDIT-IA-PRO/videos`, locuções e trechos em `~/EDIT-IA-PRO/videos/audio`.

Ainda não testado na prática: a sincronia labial do `reference-to-video` com o áudio enviado, e os limites de áudio de entrada da Higgsfield (não encontrados na documentação). Validar com um clipe curto no `wan3` antes de produzir em lote.

## Comandos úteis (Windows ou Mac)

```bash
npm run avatar:dry -- --prompt "..." --duration 6 --aspect 9:16   # teste sem custo
npm run avatar:estimate -- --prompt "..." --duration 6             # custo em USD
npx vercel ls                                                      # deploys (precisa de login na Vercel)
ffmpeg -version                                                    # conferir o ffmpeg
```
