"use client";
import { useId, useMemo, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import type { Metrics } from "@/lib/metrics";
import { PLATAFORMAS, type Plataforma } from "@/lib/types";
import { fmtCompact, fmtDay, fmtDayLong, fmtDelta, fmtInt, fmtPct } from "@/lib/format";
import { cn } from "@/lib/utils";
import { LegendKey, SERIES, Shape } from "./series";
import { niceMax, useWidth } from "./use-width";

const H = 300;
const M = { t: 28, r: 12, b: 30, l: 46 };

export function TrendChart({ m, visible, onToggle }: { m: Metrics; visible: Record<Plataforma, boolean>; onToggle: (p: Plataforma) => void }) {
  const [ref, w] = useWidth();
  const [idx, setIdx] = useState<number | null>(null);
  const [tabla, setTabla] = useState(false);
  const uid = useId();
  const dias = m.serie.dias;
  const n = dias.length;
  const activos = PLATAFORMAS.filter((p) => visible[p] && m.semana.porPlataforma.some((x) => x.plataforma === p));
  const wide = w >= 600;
  const right = wide ? 112 : M.r;
  const iw = Math.max(40, w - M.l - right), ih = H - M.t - M.b;
  const maxV = Math.max(1, ...activos.flatMap((p) => m.serie.porPlataforma[p]));
  const { max, ticks } = useMemo(() => niceMax(maxV), [maxV]);
  const x = (i: number) => M.l + (n <= 1 ? 0 : (i / (n - 1)) * iw);
  const y = (v: number) => M.t + ih - (v / max) * ih;
  const pathOf = (p: Plataforma) => m.serie.porPlataforma[p].map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("");

  const setFromPointer = (clientX: number, el: Element) => {
    const r = el.getBoundingClientRect();
    const i = Math.round(((clientX - r.left - M.l) / iw) * (n - 1));
    setIdx(Math.min(n - 1, Math.max(0, i)));
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") { setIdx((i) => Math.max(0, (i ?? n) - 1)); e.preventDefault(); }
    else if (e.key === "ArrowRight") { setIdx((i) => Math.min(n - 1, (i ?? -1) + 1)); e.preventDefault(); }
    else if (e.key === "Home") { setIdx(0); e.preventDefault(); }
    else if (e.key === "End") { setIdx(n - 1); e.preventDefault(); }
    else if (e.key === "Escape") setIdx(null);
  };

  const sem = m.semana;
  const resumen = `Vistas de los clips publicados en cada ventana de 7 días, del ${fmtDayLong(dias[0])} al ${fmtDayLong(dias[n - 1])}. ` +
    m.semana.porPlataforma.map((p) => `${SERIES[p.plataforma].label}: ${fmtInt(p.vistas)} esta semana (${fmtDelta(p.variacionPct)} frente a la anterior).`).join(" ") +
    ` Total: ${fmtInt(sem.vistas)}, ${fmtDelta(sem.variacionPct)}. Usa las flechas izquierda y derecha para recorrer los días.`;
  const tipX = idx === null ? 0 : x(idx);
  const tipLeft = tipX > w * 0.55;

  return (
    <div>
      <ul className="m-0 flex list-none flex-wrap gap-x-2 gap-y-2 p-0" aria-label="Plataformas (activa o desactiva cada serie)">
        {m.semana.porPlataforma.map((p) => {
          const s = SERIES[p.plataforma];
          const on = visible[p.plataforma];
          const up = (p.variacionPct ?? 0) >= 0;
          return (
            <li key={p.plataforma}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onToggle(p.plataforma)}
                className={cn("flex min-h-11 items-center gap-3 rounded-[6px] border px-3 text-left", on ? "border-border-strong bg-surface" : "border-border bg-transparent text-muted line-through decoration-1")}
              >
                <LegendKey p={p.plataforma} />
                <span className="text-sm font-bold">{s.label}</span>
                <span className="tnum text-sm text-muted">{fmtInt(p.vistas)}</span>
                <span className={cn("tnum inline-flex items-center gap-0.5 text-sm font-bold", p.variacionPct === null ? "text-muted" : up ? "text-pos" : "text-neg")}>
                  {p.variacionPct !== null && (up ? <ArrowUp className="size-3.5" aria-hidden /> : <ArrowDown className="size-3.5" aria-hidden />)}
                  {fmtDelta(p.variacionPct)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div ref={ref} className="relative mt-3" style={{ height: H }}>
        <div
          role="group"
          tabIndex={0}
          aria-roledescription="gráfico de líneas interactivo"
          aria-label="Vistas por semana móvil y plataforma, últimos 28 días"
          aria-describedby={`${uid}-sr`}
          onKeyDown={onKey}
          onBlur={() => setIdx(null)}
          className="absolute inset-0 rounded-[6px]"
        >
          <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} className="block touch-pan-y" aria-hidden
            onPointerMove={(e) => setFromPointer(e.clientX, e.currentTarget)} onPointerLeave={() => setIdx(null)}>
            <defs>
              <clipPath id={`${uid}-clip`}><rect className="reveal" x={M.l - 6} y={0} width={iw + right + 6} height={H} /></clipPath>
            </defs>
            {/* banda de la semana actual */}
            <rect x={x(21)} y={M.t} width={x(n - 1) - x(21)} height={ih} fill="var(--band)" />
            <text x={x(21) + 6} y={M.t - 10} fontSize="12" fill="var(--fg-muted)">Esta semana</text>
            <line x1={x(21)} x2={x(21)} y1={M.t - 4} y2={M.t + ih} stroke="var(--border-strong)" strokeDasharray="3 3" />
            {ticks.map((t) => (
              <g key={t}>
                <line x1={M.l} x2={M.l + iw} y1={y(t)} y2={y(t)} stroke="var(--grid)" />
                <text x={M.l - 8} y={y(t) + 4} fontSize="12" textAnchor="end" fill="var(--fg-muted)" className="tnum">{fmtCompact(t)}</text>
              </g>
            ))}
            {[0, 7, 14, 21, n - 1].map((i) => (
              <text key={i} x={x(i)} y={H - 8} fontSize="12" textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"} fill="var(--fg-muted)">{fmtDay(dias[i])}</text>
            ))}
            <g clipPath={`url(#${uid}-clip)`}>
              {activos.map((p) => (
                <path key={p} d={pathOf(p)} fill="none" stroke={SERIES[p].color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={SERIES[p].dash === "none" ? undefined : SERIES[p].dash} />
              ))}
            </g>
            {activos.map((p) => {
              const v = m.serie.porPlataforma[p][n - 1];
              return (
                <g key={p} transform={`translate(${x(n - 1)} ${y(v)})`}>
                  <Shape shape={SERIES[p].shape} fill={SERIES[p].color} />
                  {wide && <text x={12} y={4} fontSize="12" fontWeight="700" fill="var(--fg)">{SERIES[p].label.split(" ")[1] ?? SERIES[p].label}</text>}
                </g>
              );
            })}
            {idx !== null && (
              <g>
                <line x1={x(idx)} x2={x(idx)} y1={M.t} y2={M.t + ih} stroke="var(--fg-muted)" strokeWidth={1} />
                {activos.map((p) => (
                  <g key={p} transform={`translate(${x(idx)} ${y(m.serie.porPlataforma[p][idx])})`}><Shape shape={SERIES[p].shape} fill={SERIES[p].color} size={5} /></g>
                ))}
              </g>
            )}
          </svg>
          {idx !== null && (
            <div
              role="tooltip"
              className="pointer-events-none absolute top-8 z-10 min-w-44 rounded-[6px] border border-border-strong bg-surface p-3 text-sm shadow-sm"
              style={tipLeft ? { right: w - tipX + 10 } : { left: tipX + 10 }}
            >
              <div className="mb-1 font-bold">7 días hasta el {fmtDayLong(dias[idx])}</div>
              {activos.map((p) => (
                <div key={p} className="flex items-center justify-between gap-4">
                  <span className="flex items-center gap-2 text-muted"><LegendKey p={p} />{SERIES[p].label}</span>
                  <span className="tnum font-bold">{fmtInt(m.serie.porPlataforma[p][idx])}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <p id={`${uid}-sr`} className="sr-only">{resumen}</p>
      <div className="sr-only" aria-live="polite">
        {idx !== null && `${fmtDayLong(dias[idx])}: ` + activos.map((p) => `${SERIES[p].label} ${fmtInt(m.serie.porPlataforma[p][idx])}`).join(", ")}
      </div>

      <details className="mt-2 text-sm" onToggle={(e) => setTabla(e.currentTarget.open)}>
        <summary className="min-h-11 cursor-pointer py-2 font-bold">Ver los datos del gráfico como tabla</summary>
        {tabla && (<>
        <div className="max-h-72 overflow-auto rounded-[6px] border border-border">
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">Vistas de los clips publicados en los 7 días hasta cada fecha</caption>
            <thead className="sticky top-0 bg-surface-2">
              <tr>
                <th scope="col" className="px-3 py-2 text-left">Día</th>
                {activos.map((p) => <th key={p} scope="col" className="px-3 py-2 text-right">{SERIES[p].label}</th>)}
              </tr>
            </thead>
            <tbody>
              {dias.map((d, i) => (
                <tr key={d} className="border-t border-border">
                  <th scope="row" className="px-3 py-1.5 text-left font-normal">{fmtDayLong(d)}</th>
                  {activos.map((p) => <td key={p} className="tnum px-3 py-1.5 text-right">{fmtInt(m.serie.porPlataforma[p][i])}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-muted">Semana actual: {fmtInt(sem.vistas)} vistas ({fmtPct(sem.retencionPct)} de retención media).</p>
        </>)}
      </details>
    </div>
  );
}
