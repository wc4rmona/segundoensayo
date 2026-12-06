@echo off
setlocal EnableExtensions
title Natsuki - Iniciando
set "LOG_FILE=%USERPROFILE%\Natsuki-Preview-inicio.log"
> "%LOG_FILE%" echo Inicio de Natsuki - %DATE% %TIME%

set "APP_DIR=%USERPROFILE%\Natsuki-Preview"
set "NAT_PORT=3000"
set "NAT_URL=http://127.0.0.1:3000/"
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
echo Descargando proyecto...>>"%LOG_FILE%"
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; Invoke-WebRequest -Uri '%BRANCH_ZIP%' -OutFile '%ZIP_FILE%'"
if errorlevel 1 goto :error

echo [2/4] Preparando archivos...
echo Preparando archivos...>>"%LOG_FILE%"
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; Expand-Archive -LiteralPath '%ZIP_FILE%' -DestinationPath '%TEMP_DIR%' -Force; $src=Get-ChildItem -LiteralPath '%TEMP_DIR%' -Directory | Select-Object -First 1; if(-not $src){throw 'No se encontro el proyecto dentro del ZIP'}; New-Item -ItemType Directory -Path '%APP_DIR%' -Force | Out-Null; Copy-Item -Path (Join-Path $src.FullName '*') -Destination '%APP_DIR%' -Recurse -Force; New-Item -ItemType File -Path '%APP_DIR%\.natsuki-preview-managed' -Force | Out-Null; if(Test-Path '%SOURCE_ENV%'){Copy-Item '%SOURCE_ENV%' '%APP_DIR%\.env.local' -Force; Write-Output 'Se reutilizo la configuracion local existente.'} elseif(-not (Test-Path '%APP_DIR%\.env.local')){Copy-Item '%APP_DIR%\.env.local.example' '%APP_DIR%\.env.local'; Write-Output 'Se creo .env.local de ejemplo; agrega tu API key si aun no esta configurada.'}"
if errorlevel 1 goto :error

cd /d "%APP_DIR%"
echo [3/4] Instalando dependencias...
echo Instalando dependencias...>>"%LOG_FILE%"
call npm.cmd ci
if errorlevel 1 goto :error

echo [4/4] Compilando Natsuki...
echo Compilando Natsuki...>>"%LOG_FILE%"
call npm.cmd run build
if errorlevel 1 goto :error

echo.
echo Iniciando Natsuki en el puerto %NAT_PORT%...
echo Iniciando servidor en puerto %NAT_PORT%...>>"%LOG_FILE%"
start "Natsuki - Servidor" /D "%APP_DIR%" cmd.exe /k "set PORT=%NAT_PORT% && set HOSTNAME=127.0.0.1 && call npm.cmd run start"

echo Esperando a que Natsuki responda...
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $ready=$false; for($i=0;$i -lt 60;$i++){try{$r=Invoke-WebRequest -Uri '%NAT_URL%' -UseBasicParsing -TimeoutSec 2; if($r.StatusCode -eq 200){$ready=$true; break}}catch{}; Start-Sleep -Seconds 2}; if(-not $ready){throw 'Natsuki no respondio en el puerto %NAT_PORT% dentro del tiempo esperado.'}"
if errorlevel 1 goto :error

echo.
echo Natsuki esta lista. Abriendo %NAT_URL%
echo Natsuki lista en %NAT_URL%>>"%LOG_FILE%"
start "" "%NAT_URL%"
echo.
echo Servidor de Natsuki en una ventana independiente.
echo Puedes cerrar esta ventana del lanzador.
goto :eof

:error
echo.
echo No se pudo completar el inicio. El proyecto y los mensajes de error estan en:
echo Revisa el registro: %LOG_FILE%
echo Error durante el inicio.>>"%LOG_FILE%"
echo %APP_DIR%
echo.
pause
exit /b 1
