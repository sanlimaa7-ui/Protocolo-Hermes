# Protocolo Hermes - configuração do Windows para operar o funil com o Claude Code no VS Code.
#
# Como rodar (PowerShell normal, não precisa ser Administrador):
#   powershell -ExecutionPolicy Bypass -File .\instalar.ps1
#
# Pode rodar quantas vezes quiser: o que já está instalado é pulado.
# O script NÃO mexe em chaves de API. Você cola as chaves no arquivo .env depois.

$ErrorActionPreference = 'Stop'
$Repo      = 'https://github.com/sanlimaa7-ui/Protocolo-Hermes.git'
$Projeto   = Join-Path $HOME 'Protocolo-Hermes'
$EditIaPro = Join-Path $HOME 'EDIT-IA-PRO'

function Passo($t) { Write-Host "`n==> $t" -ForegroundColor Cyan }
function Ok($t)    { Write-Host "    ok: $t" -ForegroundColor Green }
function Aviso($t) { Write-Host "    atenção: $t" -ForegroundColor Yellow }

function Recarregar-Path {
  $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' +
              [Environment]::GetEnvironmentVariable('Path', 'User')
}

function Tem($cmd) { [bool](Get-Command $cmd -ErrorAction SilentlyContinue) }

function Instalar-Winget($id, $cmd, $nome) {
  if ($cmd -and (Tem $cmd)) { Ok "$nome já instalado"; return }
  Write-Host "    instalando $nome..."
  winget install -e --id $id --silent --accept-package-agreements --accept-source-agreements | Out-Host
  Recarregar-Path
  if ($cmd -and -not (Tem $cmd)) { Aviso "$nome instalado, mas só aparece depois de fechar e abrir o PowerShell" }
  else { Ok $nome }
}

# 1. Programas -----------------------------------------------------------------
Passo 'Programas (Git, Node, Python, ffmpeg, GitHub CLI, VS Code)'
if (-not (Tem 'winget')) {
  throw 'O winget não foi encontrado. Atualize o "Instalador de Aplicativo" pela Microsoft Store e rode de novo.'
}
Instalar-Winget 'Git.Git'                    'git'    'Git for Windows'
Instalar-Winget 'OpenJS.NodeJS.LTS'          'node'   'Node.js LTS'
Instalar-Winget 'Python.Python.3.12'         'py'     'Python 3.12'
Instalar-Winget 'Gyan.FFmpeg'                'ffmpeg' 'ffmpeg'
Instalar-Winget 'GitHub.cli'                 'gh'     'GitHub CLI'
Instalar-Winget 'Microsoft.VisualStudioCode' 'code'   'Visual Studio Code'

# 2. Claude Code ---------------------------------------------------------------
Passo 'Claude Code (extensão do VS Code + linha de comando)'
if (Tem 'code') {
  code --install-extension anthropic.claude-code --force | Out-Null
  Ok 'extensão Claude Code no VS Code'
} else {
  Aviso 'comando "code" ainda não disponível: feche e abra o PowerShell e rode o script de novo'
}
if (-not (Tem 'claude')) {
  # Instalador oficial: https://code.claude.com/docs/en/setup
  Invoke-RestMethod https://claude.ai/install.ps1 | Invoke-Expression
  Recarregar-Path
}
if (Tem 'claude') { Ok "claude $(claude --version)" } else { Aviso 'claude instalado; abra um PowerShell novo para usar' }

# 3. Vercel CLI ----------------------------------------------------------------
Passo 'Vercel CLI (ver deploys e previews)'
if (Tem 'vercel') { Ok 'vercel já instalado' }
elseif (Tem 'npm') { npm install -g vercel | Out-Null; Ok 'vercel' }
else { Aviso 'npm ainda não disponível: abra um PowerShell novo e rode o script de novo' }

# 4. Projeto -------------------------------------------------------------------
Passo "Projeto em $Projeto"
if (Test-Path (Join-Path $Projeto '.git')) {
  git -C $Projeto pull --ff-only | Out-Host
  Ok 'repositório atualizado'
} else {
  git clone $Repo $Projeto | Out-Host
  Ok 'repositório clonado'
}
$envFile = Join-Path $Projeto '.env'
$envExemplo = Join-Path $Projeto '.env.example'
if (Test-Path $envFile) {
  Ok '.env já existe (não foi alterado)'
} elseif (Test-Path $envExemplo) {
  Copy-Item $envExemplo $envFile
  Ok '.env criado a partir do .env.example (cole suas chaves nele)'
} else {
  $modelo = "# Cole suas chaves aqui. Este arquivo NUNCA vai para o git.`nHIGGSFIELD_API_KEY=`nHIGGSFIELD_OUTPUT_DIR=`nELEVENLABS_API_KEY=`n"
  [IO.File]::WriteAllText($envFile, $modelo, (New-Object System.Text.UTF8Encoding $false))
  Ok '.env criado com as chaves em branco (cole suas chaves nele)'
}

# 5. Pasta EDIT-IA-PRO -----------------------------------------------------------
Passo "Pasta de edição em $EditIaPro"
if (Test-Path $EditIaPro) { Ok 'EDIT-IA-PRO encontrada' }
else { Aviso 'EDIT-IA-PRO ainda não foi copiada do Mac. Criei a pasta vazia; copie o conteúdo para dentro dela.' }
New-Item -ItemType Directory -Force (Join-Path $EditIaPro 'videos') | Out-Null

# Libera a EDIT-IA-PRO para o Claude e carrega as skills que estiverem nela.
New-Item -ItemType Directory -Force (Join-Path $Projeto '.claude') | Out-Null
$local = Join-Path $Projeto '.claude\settings.local.json'
$caminho = ($EditIaPro -replace '\\', '/')
$json = "{`n  `"permissions`": {`n    `"additionalDirectories`": [`"$caminho`"]`n  }`n}`n"
[IO.File]::WriteAllText($local, $json, (New-Object System.Text.UTF8Encoding $false))
Ok "Claude liberado para ler e editar $EditIaPro"

# 6. Conferência ---------------------------------------------------------------
Passo 'Conferência'
foreach ($c in 'git','node','npm','py','ffmpeg','gh','code','claude','vercel') {
  if (Tem $c) { Ok $c } else { Aviso "$c não encontrado (abra um PowerShell novo e rode o script de novo)" }
}

Write-Host "`nPronto. Próximos passos:" -ForegroundColor Cyan
Write-Host "  1. Abra o .env e cole as chaves:  notepad `"$envFile`""
Write-Host "  2. Faça login no GitHub:          gh auth login"
Write-Host "  3. Abra o projeto no VS Code (vou abrir agora) e clique no ícone laranja do Claude."
if (Tem 'code') { code $Projeto }
