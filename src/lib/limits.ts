/** Topes duros: se comprueban ANTES de parsear para que un archivo enorme nunca consuma memoria. */
export const LIMITS = {
  maxBytes: 2_000_000, // ~2 MB
  maxRows: 5_000,
  maxFieldLen: 400,
  maxCols: 12,
} as const;

export const CSV_HEADERS = [
  "id", "titulo", "plataforma", "publicado", "duracion_s",
  "vistas_7d", "likes", "comentarios", "compartidos", "seg_vistos",
] as const;
