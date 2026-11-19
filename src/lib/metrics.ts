import { PLATAFORMAS, PLATAFORMA_NOMBRE, type Clip, type Plataforma } from "./types";

export const DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"] as const;
export const FRANJAS = ["0–3 h", "3–6 h", "6–9 h", "9–12 h", "12–15 h", "15–18 h", "18–21 h", "21–24 h"] as const;
export const MIN_CLIPS_FRANJA = 3;
export const MIN_VISTAS_TOP = 100;
const DAY_MS = 86_400_000;

export function parseLocal(s: string) {
  const y = +s.slice(0, 4), mo = +s.slice(5, 7), d = +s.slice(8, 10);
  const hour = +s.slice(11, 13);
  const t = Date.UTC(y, mo - 1, d);
  return { date: s.slice(0, 10), hour, day: Math.floor(t / DAY_MS), weekday: (new Date(t).getUTCDay() + 6) % 7 };
}

export const retentionPct = (c: Clip) => (c.duracion_s > 0 ? Math.min(100, Math.max(0, (c.seg_vistos / c.duracion_s) * 100)) : 0);
const round1 = (n: number) => Math.round(n * 10) / 10;
const dateOfDay = (day: number) => new Date(day * DAY_MS).toISOString().slice(0, 10);
const median = (a: number[]) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
/** Rango percentil 0..1 (empates = rango medio) */
function percentRanks(values: number[]): number[] {
  const n = values.length;
  if (n <= 1) return values.map(() => 0.5);
  return values.map((v) => {
    let lt = 0, eq = 0;
    for (const w of values) { if (w < v) lt++; else if (w === v) eq++; }
    return (lt + (eq - 1) / 2) / (n - 1);
  });
}
const viewsWeightedRetention = (cs: Clip[]) => {
  const w = cs.reduce((s, c) => s + c.vistas_7d, 0);
  if (w === 0) return cs.length ? mean(cs.map(retentionPct)) : 0;
  return cs.reduce((s, c) => s + retentionPct(c) * c.vistas_7d, 0) / w;
};

export type PlatSemana = { plataforma: Plataforma; vistas: number; vistasPrevia: number; variacionPct: number | null; retencionPct: number; clips: number };
export type Franja = { dia: number; franja: number; indice: number; n: number };
export type Top = { id: string; titulo: string; plataforma: Plataforma; puntuacion: number; indiceVistas: number; retencionPct: number; engagementPct: number; razon: string };

export type Metrics = {
  vacio: boolean;
  semana: {
    desde: string; hasta: string; vistas: number; vistasPrevia: number; variacionPct: number | null;
    clips: number; retencionPct: number; retencionPreviaPct: number | null; porPlataforma: PlatSemana[];
  };
  serie: { dias: string[]; porPlataforma: Record<Plataforma, number[]>; inicioSemana: number };
  retencion: { porDuracion: { etiqueta: string; retencionPct: number; clips: number }[]; global: number };
  horas: { celdas: (number | null)[][]; conteo: number[][]; mejores: Franja[] };
  top5: Top[];
};

const pctChange = (now: number, prev: number) => (prev > 0 ? round1(((now - prev) / prev) * 100) : null);

