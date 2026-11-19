// Lighthouse sobre un Chromium lanzado por Playwright (puerto de depuración 3149 del rango P04).
import { chromium } from "@playwright/test";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
const [,, url = "http://localhost:3140/", ...modes] = process.argv;
const combos = modes.length ? modes : ["mobile-light", "mobile-dark", "desktop-light", "desktop-dark"];
for (const combo of combos) {
  const [dev, sch] = combo.split("-");
  const args = ["--remote-debugging-port=3149", "--no-sandbox"];
  if (sch === "dark") args.push("--force-dark-mode");
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true, args });
  const ctx = await browser.newContext({ colorScheme: sch });
  const p = await ctx.newPage();
  await p.goto("about:blank");
  const lh = ["D:/ClaudeBrain/cache/lh/node_modules/lighthouse/cli/index.js", url, "--port=3149", "--output=json", `--output-path=docs/lighthouse/${combo}.json`, "--quiet", "--only-categories=performance,accessibility,best-practices,seo"];
  if (dev === "desktop") lh.push("--preset=desktop");
  const r = spawnSync("node", lh, { encoding: "utf8" });
  await browser.close();
  try {
    const j = JSON.parse(readFileSync(`docs/lighthouse/${combo}.json`, "utf8"));
    const c = j.categories, a = j.audits;
    console.log(combo, Object.entries(c).map(([k, v]) => `${k}:${Math.round(v.score * 100)}`).join(" "), "LCP", a["largest-contentful-paint"].displayValue, "CLS", a["cumulative-layout-shift"].displayValue, "TBT", a["total-blocking-time"].displayValue, "FCP", a["first-contentful-paint"].displayValue);
  } catch { console.log(combo, "fallo", r.stdout?.slice(-300), r.stderr?.slice(-300)); }
}
