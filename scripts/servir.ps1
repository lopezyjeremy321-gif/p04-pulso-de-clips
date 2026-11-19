# Reconstruye y sirve en el puerto 3140 (rango P04). Uso: .\scripts\servir.ps1 [-SinIA]
param([switch]$SinIA)
Set-Location $PSScriptRoot\..
Get-NetTCPConnection -LocalPort 3140 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
$env:npm_config_cache = 'D:\ClaudeBrain\cache\npm'
npx next build
$env:PORT = '3140'
if ($SinIA) { $env:AI_MODE = 'demo'; npx next start } else { .\scripts\con-groq.ps1 npx next start }
