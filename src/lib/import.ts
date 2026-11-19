import { z } from "zod";
import { PLATAFORMAS, type Clip } from "./types";

import { CSV_HEADERS, LIMITS } from "./limits";
export { CSV_HEADERS, LIMITS };

const MAX_COUNT = 5_000_000_000;
const intCount = z.number().int().min(0).max(MAX_COUNT);

/** Esquema estricto: sin claves extra, tipos y rangos acotados. */
export const ClipSchema = z
  .object({
    id: z.string().regex(/^[A-Za-z0-9_-]{1,40}$/, "solo letras, números, guion y guion bajo (máx. 40)"),
    titulo: z.string().min(1).max(140),
    plataforma: z.enum(PLATAFORMAS),
    publicado: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "formato AAAA-MM-DDTHH:mm"),
    duracion_s: z.number().int().min(1).max(900),
    vistas_7d: intCount,
    likes: intCount,
    comentarios: intCount,
    compartidos: intCount,
    seg_vistos: z.number().min(0).max(900),
  })
  .strict()
  .refine((c) => c.seg_vistos <= c.duracion_s, { path: ["seg_vistos"], message: "no puede superar duracion_s" })
  .refine((c) => validDate(c.publicado), { path: ["publicado"], message: "fecha u hora inexistente" });

function validDate(s: string): boolean {
  const y = +s.slice(0, 4), mo = +s.slice(5, 7), d = +s.slice(8, 10), h = +s.slice(11, 13), mi = +s.slice(14, 16);
  if (mo < 1 || mo > 12 || h > 23 || mi > 59 || y < 2000 || y > 2100) return false;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

export class ImportError extends Error {}

/** Parser RFC 4180 propio (sin eval, sin regex retrocedente). Lanza ImportError si excede topes. */
export function parseCsv(text: string): { rows: string[][] } {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let i = 0;
  const n = text.length;
  const pushField = () => {
    if (field.length > LIMITS.maxFieldLen) throw new ImportError(`Un campo supera ${LIMITS.maxFieldLen} caracteres (fila ${rows.length + 1}).`);
    row.push(field);
    if (row.length > LIMITS.maxCols) throw new ImportError(`Hay más de ${LIMITS.maxCols} columnas.`);
    field = "";
  };
  const pushRow = () => {
    pushField();
    rows.push(row);
    if (rows.length > LIMITS.maxRows + 1) throw new ImportError(`El archivo supera el máximo de ${LIMITS.maxRows.toLocaleString("es", { useGrouping: "always" })} filas.`);
    row = [];
  };
  while (i < n) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 2; continue; }
        inQuotes = false; i++; continue;
      }
      field += ch; i++;
      if (field.length > LIMITS.maxFieldLen + 1) throw new ImportError(`Un campo supera ${LIMITS.maxFieldLen} caracteres (fila ${rows.length + 1}).`);
      continue;
    }
    if (ch === '"' && field === "") { inQuotes = true; i++; continue; }
    if (ch === ",") { pushField(); i++; continue; }
    if (ch === "\r") { i++; continue; }
    if (ch === "\n") { pushRow(); i++; continue; }
    field += ch; i++;
  }
  if (inQuotes) throw new ImportError("Hay comillas sin cerrar: revisa el archivo.");
  if (field !== "" || row.length > 0) pushRow();
  return { rows };
}

export type ImportResult = { ok: true; clips: Clip[] } | { ok: false; error: string };

const NUMERIC = new Set(["duracion_s", "vistas_7d", "likes", "comentarios", "compartidos", "seg_vistos"]);
const stripControl = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F‪-‮⁦-⁩]/g, "");

function toNumber(raw: string): number {
  const t = raw.trim();
  if (!/^-?\d+(\.\d+)?$/.test(t)) return NaN;
  return Number(t);
}

export function importClips(text: string, kind: "csv" | "json"): ImportResult {
  try {
    if (text.length > LIMITS.maxBytes) {
      return { ok: false, error: `El archivo pesa más de ${(LIMITS.maxBytes / 1e6).toLocaleString("es")} MB (tamaño máximo permitido). Divídelo o sube solo los últimos meses.` };
    }
    let objects: Record<string, unknown>[];
    if (kind === "json") {
      let data: unknown;
      try { data = JSON.parse(text); } catch { return { ok: false, error: "El JSON no es válido. Revisa comas y comillas." }; }
      const arr = Array.isArray(data) ? data : (data as { clips?: unknown })?.clips;
      if (!Array.isArray(arr)) return { ok: false, error: "El JSON debe ser un arreglo de clips o un objeto con la clave «clips»." };
      if (arr.length > LIMITS.maxRows) return { ok: false, error: `El archivo supera el máximo de ${LIMITS.maxRows.toLocaleString("es", { useGrouping: "always" })} filas.` };
      objects = arr.map((o) => (o && typeof o === "object" && !Array.isArray(o) ? (o as Record<string, unknown>) : {}));
    } else {
      const { rows } = parseCsv(text);
      if (rows.length < 2) return { ok: false, error: "El archivo no tiene filas de datos. Sube un CSV con la cabecera: " + CSV_HEADERS.join(", ") + "." };
      const header = rows[0].map((h) => h.trim());
      const missing = CSV_HEADERS.filter((h) => !header.includes(h));
      const unknown = header.filter((h) => !(CSV_HEADERS as readonly string[]).includes(h));
      if (missing.length) return { ok: false, error: `Faltan columnas: ${missing.join(", ")}. Cabecera esperada: ${CSV_HEADERS.join(", ")}.` };
      if (unknown.length) return { ok: false, error: `Columnas no reconocidas: ${unknown.map(stripControl).join(", ")}. Quítalas para importar.` };
      objects = rows.slice(1).map((cells, ri) => {
        if (cells.length !== header.length) throw new ImportError(`La fila ${ri + 2} tiene ${cells.length} columnas y la cabecera ${header.length}.`);
        const o: Record<string, unknown> = {};
        header.forEach((h, ci) => { o[h] = NUMERIC.has(h) ? toNumber(cells[ci]) : cells[ci]; });
        return o;
      });
    }
    if (objects.length === 0) return { ok: false, error: "El archivo no tiene clips." };
    const seen = new Set<string>();
    const clips: Clip[] = [];
    for (let i = 0; i < objects.length; i++) {
      const o = objects[i];
      if (typeof o.titulo === "string") o.titulo = stripControl(o.titulo).trim();
      const parsed = ClipSchema.safeParse(o);
      if (!parsed.success) {
        const issue = parsed.error.issues[0];
        const col = issue.path.length ? String(issue.path[0]) : (issue.code === "unrecognized_keys" ? "columna extra" : "fila");
        const extra = issue.code === "unrecognized_keys" ? ` (${(issue as { keys?: string[] }).keys?.join(", ")})` : "";
        const msg = issue.code === "invalid_type" || issue.code === "too_small" || issue.code === "too_big" ? "valor fuera de rango o con formato incorrecto" : issue.message;
        return { ok: false, error: `Fila ${i + 2}, columna «${col}»${extra}: ${msg}.` };
      }
      if (seen.has(parsed.data.id)) return { ok: false, error: `Fila ${i + 2}: el id «${parsed.data.id}» está repetido.` };
      seen.add(parsed.data.id);
      clips.push(parsed.data as Clip);
    }
    return { ok: true, clips };
  } catch (e) {
    if (e instanceof ImportError) return { ok: false, error: e.message };
    return { ok: false, error: "No se pudo leer el archivo. Comprueba que sea CSV o JSON con las columnas esperadas." };
  }
}
