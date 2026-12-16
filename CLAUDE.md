# Protocolo Hermes

Funil de Direct Response: quiz → página com VSL. Os vídeos são 100% IA (Higgsfield) + motion design em código.
O usuário escreve em português: responda em português.

## Integração Higgsfield (clipes de avatar)

Script: `scripts/higgsfield-avatar.mjs` (Node 18+, sem dependências). Ajuda: `node scripts/higgsfield-avatar.mjs --help`.

- API oficial: `https://api.higgsfield.ai`, docs em https://docs.higgsfield.ai/docs/llms.txt (conferidas em 2026-12-16).
- Autenticação: `HIGGSFIELD_API_KEY` no `.env`, formato `KEY_ID:KEY_SECRET` (criada em console.higgsfield.ai).
  O `.env` está no `.gitignore`. Nunca commitar, imprimir ou pedir a chave no chat: o usuário cola ela no `.env` sozinho.
- Saída: `HIGGSFIELD_OUTPUT_DIR` no `.env`, ou `--out`. Padrão: `~/EDIT-IA-PRO/videos` no Mac do usuário, a pasta onde o fluxo de edição dele busca os clipes. Ela é criada automaticamente se não existir. Cada MP4 vem com um `.json` de metadados ao lado.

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

Exemplo:
```bash
node scripts/higgsfield-avatar.mjs --dry-run --model wan3 --image avatar.png --audio fala.wav \
  --prompt "Homem de 40 anos fala com a câmera, luz suave" --duration 6 --aspect 9:16
```

### REGRA OBRIGATÓRIA de custo

Nunca rode `--run --yes` (nem qualquer chamada que gere vídeo) sem antes:
1. Rodar `--estimate` (ou `--run` sem `--yes`) com exatamente os mesmos parâmetros.
2. Mostrar ao usuário: **modelo, duração, resolução, proporção e custo estimado em USD**.
3. Esperar o usuário responder "ok" para aquela geração específica. Um "ok" vale para uma geração; outra geração precisa de outro "ok".

Se qualquer parâmetro mudar depois do "ok", refaça a estimativa e peça de novo.
Falhas e conteúdo marcado como `nsfw` não são cobrados. Os arquivos ficam na Higgsfield só por 7 dias; a cópia local é a que vale.
