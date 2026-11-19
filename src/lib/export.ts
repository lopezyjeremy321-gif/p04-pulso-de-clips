import { CSV_HEADERS } from "./limits";
import type { Clip } from "./types";

/** Neutraliza inyección de fórmulas (CSV injection): cualquier texto que una hoja de cálculo
 *  interpretaría como fórmula recibe un apóstrofo delante (= + - @ tab CR). */
export function neutralizeCell(s: string): string {
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function cell(v: string | number): string {
  const s = typeof v === "number" ? String(v) : neutralizeCell(v);
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export function clipsToCsv(clips: Clip[]): string {
  const lines = [CSV_HEADERS.join(",")];
  for (const c of clips) lines.push(CSV_HEADERS.map((h) => cell(c[h])).join(","));
  return lines.join("\n") + "\n";
}
