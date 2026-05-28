@echo off
setlocal EnableExtensions
cd /d "%~dp0"

echo ===============================================
echo   Instalador - Constructor de Boletines MJML
echo ===============================================
echo.

set "NODE_EXE="
set "NPM_CMD="

if exist "%ProgramFiles%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles%\nodejs\node.exe"
if not defined NODE_EXE if exist "%ProgramFiles(x86)%\nodejs\node.exe" set "NODE_EXE=%ProgramFiles(x86)%\nodejs\node.exe"
if not defined NODE_EXE if exist "%LocalAppData%\Programs\nodejs\node.exe" set "NODE_EXE=%LocalAppData%\Programs\nodejs\node.exe"
if not defined NODE_EXE set "NODE_EXE=node"

"%NODE_EXE%" --version >nul 2>&1
if errorlevel 1 (
  echo [ERROR] No se encontro Node.js.
  echo Instala Node.js 18 o superior y vuelve a ejecutar este instalador.
  echo Descarga oficial: https://nodejs.org/
  pause
  exit /b 1
)

for /f %%M in ('"%NODE_EXE%" -p "process.versions.node.split('.')[0]"') do set "NODE_MAJOR=%%M"
if not defined NODE_MAJOR (
  echo [ERROR] No se pudo verificar la version de Node.js.
  pause
  exit /b 1
)
if %NODE_MAJOR% LSS 18 (
  echo [ERROR] Tu version de Node.js es antigua. Se requiere Node.js 18+.
  echo Version detectada:
  "%NODE_EXE%" --version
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

echo Instalando dependencias...
if exist "package-lock.json" (
  call "%NPM_CMD%" ci
) else (
  call "%NPM_CMD%" install
)
if errorlevel 1 (
  echo [ERROR] No se pudieron instalar las dependencias.
  pause
  exit /b 1
)

if not exist "data\drafts" mkdir "data\drafts" >nul 2>&1
if not exist "data\uploads" mkdir "data\uploads" >nul 2>&1
if not exist "data\drafts\.gitkeep" type nul > "data\drafts\.gitkeep"
if not exist "data\uploads\.gitkeep" type nul > "data\uploads\.gitkeep"

echo.
set /p "CREATE_SHORTCUT=Crear acceso directo en el escritorio (S/N)? "
if /i "%CREATE_SHORTCUT%"=="S" (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0crear-acceso-directo.ps1" -EnEscritorio
)

echo.
echo Instalacion finalizada correctamente.
echo.
set /p "START_NOW=Abrir la aplicacion ahora (S/N)? "
if /i "%START_NOW%"=="S" (
  call "%~dp0iniciar-ui.bat"
)

exit /b 0
