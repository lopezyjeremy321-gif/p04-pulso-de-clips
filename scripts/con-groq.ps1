# Ejecuta un comando con GROQ_API_KEY tomada en tiempo de ejecución del .env de viralclip-pro
# (solo en el entorno de ESTE proceso; no se copia ni se imprime). Uso: .\scripts\con-groq.ps1 npm run dev
param([Parameter(ValueFromRemainingArguments = $true)][string[]]$Cmd)
$envFile = 'D:\ClaudeBrain\proyectos\viralclip-pro\.env'
$line = Select-String -Path $envFile -Pattern '^\s*GROQ_API_KEY\s*=' | Select-Object -First 1
if (-not $line) { Write-Error 'No hay GROQ_API_KEY en el .env de viralclip-pro'; exit 1 }
$val = ($line.Line -split '=', 2)[1].Trim().Trim('"').Trim("'")
$env:GROQ_API_KEY = $val
$env:npm_config_cache = 'D:\ClaudeBrain\cache\npm'
& $Cmd[0] @($Cmd | Select-Object -Skip 1)
exit $LASTEXITCODE
