@echo off
setlocal

cd /d "%~dp0"

set "NODE_EXE="
set "NPM_CMD="

if exist "%ProgramFiles%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"
if not defined NODE_EXE if exist "%ProgramFiles(x86)%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles(x86)%\nodejs\node.exe"
if not defined NODE_EXE if exist "%LocalAppData%\Programs\nodejs\node.exe" set "NODE_EXE=%LocalAppData%\Programs\nodejs\node.exe"
if not defined NODE_EXE set "NODE_EXE=node"

"%NODE_EXE%" --version >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js no encontrado.
  echo Instala Node.js 18 o superior y vuelve a intentarlo.
  pause
  exit /b 1
)

if /i "%NODE_EXE%"=="node" (
  set "NPM_CMD=npm"
) else (
  for %%D in ("%NODE_EXE%") do set "NODE_DIR=%%~dpD"
  set "NPM_CMD=%NODE_DIR%npm.cmd"
  if not exist "%NPM_CMD%" set "NPM_CMD=npm"
)

if not exist "node_modules" (
  echo Instalando dependencias por primera vez...
  call "%NPM_CMD%" install
  if errorlevel 1 (
    echo [ERROR] No se pudieron instalar las dependencias.
    pause
    exit /b 1
  )
)

rem Si ya hay un servidor en el puerto 3000, no lanzamos otra instancia
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }"
if not errorlevel 1 (
  echo Ya hay una instancia ejecutandose en http://localhost:3000
  start "" "http://localhost:3000"
  exit /b 0
)

echo Iniciando servicio en una nueva ventana...
start "Plantillas MJML - Servidor" cmd /k call "%~dp0run-dev.bat"

timeout /t 2 /nobreak >nul
start "" "http://localhost:3000"

echo Listo. Si el navegador no abre la pagina, entra en:
echo http://localhost:3000
exit /b 0
