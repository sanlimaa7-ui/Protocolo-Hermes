# Configurar o VS Code no Windows para operar o funil inteiro com o Claude

Objetivo: abrir **uma** conversa com o Claude dentro do VS Code e, dali, fazer tudo: VSL, criativos, páginas, testes A/B, campanhas no Meta Ads, análise, escala e rastreamento.

Tempo total: uns 30 minutos, a maior parte esperando instalação.

---

## O que vai ficar ligado ao Claude

| Peça | Como o Claude acessa |
|---|---|
| Código do funil (quiz, páginas, pixel, testes A/B) | Pasta `C:\Users\<você>\Protocolo-Hermes`, aberta no VS Code |
| Deploy na Vercel | Automático pelo GitHub. O Claude cria branch + PR e o preview sai sozinho |
| Pasta EDIT-IA-PRO (skills, APIs, clipes) | Liberada para o Claude pelo arquivo `.claude/settings.local.json` que o instalador cria |
| Higgsfield e ElevenLabs | Chaves no `.env` do projeto ou da EDIT-IA-PRO. O Claude roda os scripts, sem ver as chaves |
| Meta Ads (campanhas, criativos, insights, pixel) | Conector oficial da Meta que você já ligou no claude.ai. Ele aparece sozinho no VS Code quando você entra com a mesma conta |
| ffmpeg, Node, Python | Instalados pelo script, para montar vídeos e rodar as skills |
| Navegador (opcional) | Claude in Chrome, para telas sem API (ex.: Gerenciador de Anúncios, site da Higgsfield) |

As regras de segurança (custo da Higgsfield, nunca ativar campanha nem gastar verba sem o seu "ok") estão no `CLAUDE.md`. Toda conversa nesta pasta lê esse arquivo. Além disso, o `.claude/settings.json` faz o Claude **pedir sua confirmação** antes de gerar vídeo pago ou de criar, ativar ou alterar qualquer coisa no Meta Ads.

---

## Passo 1. Copiar a pasta EDIT-IA-PRO do Mac para o Windows

Destino: `C:\Users\<você>\EDIT-IA-PRO` (exatamente esse nome, na sua pasta de usuário).

Escolha um jeito:
- **Google Drive ou OneDrive:** no Mac, compacte a pasta (botão direito → Comprimir), suba o `.zip`, baixe no Windows e extraia na sua pasta de usuário.
- **Pendrive ou HD externo:** formatado em exFAT, que funciona nos dois sistemas.

Cuidados:
1. **Não precisa copiar** pastas `node_modules`, `.venv`, `venv` ou `__pycache__`. Elas são recriadas no Windows e só deixam a cópia lenta. Se compactar no Mac, apague essas pastas da cópia antes.
2. **Arquivos `.env` (chaves de API):** são ocultos no Mac. Para vê-los no Finder, aperte `Cmd + Shift + .`. Copie-os junto, mas **nunca** por WhatsApp, e-mail ou chat. Depois da cópia, apague o `.zip` do Drive.
3. Caminhos do Mac como `/Users/<você>/...` dentro de scripts ou configurações não funcionam no Windows. Depois do passo 4 é só pedir ao Claude: *"procure caminhos do Mac na EDIT-IA-PRO e adapte para o Windows"*.

> Pode fazer o passo 2 antes da cópia terminar. O instalador cria a pasta vazia, e depois você só joga os arquivos dentro.

---

## Passo 2. Rodar o instalador

1. Baixe o arquivo `instalar.ps1` (mandei na conversa; também está em `setup/windows/instalar.ps1` no GitHub) e salve em **Downloads**.
2. Abra o **PowerShell** (tecla Windows, digite "PowerShell", Enter). Não precisa ser como administrador.
3. Cole e aperte Enter:

```powershell
powershell -ExecutionPolicy Bypass -File "$HOME\Downloads\instalar.ps1"
```

O script instala o que falta (Git, Node, Python, ffmpeg, GitHub CLI, VS Code, extensão Claude Code, Claude Code em linha de comando e Vercel CLI), baixa o projeto em `C:\Users\<você>\Protocolo-Hermes`, cria o `.env` e libera a EDIT-IA-PRO para o Claude. No fim, abre o VS Code.

Se no final aparecer algum "não encontrado", feche o PowerShell, abra de novo e rode o mesmo comando. Na segunda vez ele só confere.

