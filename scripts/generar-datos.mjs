// Generador de datos 100 % sintéticos (semilla fija). No lee ningún dato real.
// Uso: node scripts/generar-datos.mjs  -> src/data/demo-clips.json y public/datos-demo.csv
import { writeFileSync } from "node:fs";

const SEMILLA = 20261118;
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(SEMILLA);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const between = (a, b) => a + rnd() * (b - a);
const gauss = () => {
  let u = 0, v = 0;
  while (u === 0) u = rnd();
  while (v === 0) v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};
const peak = (h, c, w) => Math.exp(-((h - c) ** 2) / (2 * w * w));

const PLAT = {
  shorts: { base: 4200, pico: [[19, 2.5, 1], [8, 2, 0.35]], peso: 0.3 },
  reels: { base: 3100, pico: [[12, 2, 0.6], [20, 2.5, 0.9]], peso: 0.3 },
  tiktok: { base: 6800, pico: [[22, 2.2, 1], [13, 2, 0.4]], peso: 0.4 },
};
const platKeys = Object.keys(PLAT);

const platos = ["tostada de aguacate", "pasta cremosa de limón", "tortilla de patata jugosa", "arroz frito de sobras", "bizcocho de yogur", "ensalada de garbanzos", "pollo al horno con miel", "sopa de tomate asado", "croquetas sin bechamel", "pan de cuchara", "hummus casero", "burritos de desayuno", "galletas de avena", "gazpacho exprés", "tacos de coliflor"];
const ganchos = ["en 5 minutos", "sin horno", "con 3 ingredientes", "que nadie te enseñó", "para la semana", "sin ensuciar nada", "con lo que ya tienes", "del truco de la abuela", "en una sola sartén", "barata y rica"];
const formatos = ["Receta", "Truco", "Error común", "Antes y después", "Probando", "Tutorial", "Mito", "Comparativa"];
const extra = ["🍳", "🥑", "🔥", "", "", "", "", "", "", ""];

const dias = 126;
const fin = Date.UTC(2026, 10, 10); // 10-nov-2026: último día publicado
const clips = [];
let n = 1;
for (let d = dias - 1; d >= 0; d--) {
  const t = fin - d * 86400000;
  const fecha = new Date(t);
  const dow = (fecha.getUTCDay() + 6) % 7; // lunes = 0
  const cuantos = rnd() < 0.18 ? 1 : rnd() < 0.7 ? 2 : 3;
  for (let k = 0; k < cuantos; k++) {
    let r = rnd(), plat = platKeys[0], acum = 0;
    for (const p of platKeys) { acum += PLAT[p].peso; if (r <= acum) { plat = p; break; } }
    const cfg = PLAT[plat];
    // hora de publicación sesgada hacia los picos de cada plataforma
    let hora = Math.floor(between(7, 24));
    if (rnd() < 0.65) { const [c, w] = pick(cfg.pico); hora = Math.max(0, Math.min(23, Math.round(c + gauss() * w))); }
    const min = Math.floor(between(0, 60));
    const efHora = 0.55 + cfg.pico.reduce((s, [c, w, a]) => s + a * peak(hora, c, w), 0);
    const efDia = dow >= 5 ? 1.18 : dow === 2 ? 0.88 : 1;
    const crec = 1 + 0.0028 * (dias - d); // crecimiento lento
    let efSemana = 1;
    if (d < 7 && plat === "tiktok") efSemana = 0.62; // caída reciente de TikTok (se ve en «Problemas»)
    if (d < 7 && plat === "reels") efSemana = 1.35; // subida reciente de Reels
    const duracion = Math.round(between(11, 78));
    const viral = rnd() < 0.025 ? between(4, 9) : 1;
    let vistas = Math.round(cfg.base * efHora * efDia * crec * efSemana * Math.exp(gauss() * 0.55) * viral);
    vistas = Math.max(0, vistas);
    let ret = 0.8 - 0.0062 * (duracion - 15) + gauss() * 0.07;
    ret = Math.max(0.22, Math.min(0.96, ret));
    const seg = Math.round(ret * duracion * 10) / 10;
    const titulo = `${pick(formatos)}: ${pick(platos)} ${pick(ganchos)} ${pick(extra)}`.trim();
    clips.push({
      id: "c-" + String(n++).padStart(4, "0"),
      titulo,
      plataforma: plat,
      publicado: `${fecha.toISOString().slice(0, 10)}T${String(hora).padStart(2, "0")}:${String(min).padStart(2, "0")}`,
      duracion_s: duracion,
      vistas_7d: vistas,
      likes: Math.round(vistas * between(0.04, 0.11)),
      comentarios: Math.round(vistas * between(0.002, 0.008)),
      compartidos: Math.round(vistas * between(0.003, 0.015)),
      seg_vistos: seg,
    });
  }
}

writeFileSync("src/data/demo-clips.json", JSON.stringify(clips));
const H = ["id", "titulo", "plataforma", "publicado", "duracion_s", "vistas_7d", "likes", "comentarios", "compartidos", "seg_vistos"];
const esc = (v) => { const s = String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
writeFileSync("public/datos-demo.csv", [H.join(","), ...clips.map((c) => H.map((h) => esc(c[h])).join(","))].join("\n") + "\n");
console.log(`clips: ${clips.length}, semilla: ${SEMILLA}`);
