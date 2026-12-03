# Diagnóstico de hardware para Natsuki (Windows 11)
# Solo consulta datos generales del equipo. No recopila claves, archivos, nombres de usuario ni números de serie.
$ErrorActionPreference = 'SilentlyContinue'

$cpu = (Get-CimInstance Win32_Processor | Select-Object -First 1 -ExpandProperty Name)
$ramBytes = (Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory
$ramGb = if ($ramBytes) { [math]::Round($ramBytes / 1GB, 1) } else { 'No disponible' }
$gpus = Get-CimInstance Win32_VideoController
$gpuLines = @()
foreach ($gpu in $gpus) {
    $vram = if ($gpu.AdapterRAM) { [math]::Round($gpu.AdapterRAM / 1GB, 1) } else { 'No reportada por Windows' }
    $gpuLines += "  - $($gpu.Name) | VRAM reportada: $vram GB | Driver: $($gpu.DriverVersion)"
}
if (-not $gpuLines) { $gpuLines = @('  - No se detectó adaptador gráfico') }

$node = (node --version 2>&1 | Select-Object -First 1)
$npm = (npm --version 2>&1 | Select-Object -First 1)
$python = (python --version 2>&1 | Select-Object -First 1)
$ffmpeg = (ffmpeg -version 2>&1 | Select-Object -First 1)
$nvidia = if (Get-Command nvidia-smi -ErrorAction SilentlyContinue) {
    (nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv,noheader 2>&1 | Out-String).Trim()
} else {
    'nvidia-smi no está instalado o no hay controlador NVIDIA disponible'
}
$cuda = if (Get-Command nvcc -ErrorAction SilentlyContinue) {
    (nvcc --version 2>&1 | Select-String 'release' | Select-Object -First 1).ToString().Trim()
} else {
    'CUDA Toolkit (nvcc) no detectado'
}
$disk = Get-PSDrive -Name C
$freeGb = if ($disk) { [math]::Round($disk.Free / 1GB, 1) } else { 'No disponible' }

$report = @(
    'NATSKI - DIAGNOSTICO DE HARDWARE'
    "Fecha: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
    "Sistema: $((Get-CimInstance Win32_OperatingSystem).Caption)"
    "CPU: $cpu"
    "RAM: $ramGb GB"
    'GPU(s):'
    $gpuLines
    "NVIDIA-SMI: $nvidia"
    "CUDA: $cuda"
    "Node.js: $node"
    "npm: $npm"
    "Python: $python"
    "FFmpeg: $ffmpeg"
    "Espacio libre en C: $freeGb GB"
    ''
    'El informe no contiene credenciales ni se ha enviado a ningun servicio.'
) -join "`r`n"

Write-Output $report
try {
    $desktop = [Environment]::GetFolderPath('Desktop')
    if ($desktop -and (Test-Path $desktop)) {
        $path = Join-Path $desktop 'Natsuki-hardware-report.txt'
        Set-Content -Path $path -Value $report -Encoding UTF8
        Write-Host "`nInforme guardado en: $path"
    }
} catch {
    Write-Host 'No se pudo guardar el informe; puedes copiar el texto mostrado arriba.'
}
