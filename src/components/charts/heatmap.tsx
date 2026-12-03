"use client";
import { useId, useRef, useState } from "react";
import { DIAS, FRANJAS, type Metrics } from "@/lib/metrics";
import { fmt1, fmtInt } from "@/lib/format";
import { cn } from "@/lib/utils";

const RAMP = ["var(--seq-100)", "var(--seq-200)", "var(--seq-300)", "var(--seq-400)", "var(--seq-500)", "var(--seq-600)", "var(--seq-700)"];
const DARK_TEXT_UNTIL = 3; // pasos 0-3 llevan texto oscuro; el resto, blanco (contraste verificado)
const CORTO = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"];

/** Mapa de calor día × franja (3 h). Valor = vistas ÷ mediana de su plataforma. Cada celda lleva su número: no depende del color. */
export function Heatmap({ m }: { m: Metrics }) {
  const uid = useId();
  const { celdas, conteo, mejores } = m.horas;
  const vals = celdas.flat().filter((v): v is number => v !== null);
  const lo = vals.length ? Math.min(...vals) : 0, hi = vals.length ? Math.max(...vals) : 1;
  const step = (v: number) => (hi === lo ? 3 : Math.round(((v - lo) / (hi - lo)) * (RAMP.length - 1)));
  const [pos, setPos] = useState({ d: 0, f: 0 });
  const [tip, setTip] = useState<{ d: number; f: number } | null>(null);
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const focusCell = (d: number, f: number) => {
    const nd = Math.min(6, Math.max(0, d)), nf = Math.min(7, Math.max(0, f));
    setPos({ d: nd, f: nf });
    setTip({ d: nd, f: nf });
    refs.current[`${nd}-${nf}`]?.focus();
  };
  const onKey = (e: React.KeyboardEvent, d: number, f: number) => {
    const k = e.key;
    if (k === "ArrowRight") focusCell(d + 1, f);
    else if (k === "ArrowLeft") focusCell(d - 1, f);
    else if (k === "ArrowDown") focusCell(d, f + 1);
    else if (k === "ArrowUp") focusCell(d, f - 1);
    else if (k === "Home") focusCell(0, f);
    else if (k === "End") focusCell(6, f);
    else return;
    e.preventDefault();
  };
  const label = (d: number, f: number) => {
    const v = celdas[d][f];
    return v === null ? `${DIAS[d]}, ${FRANJAS[f]}: menos de 3 clips, sin dato fiable` : `${DIAS[d]}, ${FRANJAS[f]}: ${fmt1(v)} veces la mediana de vistas, ${fmtInt(conteo[d][f])} clips`;
  };
  const resumen = mejores.length
    ? "Mejores franjas: " + mejores.map((s) => `${DIAS[s.dia]} de ${FRANJAS[s.franja]} con ${fmt1(s.indice)} veces la mediana (${s.n} clips)`).join("; ") + ". Las celdas con menos de 3 clips se muestran vacías."
    : "Aún no hay franjas con al menos 3 clips para recomendar.";

  return (
    <div>
      <div className="relative" onPointerLeave={() => setTip(null)}>
        <div role="grid" aria-label="Rendimiento por día y franja horaria" aria-describedby={`${uid}-sr`} className="grid gap-1" style={{ gridTemplateColumns: "3.75rem repeat(7, minmax(0, 1fr))" }}>
          <div role="row" className="contents">
            <span role="columnheader"><span className="sr-only">Franja horaria</span></span>
            {CORTO.map((c, d) => <span key={c} role="columnheader" aria-label={DIAS[d]} className="pb-1 text-center text-sm text-muted">{c}</span>)}
          </div>
          {FRANJAS.map((fr, f) => (
            <div role="row" key={fr} className="contents">
              <span role="rowheader" className="tnum flex items-center text-sm text-muted">{fr}</span>
              {DIAS.map((_, d) => {
                const v = celdas[d][f];
                const s = v === null ? -1 : step(v);
                return (
                  <button
                    key={d}
                    ref={(el) => { refs.current[`${d}-${f}`] = el; }}
                    role="gridcell"
                    type="button"
                    tabIndex={pos.d === d && pos.f === f ? 0 : -1}
                    aria-label={label(d, f)}
                    onKeyDown={(e) => onKey(e, d, f)}
                    onFocus={() => { setPos({ d, f }); setTip({ d, f }); }}
                    onBlur={() => setTip(null)}
                    onPointerEnter={() => setTip({ d, f })}
                    className={cn("tnum flex min-h-11 items-center justify-center rounded-[4px] text-sm font-bold", v === null && "border border-dashed border-border-strong text-muted")}
                    style={v === null ? undefined : { background: RAMP[s], color: s <= DARK_TEXT_UNTIL ? "var(--heat-ink-dark)" : "var(--heat-ink-light)" }}
                  >
                    {v === null ? "–" : fmt1(v)}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        {tip && (
          <div role="tooltip" className="pointer-events-none absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-full rounded-[6px] border border-border-strong bg-surface px-3 py-2 text-sm shadow-sm">
            <span className="font-bold">{DIAS[tip.d]}, {FRANJAS[tip.f]}</span>
            <span className="text-muted">
              {celdas[tip.d][tip.f] === null ? ` · menos de 3 clips` : ` · ${fmt1(celdas[tip.d][tip.f] as number)}× la mediana · ${fmtInt(conteo[tip.d][tip.f])} clips`}
            </span>
          </div>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
        <span className="flex items-center gap-2" aria-hidden>
          <span className="tnum">{fmt1(lo)}×</span>
          <span className="flex">{RAMP.map((c) => <span key={c} className="h-3 w-5" style={{ background: c }} />)}</span>
          <span className="tnum">{fmt1(hi)}×</span>
        </span>
        <span>Veces la mediana de vistas de la plataforma. «–» = menos de 3 clips.</span>
      </div>
      <p id={`${uid}-sr`} className="sr-only">{resumen}</p>
    </div>
  );
}
