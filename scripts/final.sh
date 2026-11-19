#!/bin/bash
cd D:/ClaudeBrain/proyectos/P04
export CHROMIUM_PATH=/d/ClaudeBrain/cache/ms-playwright/chromium-1248/chrome-win64/chrome.exe
npx vitest run > vitest.log 2>&1
npx playwright test > e2e.log 2>&1
node scripts/captura.mjs http://localhost:3140 docs/capturas > captura.log 2>&1
for c in "mobile light" "mobile dark" "desktop light" "desktop dark"; do scripts/lh-run.sh $c; done > lh-todo.log 2>&1
echo FIN >> lh-todo.log
