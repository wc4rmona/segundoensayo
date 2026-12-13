@echo off
setlocal EnableExtensions
title Natsuki - Sincronizar y abrir
set "REPO_URL=https://github.com/wc4rmona/segundoensayo.git"
set "WORK_BRANCH=feature/natsuki-streaming-conversation"
set "LOCAL_DIR=%~dp0"
set "APP_DIR="
set "LOG_FILE=%USERPROFILE%\Natsuki-sync.log"

> "%LOG_FILE%" echo Natsuki sync - %DATE% %TIME%

where git.exe >nul 2>nul
if errorlevel 1 (
  echo ERROR: Git no esta instalado.
  echo Instala Git for Windows desde https://git-scm.com/download/win y vuelve a ejecutar este archivo.
  echo Git no encontrado.>>"%LOG_FILE%"
  start "" "https://git-scm.com/download/win"
  pause
  exit /b 1
)

git -C "%LOCAL_DIR%" rev-parse --show-toplevel >nul 2>nul
if not errorlevel 1 (
  for /f "delims=" %%I in ('git -C "%LOCAL_DIR%" rev-parse --show-toplevel') do set "APP_DIR=%%I"
) else (
  rem Reutiliza la carpeta conocida del laptop si existe; en otro caso usa Natsuki-Dev.
  if exist "D:\Github\segundoensayo\.git" (
    set "APP_DIR=D:\Github\segundoensayo"
  ) else (
    set "APP_DIR=%USERPROFILE%\Natsuki-Dev"
  )
)

rem La clonacion se hace fuera del bloque IF para evitar expansion prematura de APP_DIR.
if not exist "%APP_DIR%\.git" (
  if exist "%APP_DIR%" (
    echo ERROR: Existe "%APP_DIR%" pero no es un repositorio Git. No lo modificare.
    goto :error
  )
  echo Primera preparacion de Natsuki en este equipo...
  echo Destino: "%APP_DIR%"
  git clone --branch "%WORK_BRANCH%" --single-branch "%REPO_URL%" "%APP_DIR%"
  if errorlevel 1 goto :error
)

cd /d "%APP_DIR%"
if errorlevel 1 goto :error

for /f "delims=" %%B in ('git branch --show-current') do set "CURRENT_BRANCH=%%B"
if /i not "%CURRENT_BRANCH%"=="%WORK_BRANCH%" (
  echo ERROR: La carpeta esta en la rama "%CURRENT_BRANCH%".
  echo Se esperaba "%WORK_BRANCH%". No cambiare de rama automaticamente.
  goto :error
)

git status --porcelain > "%TEMP%\natsuki-git-status.txt"
for %%A in ("%TEMP%\natsuki-git-status.txt") do if %%~zA GTR 0 (
  echo.
  echo DETENIDO: Hay cambios locales sin guardar en Git.
  echo No voy a sobrescribirlos ni descartarlos.
  echo Abre GitHub Desktop, revisa los cambios y haz Commit y Push antes de sincronizar.
  type "%TEMP%\natsuki-git-status.txt"
  goto :error
)

echo Sincronizando con GitHub...
git fetch origin
if errorlevel 1 goto :error
git pull --ff-only origin "%WORK_BRANCH%"
if errorlevel 1 (
  echo No fue posible actualizar en modo seguro. Puede haber cambios divergentes.
  goto :error
)

if not exist ".env.local" (
  if exist ".env.local.example" (
    copy ".env.local.example" ".env.local" >nul
    echo Se creo .env.local desde la plantilla. Configura tus credenciales localmente.
  )
)

echo Instalando dependencias...
call npm.cmd ci
if errorlevel 1 goto :error

echo.
echo Natsuki sincronizada. Iniciando modo desarrollo...
echo La carpeta de trabajo es: %APP_DIR%
echo El servidor se ejecuta en http://127.0.0.1:3000
echo No cierres esta ventana mientras trabajas.
call npm.cmd run dev
goto :eof

:error
echo.
echo No se modificaron ni eliminaron tus cambios locales.
echo Registro: %LOG_FILE%
echo.>>"%LOG_FILE%"
echo Error en sincronizacion o inicio.>>"%LOG_FILE%"
pause
exit /b 1
