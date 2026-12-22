# Instalador da extensão Preenche Fácil para Windows. Não precisa de administrador.
& {
    $ErrorActionPreference = 'Stop'
    $ProgressPreference = 'SilentlyContinue'
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
    $base = Join-Path $HOME 'PreencheFacil'
    $raw = 'https://raw.githubusercontent.com/lucasendryw/Lucas-chile/'
    try {
        Write-Host 'Baixando a Preenche Fácil...'
        New-Item -ItemType Directory -Path $base -Force | Out-Null
        $updater = Join-Path $base 'atualizar.ps1'
        try { Invoke-WebRequest "${raw}claude/laughing-dijkstra-tmc8jw/instalador-preenche-facil/atualizar.ps1" -OutFile $updater -UseBasicParsing }
        catch { Invoke-WebRequest "${raw}main/instalador-preenche-facil/atualizar.ps1" -OutFile $updater -UseBasicParsing }
        & ([scriptblock]::Create((Get-Content $updater -Raw))) -Base $base
    } catch {
        Write-Host "Não deu certo: $($_.Exception.Message)" -ForegroundColor Red
        return
    }

    $auto = $true
    try {
        $run = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$updater`""
        $when = New-ScheduledTaskTrigger -Daily -At '12:00'
        $opts = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
        Register-ScheduledTask -TaskName 'Preenche Facil - atualizar' -Action $run -Trigger $when -Settings $opts -Force | Out-Null
    } catch { $auto = $false }

    $folder = Join-Path $base 'extensao'
    try { Set-Clipboard $folder } catch { }
    Write-Host ''
    Write-Host 'Pronto! Falta só um passo, uma única vez:' -ForegroundColor Green
    Write-Host '  1. No Chrome, digite na barra de endereço:  chrome://extensions'
    Write-Host '  2. Ligue o "Modo do desenvolvedor", no canto superior direito, e deixe sempre ligado.'
    Write-Host '  3. Arraste a pasta "extensao" (a janela que abriu) para dentro dessa página.'
    Write-Host '     Se tiver uma Preenche Fácil antiga na lista, remova a antiga.'
    Write-Host ''
    Write-Host "Não apague esta pasta: $folder"
    if ($auto) { Write-Host 'As próximas atualizações serão automáticas.' }
    else { Write-Host 'Não consegui ligar a atualização automática. Para atualizar, rode este instalador de novo.' -ForegroundColor Yellow }
    try { Start-Process explorer.exe "/select,`"$folder`"" } catch { }
}