---

## Passo 3. Colar as chaves e entrar nas contas

No PowerShell:

```powershell
notepad "$HOME\Protocolo-Hermes\.env"     # cole HIGGSFIELD_API_KEY e ELEVENLABS_API_KEY e salve
gh auth login                             # GitHub: escolha GitHub.com > HTTPS > Login with a web browser
vercel login                              # opcional, para o Claude ver os deploys
```

Se as chaves já estão num `.env` dentro da EDIT-IA-PRO, pode deixar lá. O Claude usa as duas pastas.

---

## Passo 4. Abrir o Claude no VS Code

1. No VS Code: **File → Open Folder** → `C:\Users\<você>\Protocolo-Hermes`. Se perguntar se confia na pasta, clique em **Yes, I trust**.
2. Clique no **ícone laranja do Claude** (canto superior direito do editor ou barra lateral).
3. Escolha **Claude.ai subscription** e entre com a **mesma conta deste projeto**. Isso é o que traz o conector da Meta junto.
4. Na caixa de mensagem, digite `/mcp` e confira se aparece **claude.ai Meta Ads** como *Connected*. Se pedir login, clique e autorize.

### Deixar o Claude no máximo

- **Modelo:** clique no nome do modelo na caixa de mensagem e escolha o mais forte da lista (Opus). Em **Effort**, escolha *high* ou *max* para tarefas grandes, como roteiro, análise de campanha ou VSL.
- **Modo de permissão:** deixe em **Auto**. Ele executa sozinho o que é seguro e para para perguntar nos pontos que custam dinheiro (Higgsfield pago, Meta Ads).
- **Limites:** quem limita o volume é o seu plano do Claude, não o VS Code. Para operar o funil inteiro todo dia, o plano Max costuma ser o que dá conta. Veja quanto já usou com `/usage`.

---

## Passo 5. "Uma conversa só": como funciona na prática

- Dá para trabalhar sempre na mesma conversa. Quando ela fica longa, o Claude **resume o começo sozinho** (compactação) e continua. Nada do que está no `CLAUDE.md` se perde, porque ele é lido de novo sempre.
- Fechou o VS Code? Clique em **Session history** no topo do painel e retome a mesma conversa.
- Tudo o que for decisão permanente (link do checkout, variação vencedora, versão da VSL) peça para o Claude **anotar no CLAUDE.md**. Assim, mesmo após compactar ou abrir uma conversa nova, ele sabe.
- Para tarefas longas em paralelo (ex.: renderizar a VSL enquanto analisa campanhas), o próprio Claude pode rodar coisas em segundo plano. Você continua na mesma conversa.

---

## Passo 6 (opcional). Navegador

Para coisas que não têm API (ex.: conferir algo no Gerenciador de Anúncios ou no site da Higgsfield), instale a extensão **Claude in Chrome** no Google Chrome, entre com a mesma conta e, no VS Code, digite `/chrome` para conectar. Depois, é só pedir com `@browser`.

---

## Primeira mensagem sugerida

Cole isto na primeira conversa:

> Leia o CLAUDE.md. Depois confira se está tudo pronto neste Windows: Node, Python, ffmpeg, gh, vercel, o .env (só diga quais chaves estão preenchidas, sem mostrar os valores), a pasta EDIT-IA-PRO (liste as skills e scripts que existem lá e adapte caminhos do Mac) e o conector da Meta (liste a conta SANAPSE EDUC e as campanhas). Me diga o que falta para começarmos pela VSL.

---

## Se algo der errado

| Sintoma | O que fazer |
|---|---|
| `winget não encontrado` | Microsoft Store → atualizar **Instalador de Aplicativo** |
| Ícone do Claude não aparece | `Ctrl+Shift+P` → "Claude Code: Open in New Tab" |
| Meta Ads não aparece no `/mcp` | Digite `/status` e confira se entrou com a conta do claude.ai (não com chave de API). Se preciso, `/login` |
| Claude não enxerga a EDIT-IA-PRO | Confira se a pasta está em `C:\Users\<você>\EDIT-IA-PRO` e rode o instalador de novo |
| Script de vídeo reclama de caminho `/Users/...` | Peça ao Claude para adaptar os caminhos do Mac para o Windows |
