$ErrorActionPreference = 'Stop'
$dest = Join-Path $env:LOCALAPPDATA 'FilecxxFolderPicker'
New-Item -ItemType Directory -Force $dest | Out-Null
Copy-Item (Join-Path $PSScriptRoot 'picker.ps1'),(Join-Path $PSScriptRoot 'picker.cmd') $dest -Force
$manifest = @{name='com.filecxx.folderpicker';description='Filecxx folder picker';path=(Join-Path $dest 'picker.cmd');type='stdio';allowed_origins=@('chrome-extension://ejniafeckkknbdahofmmfnpebldklnba/')}
$manifestPath = Join-Path $dest 'host.json'
[IO.File]::WriteAllText($manifestPath,($manifest | ConvertTo-Json -Depth 4), (New-Object Text.UTF8Encoding($false)))
foreach ($key in @('HKCU:\Software\Google\Chrome\NativeMessagingHosts\com.filecxx.folderpicker','HKCU:\Software\Microsoft\Edge\NativeMessagingHosts\com.filecxx.folderpicker','HKCU:\Software\Chromium\NativeMessagingHosts\com.filecxx.folderpicker')) { New-Item -Force $key | Out-Null; Set-Item -Path $key -Value $manifestPath }
Write-Host 'Installed. Restart browser if necessary.'
