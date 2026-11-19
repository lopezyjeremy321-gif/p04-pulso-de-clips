import { chromium } from "@playwright/test";
const [,, url = "http://localhost:3140", out = "docs/capturas", ...rest] = process.argv;
const exe = process.env.CHROMIUM_PATH;
const browser = await chromium.launch({ executablePath: exe });
for (const [name, vp, scheme] of [["escritorio-claro", { width: 1440, height: 900 }, "light"], ["escritorio-oscuro", { width: 1440, height: 900 }, "dark"], ["movil-claro", { width: 390, height: 844 }, "light"], ["movil-oscuro", { width: 390, height: 844 }, "dark"]]) {
  const ctx = await browser.newContext({ viewport: vp, colorScheme: scheme, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errs = [];
  page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
  page.on("pageerror", (e) => errs.push(String(e)));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  // content-visibility:auto pinta las secciones al llegar a ellas: se recorre la página antes de la captura completa
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } window.scrollTo(0, 0); });
  await page.addStyleTag({ content: "*{content-visibility:visible !important}" });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
  console.log(name, "errores de consola:", errs.length, errs.slice(0, 3));
  await ctx.close();
}
await browser.close();
