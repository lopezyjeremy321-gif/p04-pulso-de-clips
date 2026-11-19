"use client";
import { useId, useState } from "react";
import type { Metrics } from "@/lib/metrics";
import { fmtInt, fmtPct } from "@/lib/format";

const ROW = 48;

/** Barras horizontales: retención media (ponderada por vistas) según la duración del clip. Una sola serie: el título la nombra. */
export function RetentionBars({ m }: { m: Metrics }) {
  const uid = useId();
  const [hover, setHover] = useState<number | null>(null);
  const [tabla, setTabla] = useState(false);
  const rows = m.retencion.porDuracion;
  const max = 100;
  const resumen = `Retención media por duración del clip. ` + rows.map((r) => `${r.etiqueta}: ${fmtPct(r.retencionPct)} en ${fmtInt(r.clips)} clips`).join("; ") + ".";
  return (
    <div>
      <ul className="m-0 list-none p-0" aria-describedby={`${uid}-sr`} aria-label="Retención media según la duración del clip">
        {rows.map((r, i) => (
          <li
            key={r.etiqueta}
            tabIndex={0}
            aria-label={`${r.etiqueta}: retención ${fmtPct(r.retencionPct)}, ${fmtInt(r.clips)} clips`}
            onPointerEnter={() => setHover(i)}
            onPointerLeave={() => setHover(null)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            className="relative grid items-center gap-3 rounded-[6px]"
            style={{ gridTemplateColumns: "6.5rem 1fr 4.5rem", minHeight: ROW }}
          >
            <span className="text-sm">{r.etiqueta}</span>
            <span className="relative block h-5 rounded-[4px] bg-surface-2" aria-hidden>
              <span
                className="absolute inset-y-0 left-0 block rounded-r-[4px] bg-s1 outline outline-2 outline-offset-0 outline-transparent"
                style={{ width: `${(r.retencionPct / max) * 100}%`, filter: hover === i ? "brightness(1.12)" : undefined }}
              />
            </span>
            <span className="tnum text-right text-sm font-bold">{fmtPct(r.retencionPct)}</span>
            {hover === i && (
              <span role="tooltip" className="pointer-events-none absolute -top-9 right-0 z-10 rounded-[6px] border border-border-strong bg-surface px-3 py-1 text-sm shadow-sm">
                <span className="tnum font-bold">{fmtPct(r.retencionPct)}</span> <span className="text-muted">en {fmtInt(r.clips)} clips</span>
              </span>
            )}
          </li>
        ))}
      </ul>
      <p id={`${uid}-sr`} className="sr-only">{resumen}</p>
      <details className="mt-2 text-sm" onToggle={(e) => setTabla(e.currentTarget.open)}>
        <summary className="min-h-11 cursor-pointer py-2 font-bold">Ver los datos como tabla</summary>
        {tabla && <table className="w-full border-collapse text-sm">
          <caption className="sr-only">Retención media por duración</caption>
          <thead><tr className="bg-surface-2"><th scope="col" className="px-3 py-2 text-left">Duración</th><th scope="col" className="px-3 py-2 text-right">Retención</th><th scope="col" className="px-3 py-2 text-right">Clips</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.etiqueta} className="border-t border-border"><th scope="row" className="px-3 py-1.5 text-left font-normal">{r.etiqueta}</th><td className="tnum px-3 py-1.5 text-right">{fmtPct(r.retencionPct)}</td><td className="tnum px-3 py-1.5 text-right">{fmtInt(r.clips)}</td></tr>
            ))}
          </tbody>
        </table>}
      </details>
    </div>
  );
}
