import { DIAS, FRANJAS, type Metrics } from "../metrics";
import type { Plataforma } from "../types";

export type Facts = {
  demo: boolean;
  periodo: { desde: string; hasta: string };
  vistas: number;
  vistas_previas: number;
  variacion_pct: number | null;
  clips_publicados: number;
  retencion_pct: number;
  retencion_previa_pct: number | null;
  plataformas: { plataforma: Plataforma; vistas: number; variacion_pct: number | null; retencion_pct: number; clips: number }[];
  mejores_franjas: { dia: (typeof DIAS)[number]; franja: (typeof FRANJAS)[number]; indice_vistas: number; clips: number }[];
  top_clips: { id: string; plataforma: Plataforma; indice_vistas: number; retencion_pct: number }[];
  alertas: { tipo: "caida_vistas" | "caida_retencion"; plataforma: Plataforma | null; valor_pct: number }[];
};
export function buildFacts(m: Metrics, demo: boolean): Facts {
  const alertas: Facts["alertas"] = [];
  for (const p of m.semana.porPlataforma)
    if (p.variacionPct !== null && p.variacionPct <= -10) alertas.push({ tipo: "caida_vistas", plataforma: p.plataforma, valor_pct: p.variacionPct });
  if (m.semana.retencionPreviaPct !== null) {
    const d = Math.round((m.semana.retencionPct - m.semana.retencionPreviaPct) * 10) / 10;
    if (d <= -3) alertas.push({ tipo: "caida_retencion", plataforma: null, valor_pct: d });
  }
  return {
    demo,
    periodo: { desde: m.semana.desde || "1970-01-01", hasta: m.semana.hasta || "1970-01-01" },
    vistas: m.semana.vistas,
    vistas_previas: m.semana.vistasPrevia,
    variacion_pct: m.semana.variacionPct,
    clips_publicados: m.semana.clips,
    retencion_pct: m.semana.retencionPct,
    retencion_previa_pct: m.semana.retencionPreviaPct,
    plataformas: m.semana.porPlataforma.map((p) => ({ plataforma: p.plataforma, vistas: p.vistas, variacion_pct: p.variacionPct, retencion_pct: p.retencionPct, clips: p.clips })),
    mejores_franjas: m.horas.mejores.map((f) => ({ dia: DIAS[f.dia], franja: FRANJAS[f.franja], indice_vistas: f.indice, clips: f.n })),
    top_clips: m.top5.slice(0, 3).map((t) => ({ id: t.id, plataforma: t.plataforma, indice_vistas: t.indiceVistas, retencion_pct: t.retencionPct })),
    alertas,
  };
}
