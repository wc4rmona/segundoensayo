@echo off
setlocal EnableExtensions
title Natsuki - Iniciando

set "APP_DIR=%USERPROFILE%\Natsuki-Preview"
set "TEMP_DIR=%TEMP%\Natsuki-Preview-Setup"
set "ZIP_FILE=%TEMP%\Natsuki-Preview.zip"
set "SOURCE_ENV=D:\Github\segundoensayo\.env.local"
set "BRANCH_ZIP=https://codeload.github.com/wc4rmona/segundoensayo/zip/refs/heads/feature/natsuki-streaming-conversation"

echo.
echo  ============================================
echo             N A T S U K I
echo       Preparando tu asistente personal
echo  ============================================
echo.

where node.exe >nul 2>nul
if errorlevel 1 (
  echo ERROR: No encuentro Node.js. Instala Node.js 22 LTS y vuelve a abrir este archivo.
  pause
  exit /b 1
)

if exist "%APP_DIR%\.natsuki-preview-managed" (
  echo Actualizando la copia de prueba anterior...
  rmdir /s /q "%APP_DIR%"
) else if exist "%APP_DIR%" (
  echo ERROR: Ya existe %APP_DIR% y no parece ser una carpeta creada por este lanzador.
  echo No la voy a borrar. Renombrala y vuelve a ejecutar este archivo.
  pause
  exit /b 1
)

if exist "%TEMP_DIR%" rmdir /s /q "%TEMP_DIR%"
mkdir "%TEMP_DIR%" || goto :error

echo [1/4] Descargando la version validada de GitHub...
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; Invoke-WebRequest -Uri '%BRANCH_ZIP%' -OutFile '%ZIP_FILE%'"
if errorlevel 1 goto :error

echo [2/4] Preparando archivos...
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; Expand-Archive -LiteralPath '%ZIP_FILE%' -DestinationPath '%TEMP_DIR%' -Force; $src=Get-ChildItem -LiteralPath '%TEMP_DIR%' -Directory | Select-Object -First 1; if(-not $src){throw 'No se encontro el proyecto dentro del ZIP'}; New-Item -ItemType Directory -Path '%APP_DIR%' -Force | Out-Null; Copy-Item -Path (Join-Path $src.FullName '*') -Destination '%APP_DIR%' -Recurse -Force; New-Item -ItemType File -Path '%APP_DIR%\.natsuki-preview-managed' -Force | Out-Null; if(Test-Path '%SOURCE_ENV%'){Copy-Item '%SOURCE_ENV%' '%APP_DIR%\.env.local' -Force; Write-Output 'Se reutilizo la configuracion local existente.'} elseif(-not (Test-Path '%APP_DIR%\.env.local')){Copy-Item '%APP_DIR%\.env.local.example' '%APP_DIR%\.env.local'; Write-Output 'Se creo .env.local de ejemplo; agrega tu API key si aun no esta configurada.'}"
if errorlevel 1 goto :error

cd /d "%APP_DIR%"
echo [3/4] Instalando dependencias (solo la primera vez)...
call npm.cmd ci
if errorlevel 1 goto :error

echo [4/4] Compilando Natsuki...
call npm.cmd run build
if errorlevel 1 goto :error

echo.
echo Natsuki esta lista. Abriendo http://127.0.0.1:3000
start "" "http://127.0.0.1:3000"
echo.
echo Deja esta ventana abierta mientras conversas con Natsuki.
echo Para apagarla, presiona Ctrl+C.
echo.
call npm.cmd run start
goto :eof

:error
echo.
echo No se pudo completar el inicio. El proyecto y los mensajes de error estan en:
echo %APP_DIR%
echo.
pause
exit /b 1
