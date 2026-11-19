import type { Top } from "@/lib/metrics";
import { fmt1 } from "@/lib/format";
import { LegendKey, SERIES } from "@/components/charts/series";

/** Lista ordenada (aquí la numeración sí es información: es el ranking) con la razón calculada en código. */
export function TopClips({ top }: { top: Top[] }) {
  if (top.length === 0) {
    return <p className="text-muted">Hacen falta clips con al menos 100 vistas a 7 días para recomendar cuáles repetir.</p>;
  }
  return (
    <ol className="m-0 list-none border-t border-border p-0">
      {top.map((t, i) => (
        <li key={t.id} className="grid grid-cols-[2rem_1fr_auto] items-start gap-x-3 gap-y-1 border-b border-border py-3 sm:grid-cols-[2.5rem_1fr_6rem]">
          <span className="tnum text-xl font-bold leading-tight text-muted" aria-label={`Puesto ${i + 1}`}>{i + 1}</span>
          <div className="min-w-0">
            <p className="m-0 break-words font-bold [overflow-wrap:anywhere]">{t.titulo}</p>
            <p className="m-0 mt-1 flex items-center gap-2 text-sm text-muted">
              <LegendKey p={t.plataforma} />
              {SERIES[t.plataforma].label}
              <span className="tnum">· {t.id}</span>
            </p>
            <p className="m-0 mt-1 max-w-[65ch] text-sm">{t.razon}</p>
          </div>
          <p className="tnum m-0 text-right text-sm">
            <span className="block text-muted">Puntuación</span>
            <span className="text-base font-bold">{fmt1(t.puntuacion)}</span>
          </p>
        </li>
      ))}
    </ol>
  );
}
