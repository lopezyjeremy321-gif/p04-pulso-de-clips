// Grabación del resumen pregrabado de la demo. Solo corre con RECORD=1 (npm run grabar:resumen).
// Lee GROQ_API_KEY del entorno del proceso; nunca la escribe en disco.
import { describe, it, vi } from "vitest";
import { writeFileSync } from "node:fs";
import { computeMetrics } from "@/lib/metrics";
import { buildFacts } from "@/lib/summary/facts";
import { demoClips } from "@/data/demo";

vi.mock("server-only", () => ({}));

describe.skipIf(!process.env.RECORD)("grabar resumen pregrabado", () => {
  it("genera con IA real y guarda solo si valida", async () => {
    const { generateSummary } = await import("@/lib/summary/generate");
    const facts = buildFacts(computeMetrics(demoClips), true);
    const r = await generateSummary(facts);
    console.log("fuente:", r.fuente, r.modelo, JSON.stringify(r.intentos));
    if (r.fuente !== "groq" && r.fuente !== "ollama") throw new Error("No se obtuvo resumen de IA válido: " + JSON.stringify(r.intentos));
    writeFileSync("src/data/resumen-demo.json", JSON.stringify({ facts, summary: r.summary, modelo: r.modelo, fuente: r.fuente, grabado: new Date().toISOString().slice(0, 10) }, null, 2) + "\n");
    console.log(JSON.stringify(r.summary, null, 1));
  }, 60_000);
});
