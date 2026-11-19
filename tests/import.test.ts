import { describe, it, expect } from "vitest";
import { parseCsv, importClips, LIMITS, CSV_HEADERS } from "@/lib/import";

const head = CSV_HEADERS.join(",");
const row = (o: Partial<Record<string, string | number>> = {}) => {
  const base: Record<string, string | number> = {
    id: "c1", titulo: "Receta rápida", plataforma: "tiktok", publicado: "2026-10-01T20:30",
    duracion_s: 30, vistas_7d: 1000, likes: 100, comentarios: 10, compartidos: 5, seg_vistos: 18,
  };
  const m = { ...base, ...o };
  return CSV_HEADERS.map((h) => {
    const v = String(m[h]);
    return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  }).join(",");
};

describe("parseCsv (RFC 4180, sin eval)", () => {
  it("separa comillas, comas y saltos de línea dentro de campos", () => {
    const r = parseCsv('a,b\n"x, y","l1\nl2"\n"co""mi",z\n');
    expect(r.rows).toEqual([["a", "b"], ["x, y", "l1\nl2"], ['co"mi', "z"]]);
  });
  it("acepta BOM y CRLF", () => {
    expect(parseCsv("﻿a,b\r\n1,2\r\n").rows).toEqual([["a", "b"], ["1", "2"]]);
  });
  it("rechaza demasiadas filas con mensaje claro", () => {
    const big = "a\n" + "1\n".repeat(LIMITS.maxRows + 5);
    expect(() => parseCsv(big)).toThrow(/filas/i);
  });
  it("rechaza comillas sin cerrar", () => {
    expect(() => parseCsv('a,b\n"x,y\n')).toThrow(/comillas/i);
  });
});

describe("importClips", () => {
  it("importa un CSV válido", () => {
    const r = importClips(head + "\n" + row(), "csv");
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.clips).toHaveLength(1);
      expect(r.clips[0].vistas_7d).toBe(1000);
    }
  });
  it("rechaza archivo mayor que el tope de bytes antes de parsear", () => {
    const r = importClips("x".repeat(LIMITS.maxBytes + 1), "csv");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/tamaño|MB/i);
  });
  it("rechaza 1 000 000 de filas", () => {
    const r = importClips(head + "\n" + (row() + "\n").repeat(1_000_000), "csv");
    expect(r.ok).toBe(false);
  });
  it("rechaza columnas que faltan y nombra cuáles", () => {
    const r = importClips("id,titulo\nc1,x", "csv");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/plataforma/);
  });
  it("rechaza columnas desconocidas (esquema estricto)", () => {
    const r = importClips(head + ",extra\n" + row() + ",1", "csv");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/extra/);
  });
  it("rechaza números negativos y plataforma desconocida, con fila y columna", () => {
    const r1 = importClips(head + "\n" + row({ vistas_7d: -5 }), "csv");
    const r2 = importClips(head + "\n" + row({ plataforma: "facebook" }), "csv");
    expect(r1.ok).toBe(false);
    expect(r2.ok).toBe(false);
    if (!r1.ok) expect(r1.error).toMatch(/fila 2/i);
    if (!r2.ok) expect(r2.error).toMatch(/plataforma/);
  });
  it("rechaza ids repetidos", () => {
    const r = importClips(head + "\n" + row() + "\n" + row(), "csv");
    expect(r.ok).toBe(false);
  });
  it("rechaza ids con caracteres fuera de [A-Za-z0-9_-]", () => {
    const r = importClips(head + "\n" + row({ id: "<b>" }), "csv");
    expect(r.ok).toBe(false);
  });
  it("conserva como texto inerte un título con <img onerror> y =HYPERLINK()", () => {
    const t1 = '<img src=x onerror="alert(1)">';
    const t2 = '=HYPERLINK("http://evil","clic")';
    const r = importClips(head + "\n" + row({ id: "a", titulo: t1 }) + "\n" + row({ id: "b", titulo: t2 }), "csv");
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.clips[0].titulo).toBe(t1);
      expect(r.clips[1].titulo).toBe(t2);
    }
  });
  it("seg_vistos no puede superar la duración", () => {
    const r = importClips(head + "\n" + row({ seg_vistos: 99 }), "csv");
    expect(r.ok).toBe(false);
  });
  it("importa JSON (arreglo) y rechaza JSON roto o con claves extra", () => {
    const ok = importClips(JSON.stringify([{ id: "j1", titulo: "t", plataforma: "reels", publicado: "2026-10-01T08:00", duracion_s: 20, vistas_7d: 5, likes: 0, comentarios: 0, compartidos: 0, seg_vistos: 10 }]), "json");
    expect(ok.ok).toBe(true);
    expect(importClips("{no", "json").ok).toBe(false);
    expect(importClips('[{"id":"j1","__proto__":{"x":1},"x":1}]', "json").ok).toBe(false);
  });
  it("archivo vacío o sin filas de datos da error útil", () => {
    expect(importClips("", "csv").ok).toBe(false);
    const r = importClips(head + "\n", "csv");
    expect(r.ok).toBe(false);
  });
});
