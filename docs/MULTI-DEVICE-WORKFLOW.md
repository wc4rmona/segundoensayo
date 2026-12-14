# Trabajo de Natsuki desde varios equipos

## Rama compartida

El desarrollo activo se realiza en `feature/natsuki-streaming-conversation`. No trabajar directamente en `main`.

## Preparación de cada equipo

1. Instalar Git for Windows: https://git-scm.com/download/win. GitHub Desktop es opcional para revisar y publicar commits: https://desktop.github.com/
2. En el primer uso, ejecutar `SINCRONIZAR-Y-ABRIR-NATSUKI.bat` descargado desde la rama de trabajo. Si no está dentro de una copia Git, el script clona el proyecto en `%USERPROFILE%\Natsuki-Dev`.
3. El script verifica la rama, comprueba que no haya cambios locales sin guardar, actualiza con `git pull --ff-only`, instala dependencias y arranca Next en `http://127.0.0.1:3000`.
4. En el otro equipo, repetir el mismo paso para recibir los commits publicados.

## Regla para alternar equipos

- Antes de cambiar de equipo: guardar los archivos y usar GitHub Desktop para hacer Commit y Push.
- En el otro equipo: ejecutar el BAT para Fetch/Pull y actualizar.
- Si el BAT detecta cambios locales sin commit, se detiene. No descarta ni sobrescribe esos cambios.
- No editar simultáneamente los mismos archivos en ambos equipos.

## Credenciales y archivos locales

- `.env.local` está excluido por `.gitignore`; no se sube a GitHub.
- Cada equipo necesita su propio `.env.local`. En el primer arranque se crea desde `.env.local.example`.
- Copiar las credenciales entre equipos solo por un medio privado y seguro. Nunca pegarlas en GitHub, commits, capturas o el chat.
- `node_modules` y `.next` son locales y se reconstruyen en cada equipo.

## Conservación

- El script solo hace actualización fast-forward; no ejecuta reset, clean ni checkout automático.
- La carpeta existente `D:\Github\segundoensayo` no se elimina ni se reemplaza.
- Mantener los cambios publicados en la rama de trabajo; fusionar PRs hacia `main` requiere una decisión explícita.
