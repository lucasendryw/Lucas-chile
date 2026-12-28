$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$python = Join-Path $PSScriptRoot '.venv\Scripts\python.exe'
$bin = Join-Path $env:USERPROFILE '.local\bin'

function Conferir($oque) { if ($LASTEXITCODE -ne 0) { throw "Falhou: $oque" } }
function Achar($nome) {
    $c = Get-Command $nome -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($c) { return $c.Source }
    $local = Join-Path $bin "$nome.exe"
    if (Test-Path $local) { return $local }
}
function Ligado { return ((& $claude auth status 2>$null) -join '') -match '"loggedIn":\s*true' }

try {
    Write-Host "`n[1/4] Preparando o Python..." -ForegroundColor Cyan
    $uv = Achar 'uv'
    if (-not $uv) {
        powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://astral.sh/uv/install.ps1 | iex"
        $uv = Achar 'uv'
        if (-not $uv) { throw 'Falhou: instalar o uv' }
    }
    & $uv venv --python 3.12 --allow-existing .venv; Conferir 'criar o ambiente'
    & $uv pip install --python $python -r requirements.txt; Conferir 'instalar os componentes'

    Write-Host "`n[2/4] Baixando o modelo de voz (1,6 GB, so na primeira vez)..." -ForegroundColor Cyan
    & $python ditado.py --preparar
    if ($LASTEXITCODE -ne 0) {
        Write-Host 'Instalando o Visual C++ da Microsoft e tentando de novo...'
        winget install --id Microsoft.VCRedist.2015+.x64 -e --accept-source-agreements --accept-package-agreements
        & $python ditado.py --preparar; Conferir 'preparar o modelo de voz'
    }

    Write-Host "`n[3/4] Ligando ao Claude..." -ForegroundColor Cyan
    $claude = Achar 'claude'
    if (-not $claude) {
        Write-Host 'O Claude Code (programa oficial da Anthropic) faz a correcao do texto.'
        if ((Read-Host 'Posso instalar agora? (S/N)') -match '^[sS]') {
            powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://claude.ai/install.ps1 | iex"
            $claude = Achar 'claude'
        }
    }
    $ligado = $false
    if ($claude) {
        # O PowerShell antigo trata texto em stderr como erro; aqui so interessa a resposta.
        $ErrorActionPreference = 'Continue'
        $ligado = Ligado
        if (-not $ligado) {
            Write-Host 'Vai abrir o navegador: entre com a sua conta do Claude.'
            & $claude auth login
            $ligado = Ligado
        }
        $ErrorActionPreference = 'Stop'
    }
    if (-not $ligado) {
        Write-Host 'AVISO: sem o Claude, o texto sai pontuado, mas sem a revisao final.' -ForegroundColor Yellow
    }

    Write-Host "`n[4/4] Criando os atalhos..." -ForegroundColor Cyan
    # Startup e a pasta do que abre junto com o Windows.
    foreach ($lugar in 'Desktop', 'Startup') {
        $atalho = (New-Object -ComObject WScript.Shell).CreateShortcut(
            (Join-Path ([Environment]::GetFolderPath($lugar)) 'Ditado WhatsApp.lnk'))
        $atalho.TargetPath = Join-Path $PSScriptRoot '.venv\Scripts\pythonw.exe'
        $atalho.Arguments = '"' + (Join-Path $PSScriptRoot 'ditado.py') + '"'
        $atalho.WorkingDirectory = $PSScriptRoot
        $atalho.IconLocation = "$env:SystemRoot\System32\SndVol.exe,0"
        $atalho.Save()
    }

    Write-Host "`nTudo pronto! Abra o 'Ditado WhatsApp' na area de trabalho. Nas proximas vezes ele abre junto com o Windows." -ForegroundColor Green
} catch {
    Write-Host "`n$_" -ForegroundColor Red
    Write-Host 'A instalacao parou. Tire uma foto desta tela para pedir ajuda.'
}
Read-Host "`nAperte Enter para fechar"
