import { describe, it, expect } from "vitest";
import { neutralizeCell, clipsToCsv } from "@/lib/export";
import { parseCsv } from "@/lib/import";
import type { Clip } from "@/lib/types";

describe("neutralizeCell", () => {
  it.each(["=1+1", "+cmd", "-2+3", "@SUM(A1)", "\t=x", "\r=x", '=HYPERLINK("http://e","x")'])("antepone una comilla simple a %j", (s) => {
    expect(neutralizeCell(s).startsWith("'")).toBe(true);
  });
  it("no toca texto normal", () => {
    expect(neutralizeCell("Receta rápida")).toBe("Receta rápida");
  });
});

describe("clipsToCsv", () => {
  const clip: Clip = { id: "x", titulo: '=HYPERLINK("http://e","a")', plataforma: "tiktok", publicado: "2026-10-01T20:30", duracion_s: 30, vistas_7d: 10, likes: 1, comentarios: 0, compartidos: 0, seg_vistos: 15 };
  it("ninguna celda de texto exportada empieza por = + - @", () => {
    const rows = parseCsv(clipsToCsv([clip])).rows;
    for (const r of rows.slice(1)) for (const c of r) expect(/^[=+\-@\t\r]/.test(c)).toBe(false);
  });
  it("hace ida y vuelta con comillas y comas", () => {
    const c2 = { ...clip, titulo: 'dice "hola", y adiós' };
    expect(parseCsv(clipsToCsv([c2])).rows[1][1]).toBe('dice "hola", y adiós');
  });
});
