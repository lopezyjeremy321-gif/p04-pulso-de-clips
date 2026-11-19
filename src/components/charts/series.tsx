import { PLATAFORMAS, PLATAFORMA_NOMBRE, type Plataforma } from "@/lib/types";

export const SERIES: Record<Plataforma, { label: string; color: string; dash: string; shape: "circle" | "square" | "triangle" }> = {
  shorts: { label: PLATAFORMA_NOMBRE.shorts, color: "var(--series-1)", dash: "none", shape: "circle" },
  reels: { label: PLATAFORMA_NOMBRE.reels, color: "var(--series-2)", dash: "7 4", shape: "square" },
  tiktok: { label: PLATAFORMA_NOMBRE.tiktok, color: "var(--series-3)", dash: "2 4", shape: "triangle" },
};
export const SERIES_ORDER = PLATAFORMAS;

/** Marca de forma (circulo / cuadrado / triangulo) centrada en 0,0 — forma además de color */
export function Shape({ shape, size = 5, fill, stroke = "var(--surface)" }: { shape: "circle" | "square" | "triangle"; size?: number; fill: string; stroke?: string }) {
  const s = size;
  if (shape === "circle") return <circle r={s} fill={fill} stroke={stroke} strokeWidth={2} />;
  if (shape === "square") return <rect x={-s} y={-s} width={s * 2} height={s * 2} rx={1} fill={fill} stroke={stroke} strokeWidth={2} />;
  return <polygon points={`0,${-s - 1} ${s + 1},${s} ${-s - 1},${s}`} fill={fill} stroke={stroke} strokeWidth={2} strokeLinejoin="round" />;
}

/** Clave de leyenda: trazo corto con la forma encima (HTML/SVG inline) */
export function LegendKey({ p }: { p: Plataforma }) {
  const s = SERIES[p];
  return (
    <svg width="28" height="14" viewBox="0 0 28 14" aria-hidden className="shrink-0">
      <line x1="1" y1="7" x2="27" y2="7" stroke={s.color} strokeWidth="2" strokeDasharray={s.dash === "none" ? undefined : s.dash} strokeLinecap="round" />
      <g transform="translate(14 7)"><Shape shape={s.shape} size={4} fill={s.color} /></g>
    </svg>
  );
}
