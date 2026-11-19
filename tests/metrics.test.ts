import { describe, it, expect } from "vitest";
import { computeMetrics, parseLocal, retentionPct } from "@/lib/metrics";
import type { Clip } from "@/lib/types";

const mk = (id: string, publicado: string, over: Partial<Clip> = {}): Clip => ({
  id, titulo: id, plataforma: "tiktok", publicado, duracion_s: 20, vistas_7d: 1000, likes: 50, comentarios: 5, compartidos: 5, seg_vistos: 10, ...over,
});

describe("parseLocal", () => {
  it("extrae fecha, hora y día de la semana sin zona horaria", () => {
    expect(parseLocal("2026-10-05T22:45")).toMatchObject({ date: "2026-10-05", hour: 22, weekday: 0 });
    expect(parseLocal("2026-10-11T00:00")).toMatchObject({ weekday: 6 });
  });
});

describe("retención", () => {
  it("seg_vistos / duración en porcentaje", () => {
    expect(retentionPct(mk("a", "2026-10-01T10:00"))).toBe(50);
  });
});

describe("tendencia semanal", () => {
  const clips = [
    mk("p1", "2026-10-01T10:00", { vistas_7d: 1000 }),
    mk("p2", "2026-10-03T10:00", { vistas_7d: 1000 }),
    mk("n1", "2026-10-09T10:00", { vistas_7d: 3000 }),
    mk("n2", "2026-10-10T10:00", { vistas_7d: 1000 }),
  ];
  const m = computeMetrics(clips);
  it("la última fecha cierra la semana actual (7 días) y la anterior son los 7 previos", () => {
    expect(m.semana.hasta).toBe("2026-10-10");
    expect(m.semana.desde).toBe("2026-10-04");
    expect(m.semana.vistas).toBe(4000);
    expect(m.semana.vistasPrevia).toBe(2000);
    expect(m.semana.variacionPct).toBe(100);
  });
  it("variación es null si la semana previa es 0", () => {
    const only = computeMetrics([mk("z", "2026-10-10T10:00")]);
    expect(only.semana.variacionPct).toBeNull();
  });
  it("serie de 28 días con ventana móvil de 7 días; el último punto es la semana actual y el 21 la previa", () => {
    expect(m.serie.dias).toHaveLength(28);
    expect(m.serie.dias[27]).toBe("2026-10-10");
    expect(m.serie.porPlataforma.tiktok[27]).toBe(4000);
    expect(m.serie.porPlataforma.tiktok[21]).toBe(2000);
    expect(m.serie.porPlataforma.reels.every((v) => v === 0)).toBe(true);
  });
  it("0 clips no revienta", () => {
    const e = computeMetrics([]);
    expect(e.vacio).toBe(true);
    expect(e.top5).toEqual([]);
  });
});

describe("mejores horas", () => {
  it("agrupa en franjas de 3 h por día y exige mínimo de 3 clips", () => {
    const base = [
      mk("a", "2026-10-05T21:10", { vistas_7d: 5000 }),
      mk("b", "2026-10-12T22:10", { vistas_7d: 5000 }),
      mk("c", "2026-10-19T23:10", { vistas_7d: 5000 }),
      mk("d", "2026-10-06T09:00", { vistas_7d: 100 }),
      mk("e", "2026-10-13T09:00", { vistas_7d: 100 }),
      mk("f", "2026-10-20T09:00", { vistas_7d: 100 }),
      mk("g", "2026-10-09T03:00", { vistas_7d: 9000 }),
    ];
    const m = computeMetrics(base);
    expect(m.horas.mejores[0]).toMatchObject({ dia: 0, franja: 7, n: 3 });
    expect(m.horas.celdas[4][1]).toBeNull();
    expect(m.horas.mejores.every((s) => s.n >= 3)).toBe(true);
  });
});

describe("top 5 a repetir", () => {
  const many: Clip[] = Array.from({ length: 12 }, (_, i) =>
    mk("c" + i, `2026-10-${String(1 + i).padStart(2, "0")}T12:00`, { vistas_7d: 1000 + i * 500, seg_vistos: 6 + i, likes: 20 + i * 10 })
  );
  const m = computeMetrics(many);
  it("devuelve 5 ordenados por puntuación descendente, con razón basada en números reales", () => {
    expect(m.top5).toHaveLength(5);
    const s = m.top5.map((t) => t.puntuacion);
    expect([...s].sort((a, b) => b - a)).toEqual(s);
    expect(m.top5[0].id).toBe("c11");
    expect(m.top5[0].razon).toMatch(/mediana/);
    expect(m.top5[0].razon).toMatch(/\d/);
  });
  it("es determinista y excluye clips con menos de 100 vistas", () => {
    const low = computeMetrics([...many, mk("low", "2026-10-20T12:00", { vistas_7d: 50, seg_vistos: 20, likes: 50 })]);
    expect(low.top5.find((t) => t.id === "low")).toBeUndefined();
    expect(computeMetrics(many)).toEqual(m);
  });
  it("con menos de 5 elegibles devuelve los que haya", () => {
    expect(computeMetrics(many.slice(0, 3)).top5.length).toBe(3);
  });
});

describe("casos extremos (break-ui)", () => {
  it("0 vistas y miles de millones no producen NaN ni Infinity", () => {
    const m = computeMetrics([
      mk("z", "2026-10-01T10:00", { vistas_7d: 0, likes: 0, comentarios: 0, compartidos: 0, seg_vistos: 0 }),
      mk("g", "2026-10-02T10:00", { vistas_7d: 2_000_000_000, likes: 1, comentarios: 1, compartidos: 1 }),
    ]);
    expect(JSON.stringify(m)).not.toMatch(/NaN|Infinity/);
  });
});
