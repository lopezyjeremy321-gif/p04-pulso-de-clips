"use client";
import { useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import type { Clip } from "@/lib/types";
import { retentionPct } from "@/lib/metrics";
import { fmt1, fmtFull, fmtInt, fmtPct } from "@/lib/format";
import { LegendKey, SERIES } from "@/components/charts/series";
import { cn } from "@/lib/utils";

type Key = "titulo" | "plataforma" | "publicado" | "duracion_s" | "vistas_7d" | "ret" | "inter";
const ROW = 48;
const VIEW_H = 8 * ROW;
const OVERSCAN = 6;

const inter = (c: Clip) => (c.vistas_7d > 0 ? ((c.likes + c.comentarios + c.compartidos) / c.vistas_7d) * 100 : 0);
const val = (c: Clip, k: Key): string | number =>
  k === "ret" ? retentionPct(c) : k === "inter" ? inter(c) : (c[k] as string | number);

const COLS: { k: Key; label: string; num?: boolean; cls?: string }[] = [
  { k: "titulo", label: "Clip" },
  { k: "plataforma", label: "Plataforma", cls: "hidden w-[150px] sm:table-cell" },
  { k: "publicado", label: "Publicado", cls: "hidden w-[120px] md:table-cell" },
  { k: "duracion_s", label: "Duración", num: true, cls: "hidden w-[90px] md:table-cell" },
  { k: "vistas_7d", label: "Vistas a 7 días", num: true, cls: "w-[112px]" },
  { k: "ret", label: "Retención", num: true, cls: "hidden w-[100px] sm:table-cell" },
  { k: "inter", label: "Interacción", num: true, cls: "hidden w-[110px] lg:table-cell" },
];

/** Tabla ordenable con ventana virtual (solo se pintan las filas visibles). Todo el texto del archivo entra como texto de React. */
export function ClipsTable({ clips }: { clips: Clip[] }) {
  const [sort, setSort] = useState<{ k: Key; dir: 1 | -1 }>({ k: "vistas_7d", dir: -1 });
  const [top, setTop] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const rows = useMemo(() => {
    const a = [...clips];
    a.sort((x, y) => {
      const vx = val(x, sort.k), vy = val(y, sort.k);
      const c = typeof vx === "string" ? vx.localeCompare(vy as string, "es") : (vx as number) - (vy as number);
      return c * sort.dir || x.id.localeCompare(y.id);
    });
    return a;
  }, [clips, sort]);

  const virtual = rows.length > 50;
  const first = virtual ? Math.max(0, Math.floor(top / ROW) - OVERSCAN) : 0;
  const last = virtual ? Math.min(rows.length, Math.ceil((top + VIEW_H) / ROW) + OVERSCAN) : rows.length;
  const slice = rows.slice(first, last);

  return (
    <div>
      <div
        ref={box}
        role="region"
        aria-label={`Tabla de clips, ${fmtInt(rows.length)} filas. Desplázate con las flechas.`}
        tabIndex={0}
        onScroll={(e) => setTop(e.currentTarget.scrollTop)}
        className="overflow-auto rounded-[6px] border border-border bg-surface"
        style={{ maxHeight: VIEW_H + 44 }}
      >
        <table className="w-full min-w-0 border-collapse text-sm" aria-rowcount={rows.length + 1}>
          <caption className="sr-only">Clips con sus vistas a 7 días, retención e interacción. Ordenada por {COLS.find((c) => c.k === sort.k)?.label}.</caption>
          <thead className="sticky top-0 z-10 bg-surface-2">
            <tr style={{ height: 44 }}>
              {COLS.map((c) => (
                <th key={c.k} scope="col" aria-sort={sort.k === c.k ? (sort.dir === 1 ? "ascending" : "descending") : "none"} className={cn("p-0", c.num ? "text-right" : "text-left", c.cls)}>
                  <button
                    type="button"
                    onClick={() => setSort((s) => (s.k === c.k ? { k: c.k, dir: (-s.dir) as 1 | -1 } : { k: c.k, dir: c.num ? -1 : 1 }))}
                    className={cn("flex min-h-11 w-full items-center gap-1 px-3 font-bold", c.num ? "justify-end" : "justify-start")}
                  >
                    {c.label}
                    {sort.k === c.k && (sort.dir === 1 ? <ArrowUp className="size-3.5" aria-hidden /> : <ArrowDown className="size-3.5" aria-hidden />)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {first > 0 && <tr aria-hidden style={{ height: first * ROW }}><td colSpan={COLS.length} /></tr>}
            {slice.map((c, i) => (
              <tr key={c.id} aria-rowindex={first + i + 2} className="border-t border-border hover:bg-surface-2" style={{ height: ROW }}>
                <th scope="row" className="w-full max-w-0 truncate px-3 text-left font-normal" title={c.titulo}>
                  <span className="block truncate">{c.titulo}</span>
                  <span className="tnum block truncate text-xs text-muted">{c.id}</span>
                </th>
                <td className="hidden px-3 sm:table-cell">
                  <span className="flex items-center gap-2"><LegendKey p={c.plataforma} /><span className="truncate">{SERIES[c.plataforma].label}</span></span>
                </td>
                <td className="tnum hidden px-3 md:table-cell">{fmtFull(c.publicado)}</td>
                <td className="tnum hidden px-3 text-right md:table-cell">{fmtInt(c.duracion_s)} s</td>
                <td className="tnum px-3 text-right font-bold">{fmtInt(c.vistas_7d)}</td>
                <td className="tnum hidden px-3 text-right sm:table-cell">{fmtPct(retentionPct(c))}</td>
                <td className="tnum hidden px-3 text-right lg:table-cell">{fmt1(inter(c))} %</td>
              </tr>
            ))}
            {last < rows.length && <tr aria-hidden style={{ height: (rows.length - last) * ROW }}><td colSpan={COLS.length} /></tr>}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-sm text-muted">
        {virtual ? `Se pintan solo las filas visibles (${fmtInt(rows.length)} en total). ` : ""}Ordena pulsando la cabecera de cada columna.
      </p>
    </div>
  );
}
