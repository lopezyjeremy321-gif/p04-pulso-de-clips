#!/bin/bash
cd D:/ClaudeBrain/proyectos/P04
export npm_config_cache='D:\ClaudeBrain\cache\npm'
npx next build > build.log 2>&1
echo BUILD-FIN >> build.log
PORT=3140 powershell -NoProfile -File scripts/con-groq.ps1 npx next start > server.log 2> server.err &
