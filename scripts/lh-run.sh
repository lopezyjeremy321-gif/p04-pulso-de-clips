#!/bin/bash
# Lighthouse (4 categorías) con Chrome instalado; uso: scripts/lh-run.sh <mobile|desktop> <light|dark>
dev=$1; sch=$2
export CHROME_PATH="/c/Program Files/Google/Chrome/Application/chrome.exe"
FLAGS="--headless=new --no-sandbox"
[ "$sch" = dark ] && FLAGS="$FLAGS --force-dark-mode"
PRESET=""; [ "$dev" = desktop ] && PRESET="--preset=desktop"
node D:/ClaudeBrain/cache/lh/node_modules/lighthouse/cli/index.js http://localhost:3140/ $PRESET --chrome-flags="$FLAGS" --output=json --output-path=docs/lighthouse/$dev-$sch.json --quiet --only-categories=performance,accessibility,best-practices,seo
node -e 'const r=require("./docs/lighthouse/'$dev-$sch'.json");console.log("'$dev-$sch'", r.runtimeError&&r.runtimeError.code, Object.entries(r.categories).map(([k,v])=>k+":"+Math.round(v.score*100)).join(" "),"LCP",r.audits["largest-contentful-paint"].displayValue,"CLS",r.audits["cumulative-layout-shift"].displayValue,"TBT",r.audits["total-blocking-time"].displayValue)'
