param(
  [switch]$EnEscritorio
)

$baseDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$launcherPath = Join-Path $baseDir "iniciar-ui.bat"

if (-not (Test-Path -LiteralPath $launcherPath)) {
  throw "No se encuentra iniciar-ui.bat en: $launcherPath"
}

$shell = New-Object -ComObject WScript.Shell

function New-ShortcutFile {
  param(
    [Parameter(Mandatory = $true)][string]$ShortcutPath
  )

  $shortcut = $shell.CreateShortcut($ShortcutPath)
  $shortcut.TargetPath = $launcherPath
  $shortcut.WorkingDirectory = $baseDir
  $shortcut.WindowStyle = 1
  $shortcut.Description = "Abrir Constructor de Boletines MJML"
  $shortcut.IconLocation = "$env:SystemRoot\System32\SHELL32.dll,137"
  $shortcut.Save()
}

$localShortcut = Join-Path $baseDir "Constructor Boletines MJML.lnk"
New-ShortcutFile -ShortcutPath $localShortcut
Write-Output "Acceso directo creado: $localShortcut"

if ($EnEscritorio) {
  $desktop = [Environment]::GetFolderPath("Desktop")
  if ($desktop -and (Test-Path -LiteralPath $desktop)) {
    $desktopShortcut = Join-Path $desktop "Constructor Boletines MJML.lnk"
    New-ShortcutFile -ShortcutPath $desktopShortcut
    Write-Output "Acceso directo creado en escritorio: $desktopShortcut"
  } else {
    Write-Warning "No se ha encontrado carpeta de escritorio para este usuario."
  }
}
