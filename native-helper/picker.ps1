$ErrorActionPreference = 'Stop'
$inputStream = [Console]::OpenStandardInput()
$outputStream = [Console]::OpenStandardOutput()
$reader = New-Object IO.BinaryReader($inputStream)
try {
  $length = $reader.ReadUInt32()
  if ($length -gt 65536) { throw 'Invalid request' }
  $request = [Text.Encoding]::UTF8.GetString($reader.ReadBytes($length)) | ConvertFrom-Json
  if ($request.action -ne 'pick') { throw 'Invalid action' }
  Add-Type -AssemblyName System.Windows.Forms
  $dialog = New-Object Windows.Forms.FolderBrowserDialog
  $dialog.Description = 'Select download folder'
  $dialog.ShowNewFolderButton = $true
  if ($request.path -and [IO.Directory]::Exists($request.path)) { $dialog.SelectedPath = $request.path }
  $owner = New-Object Windows.Forms.Form
  $owner.TopMost = $true
  $owner.ShowInTaskbar = $false
  $owner.Opacity = 0
  $owner.Show()
  try { if ($dialog.ShowDialog($owner) -eq [Windows.Forms.DialogResult]::OK) { $result = @{path=$dialog.SelectedPath} } else { $result = @{cancelled=$true} } } finally { $dialog.Dispose(); $owner.Dispose() }
} catch { $result = @{error=$_.Exception.Message} }
$bytes = [Text.Encoding]::UTF8.GetBytes(($result | ConvertTo-Json -Compress))
$prefix = [BitConverter]::GetBytes([uint32]$bytes.Length)
$outputStream.Write($prefix,0,4)
$outputStream.Write($bytes,0,$bytes.Length)
$outputStream.Flush()