export function computeMetrics(clips: Clip[]): Metrics {
  const emptyHoras = { celdas: Array.from({ length: 7 }, () => Array<number | null>(8).fill(null)), conteo: Array.from({ length: 7 }, () => Array<number>(8).fill(0)), mejores: [] as Franja[] };
  if (clips.length === 0) {
    const z = { shorts: [] as number[], reels: [] as number[], tiktok: [] as number[] };
    return {
      vacio: true,
      semana: { desde: "", hasta: "", vistas: 0, vistasPrevia: 0, variacionPct: null, clips: 0, retencionPct: 0, retencionPreviaPct: null, porPlataforma: [] },
      serie: { dias: [], porPlataforma: z, inicioSemana: 0 },
      retencion: { porDuracion: [], global: 0 },
      horas: emptyHoras, top5: [],
    };
  }
  const info = clips.map((c) => ({ c, p: parseLocal(c.publicado) }));
  const last = Math.max(...info.map((x) => x.p.day));
  const wStart = last - 6, pStart = last - 13;
  const inWeek = info.filter((x) => x.p.day >= wStart && x.p.day <= last).map((x) => x.c);
  const inPrev = info.filter((x) => x.p.day >= pStart && x.p.day < wStart).map((x) => x.c);
  const sum = (cs: Clip[]) => cs.reduce((s, c) => s + c.vistas_7d, 0);

  const porPlataforma: PlatSemana[] = PLATAFORMAS.map((pl) => {
    const a = inWeek.filter((c) => c.plataforma === pl), b = inPrev.filter((c) => c.plataforma === pl);
    return { plataforma: pl, vistas: sum(a), vistasPrevia: sum(b), variacionPct: pctChange(sum(a), sum(b)), retencionPct: round1(viewsWeightedRetention(a)), clips: a.length };
  }).filter((p) => p.clips > 0 || p.vistasPrevia > 0);

  // Serie: vistas de los clips publicados en los 7 días que terminan cada día (ventana móvil de 7 días).
  // El último punto es la semana actual y el punto 21 es la semana anterior, así que el gráfico y las cifras coinciden.
  const dias: string[] = [];
  const diario: Record<Plataforma, number[]> = { shorts: Array(34).fill(0), reels: Array(34).fill(0), tiktok: Array(34).fill(0) };
  for (const x of info) {
    const idx = x.p.day - (last - 33);
    if (idx >= 0 && idx < 34) diario[x.c.plataforma][idx] += x.c.vistas_7d;
  }
  const serie: Record<Plataforma, number[]> = { shorts: [], reels: [], tiktok: [] };
  for (let i = 6; i < 34; i++) {
    dias.push(dateOfDay(last - 33 + i));
    for (const pl of PLATAFORMAS) serie[pl].push(diario[pl].slice(i - 6, i + 1).reduce((x, y) => x + y, 0));
  }

  // Retención por duración
  const buckets: [string, number, number][] = [["hasta 20 s", 0, 20], ["21–40 s", 21, 40], ["41–60 s", 41, 60], ["más de 60 s", 61, 9999]];
  const porDuracion = buckets
    .map(([etiqueta, lo, hi]) => {
      const cs = clips.filter((c) => c.duracion_s >= lo && c.duracion_s <= hi);
      return { etiqueta, retencionPct: round1(viewsWeightedRetention(cs)), clips: cs.length };
    })
    .filter((b) => b.clips > 0);

  // Índice de vistas = vistas / mediana de su plataforma
  const medVistas: Record<string, number> = {};
  const medRet: Record<string, number> = {};
  for (const pl of PLATAFORMAS) {
    const cs = clips.filter((c) => c.plataforma === pl);
    medVistas[pl] = median(cs.map((c) => c.vistas_7d));
    medRet[pl] = median(cs.map(retentionPct));
  }
  const idxVistas = (c: Clip) => (medVistas[c.plataforma] > 0 ? c.vistas_7d / medVistas[c.plataforma] : 0);

  // Mejores horas
  const sumIdx = emptyHoras.conteo.map((r) => r.map(() => 0));
  for (const x of info) {
    const f = Math.min(7, Math.floor(x.p.hour / 3));
    emptyHoras.conteo[x.p.weekday][f]++;
    sumIdx[x.p.weekday][f] += idxVistas(x.c);
  }
  const mejores: Franja[] = [];
  for (let d = 0; d < 7; d++) for (let f = 0; f < 8; f++) {
    const n = emptyHoras.conteo[d][f];
    if (n >= MIN_CLIPS_FRANJA) {
      const v = round1(sumIdx[d][f] / n);
      emptyHoras.celdas[d][f] = v;
      mejores.push({ dia: d, franja: f, indice: v, n });
    }
  }
  mejores.sort((a, b) => b.indice - a.indice || b.n - a.n || a.dia - b.dia || a.franja - b.franja);
  emptyHoras.mejores = mejores.slice(0, 3);

  // Top 5 a repetir
  const elig = clips.filter((c) => c.vistas_7d >= MIN_VISTAS_TOP);
  const eng = (c: Clip) => (c.vistas_7d > 0 ? ((c.likes + 2 * c.comentarios + 3 * c.compartidos) / c.vistas_7d) * 100 : 0);
  const rV = percentRanks(elig.map(idxVistas)), rR = percentRanks(elig.map(retentionPct)), rE = percentRanks(elig.map(eng));
  const top5: Top[] = elig
    .map((c, i) => {
      const iv = idxVistas(c), rt = retentionPct(c), en = eng(c);
      const puntuacion = Math.round((0.45 * rV[i] + 0.35 * rR[i] + 0.2 * rE[i]) * 1000) / 10;
      const nombre = PLATAFORMA_NOMBRE[c.plataforma];
      const partes: string[] = [];
      if (iv >= 1.2) partes.push(`${fmt1(iv)}× la mediana de vistas en ${nombre}`);
      else partes.push(`vistas en la mediana de ${nombre} (${fmt1(iv)}×)`);
      partes.push(`retención del ${fmt0(rt)} % frente a una mediana de ${fmt0(medRet[c.plataforma])} %`);
      if (en >= 8) partes.push(`interacción del ${fmt1(en)} % sobre las vistas`);
      const razon = partes[0].charAt(0).toUpperCase() + partes[0].slice(1) + "; " + partes.slice(1).join("; ") + ".";
      return { id: c.id, titulo: c.titulo, plataforma: c.plataforma, puntuacion, indiceVistas: round1(iv), retencionPct: round1(rt), engagementPct: round1(en), razon };
    })
    .sort((a, b) => b.puntuacion - a.puntuacion || b.indiceVistas - a.indiceVistas || a.id.localeCompare(b.id))
    .slice(0, 5);

  return {
    vacio: false,
    semana: {
      desde: dateOfDay(wStart), hasta: dateOfDay(last),
      vistas: sum(inWeek), vistasPrevia: sum(inPrev), variacionPct: pctChange(sum(inWeek), sum(inPrev)),
      clips: inWeek.length, retencionPct: round1(viewsWeightedRetention(inWeek)),
      retencionPreviaPct: inPrev.length ? round1(viewsWeightedRetention(inPrev)) : null,
      porPlataforma,
    },
    serie: { dias, porPlataforma: serie, inicioSemana: 21 },
    retencion: { porDuracion, global: round1(viewsWeightedRetention(clips)) },
    horas: emptyHoras,
    top5,
  };
}

// formato numérico fijo (idéntico en servidor y cliente)
const nf1 = new Intl.NumberFormat("es", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const nf0 = new Intl.NumberFormat("es", { maximumFractionDigits: 0 });
function fmt1(n: number) { return nf1.format(n); }
function fmt0(n: number) { return nf0.format(n); }
