import { PLATAFORMA_NOMBRE } from "../types";
import type { Facts } from "./facts";
import type { Summary } from "./validate";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const nf = new Intl.NumberFormat("es", { maximumFractionDigits: 1 });
const n = (v: number) => nf.format(v);
const d = (iso: string) => `${Number(iso.slice(8, 10))} de ${MESES[Number(iso.slice(5, 7)) - 1]}`;

/** Resumen sin IA: plantilla determinista. Cada cifra sale directamente de la entrada. */
export function templateSummary(f: Facts): Summary {
  const progress: string[] = [];
  const plans: string[] = [];
  const problems: string[] = [];

  const cambio =
    f.variacion_pct === null ? "sin semana anterior con la que comparar"
    : f.variacion_pct >= 0 ? `${n(f.variacion_pct)} % más que la semana previa`
    : `${n(Math.abs(f.variacion_pct))} % menos que la semana previa`;
  progress.push(`Del ${d(f.periodo.desde)} al ${d(f.periodo.hasta)} los clips sumaron ${n(f.vistas)} vistas en sus primeros 7 días, ${cambio}.`);

  const subidas = f.plataformas.filter((p) => p.variacion_pct !== null && p.variacion_pct >= 10).sort((a, b) => (b.variacion_pct ?? 0) - (a.variacion_pct ?? 0));
  if (subidas.length) progress.push(`${PLATAFORMA_NOMBRE[subidas[0].plataforma]} fue la que más creció: ${n(subidas[0].variacion_pct ?? 0)} % por encima de la semana anterior.`);
  if (f.retencion_previa_pct !== null) progress.push(`La retención media fue del ${n(f.retencion_pct)} %, frente al ${n(f.retencion_previa_pct)} % de la semana previa.`);
  else progress.push(`La retención media fue del ${n(f.retencion_pct)} %.`);

  if (f.mejores_franjas[0]) {
    const b = f.mejores_franjas[0];
    plans.push(`Publicar en la franja de ${b.dia}, ${b.franja}: allí los clips sacan ${n(b.indice_vistas)}× la mediana de vistas (${b.clips} clips de muestra).`);
  }
  if (f.top_clips.length) plans.push(`Repetir el formato de ${f.top_clips.map((c) => `[${c.id}]`).join(", ")}, los de mejor mezcla de vistas y retención.`);
  if (!plans.length) plans.push("Subir más clips para poder recomendar franjas y formatos con datos suficientes.");

  for (const a of f.alertas) {
    if (a.tipo === "caida_vistas" && a.plataforma) problems.push(`${PLATAFORMA_NOMBRE[a.plataforma]} perdió ${n(Math.abs(a.valor_pct))} % de vistas respecto a la semana previa.`);
    if (a.tipo === "caida_retencion") problems.push(`La retención bajó ${n(Math.abs(a.valor_pct))} puntos frente a la semana previa.`);
  }
  if (!problems.length) problems.push("Ninguna plataforma cae más de un 10 % esta semana.");

  return { progress: progress.slice(0, 4), plans: plans.slice(0, 4), problems: problems.slice(0, 4) };
}
