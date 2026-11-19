import { z } from "zod";
import type { Facts } from "./facts";

export const SummarySchema = z
  .object({
    progress: z.array(z.string().min(1).max(400)).min(1).max(6),
    plans: z.array(z.string().min(1).max(400)).min(1).max(6),
    problems: z.array(z.string().min(1).max(400)).min(1).max(6),
  })
  .strict();
export type Summary = z.infer<typeof SummarySchema>;

export const MAX_WORDS = 230;

type Num = { value: number; tol: number };

/** Extrae cifras de un texto en español: 1.234 / 1234 / 12,4 / 482 mil / 1,2 M. Ignora [ids] y marcadores de lista. */
function scan(text: string): Num[] {
  const clean = text
    .replace(/\b\d{1,3}(?:[    ]\d{3})+\b/g, (g) => g.replace(/[    ]/g, ""))
    .replace(/\[[^\]]*\]/g, " ").replace(/^\s*\d+[.)]\s+/gm, "");
  const out: Num[] = [];
  const re = /\d+(?:[.,]\d+)*(?:\s*(mil millones|millones|millón|mil|M)\b)?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(clean))) {
    const body = m[0].replace(/\s*(mil millones|millones|millón|mil|M)$/, "");
    let s = body;
    if (s.includes(".") && s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
    else if (s.includes(",")) s = s.replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    const dec = (s.split(".")[1] ?? "").length;
    const suf = m[1];
    const scale = suf === "mil" ? 1e3 : suf === "M" || suf === "millones" || suf === "millón" ? 1e6 : suf === "mil millones" ? 1e9 : 1;
    out.push({ value: Number(s) * scale, tol: 10 ** -dec * scale });
  }
  return out;
}

export function extractNumbers(text: string): number[] {
  return scan(text).map((n) => n.value);
}

function allowedNumbers(facts: Facts): number[] {
  const set: number[] = [];
  const walk = (v: unknown) => {
    if (typeof v === "number") set.push(Math.abs(v));
    else if (typeof v === "string") for (const g of v.match(/\d+/g) ?? []) set.push(Number(g));
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(facts);
  // conteos derivados que el texto puede mencionar sin inventar: nº de plataformas, de clips destacados
  set.push(facts.plataformas.length, facts.top_clips.length, facts.mejores_franjas.length);
  return set;
}

export function validateSummary(s: Summary, facts: Facts): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  const parsed = SummarySchema.safeParse(s);
  if (!parsed.success) return { ok: false, errors: ["La estructura del resumen no es válida (se esperan progress, plans y problems con 1-6 frases)."] };
  const all = [...s.progress, ...s.plans, ...s.problems];
  const text = all.join("\n");
  if (text.split(/\s+/).filter(Boolean).length > MAX_WORDS) errors.push(`Supera ${MAX_WORDS} palabras.`);
  if (/[<>`]|https?:|www\.|\]\(|javascript:|data:/i.test(text)) errors.push("Contiene marcado, enlaces o código.");

  const ids = new Set<string>([...facts.top_clips.map((c) => c.id)]);
  for (const m of text.matchAll(/\[([^\]]*)\]/g)) {
    if (!ids.has(m[1])) errors.push(`Cita un clip que no está en la entrada: [${m[1]}].`);
  }
  const noIds = text.replace(/\[[^\]]*\]/g, "");
  if (/[\[\]]/.test(noIds)) errors.push("Corchetes sueltos.");

  const allowed = allowedNumbers(facts);
  const seen = new Set<number>();
  for (const n of scan(text)) {
    if (seen.has(n.value)) continue;
    seen.add(n.value);
    const ok = allowed.some((a) => Math.abs(n.value - a) <= n.tol + 1e-9 || Math.abs(n.value - a) <= a * 0.0005);
    if (!ok) errors.push(`La cifra ${n.value} no aparece en los datos de entrada.`);
  }
  return { ok: errors.length === 0, errors };
}
