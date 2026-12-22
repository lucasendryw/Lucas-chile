# Baixa a versao mais nova da extensao Preenche Facil, se houver.
# So copia arquivos da extensao; nao executa nada do que baixa.
# (Sem acentos de proposito: o PowerShell 5 le este arquivo como ANSI.)
param([string]$Base = (Split-Path -Parent $MyInvocation.MyCommand.Path))
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

$repo = 'https://codeload.github.com/lucasendryw/Lucas-chile/zip/refs/heads/'
$branches = 'claude/laughing-dijkstra-tmc8jw', 'main'
$dest = Join-Path $Base 'extensao'
$tmp = Join-Path ([IO.Path]::GetTempPath()) ('preenche-facil-' + [Guid]::NewGuid())
New-Item -ItemType Directory -Path $tmp | Out-Null
try {
    $source = $null
    foreach ($branch in $branches) {
        try {
            $zip = Join-Path $tmp 'pacote.zip'
            $out = Join-Path $tmp ($branch -replace '/', '-')
            Invoke-WebRequest -Uri ($repo + $branch) -OutFile $zip -UseBasicParsing
            Expand-Archive -Path $zip -DestinationPath $out -Force
            $source = Get-ChildItem -Path $out -Directory |
                ForEach-Object { Join-Path $_.FullName 'extensao-preenche-facil' } |
                Where-Object { Test-Path (Join-Path $_ 'manifest.json') } | Select-Object -First 1
        } catch { $source = $null }
        if ($source) { break }
    }
    if (-not $source) { throw 'Nao foi possivel baixar a extensao. Verifique a internet.' }

    $new = [version](Get-Content (Join-Path $source 'manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json).version
    $manifest = Join-Path $dest 'manifest.json'
    if (Test-Path $manifest) {
        $old = [version](Get-Content $manifest -Raw -Encoding UTF8 | ConvertFrom-Json).version
        if ($new -le $old) { return }
    }
    New-Item -ItemType Directory -Path $dest -Force | Out-Null
    # O manifest vai por ultimo: e ele que avisa a extensao que a versao nova esta completa.
    Get-ChildItem -Path $source | Where-Object { $_.Name -ne 'manifest.json' } |
        Copy-Item -Destination $dest -Recurse -Force
    Copy-Item (Join-Path $source 'manifest.json') $manifest -Force
} finally {
    Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
}
