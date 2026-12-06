@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Necesitas instalar Node.js 24 o posterior para iniciar el simulador.
  pause
  exit /b 1
)
node -e "if(Number(process.versions.node.split('.')[0])<24)process.exit(1)"
if errorlevel 1 (
  echo Actualiza Node.js a la version 24 o posterior.
  pause
  exit /b 1
)
echo SENATI - TORRES TECNOLOGICAS 3D
echo Abre http://127.0.0.1:5500/ en tu navegador.
echo Conserva esta ventana abierta mientras utilizas el simulador.
echo.
node server.cjs
pause
