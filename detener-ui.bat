@echo off
setlocal

echo Buscando procesos del servidor...
for /f "tokens=2 delims=," %%I in ('tasklist /v /fo csv ^| findstr /i "Plantillas MJML - Servidor"') do (
  taskkill /PID %%~I /F >nul 2>&1
)

echo Servicio detenido (si estaba en ejecución).
exit /b 0
