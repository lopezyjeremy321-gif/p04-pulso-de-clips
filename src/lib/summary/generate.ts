import "server-only";
import type { Facts } from "./facts";
import { buildMessages, type Msg } from "./prompt";
import { templateSummary } from "./template";
import { SummarySchema, validateSummary, type Summary } from "./validate";
import recorded from "@/data/resumen-demo.json";

export type Fuente = "groq" | "ollama" | "pregrabado" | "plantilla";
export type Resultado = { summary: Summary; fuente: Fuente; modelo?: string; intentos: { proveedor: string; resultado: string }[] };

const MAX_TOKENS = 420;
const TIMEOUT_MS = 20_000;

const normalize = (x: string) =>
  x.replace(/[‐-―−]/g, "-").replace(/[   ]/g, " ").trim();
const SENTENCE_SPLIT = /(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡[])/;

/** Extrae el objeto JSON de la respuesta del modelo, sea cual sea el envoltorio. */
export function parseModelJson(text: string): Summary | null {
  const start = text.indexOf("{"), end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const raw = JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
    const clean = (v: unknown) =>
      Array.isArray(v)
        ? v
            .filter((x): x is string => typeof x === "string")
            .flatMap((x) => normalize(x).split(SENTENCE_SPLIT))
            .map((x) => x.trim())
            .filter(Boolean)
        : v;
    const r = SummarySchema.safeParse({ progress: clean(raw.progress), plans: clean(raw.plans), problems: clean(raw.problems) });
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}

async function callGroq(messages: Msg[]): Promise<{ text: string; modelo: string } | null> {
  const key = process.env.GROQ_API_KEY; // solo servidor; nunca NEXT_PUBLIC_
  if (!key) return null;
  const modelos = (process.env.GROQ_MODEL || "openai/gpt-oss-120b,openai/gpt-oss-20b").split(",");
  let ultimo = 0;
  // 429/404/400 (JSON mal formado por el modelo) o 5xx: se prueba el siguiente; un modelo se repite una vez
  const intentos = modelos.flatMap((m) => [m, m]);
  for (const modelo of intentos) {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({ model: modelo, messages, temperature: 0.3, max_tokens: 1500, reasoning_effort: "low", response_format: { type: "json_object" } }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) {
      ultimo = res.status;
      if (res.status === 429 || res.status === 404 || res.status === 400 || res.status >= 500) continue;
      break;
    }
    const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return { text: j.choices?.[0]?.message?.content ?? "", modelo };
  }
  throw new Error("groq " + ultimo);
}

async function callOllama(messages: Msg[]): Promise<{ text: string; modelo: string } | null> {
  const base = process.env.OLLAMA_URL;
  if (!base) return null;
  const modelo = process.env.OLLAMA_MODEL || "llama3.2:3b";
  const res = await fetch(base.replace(/\/$/, "") + "/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ model: modelo, messages, stream: false, format: "json", options: { temperature: 0.3, num_predict: MAX_TOKENS } }),
    signal: AbortSignal.timeout(TIMEOUT_MS * 2),
  });
  if (!res.ok) throw new Error("ollama " + res.status);
  const j = (await res.json()) as { message?: { content?: string } };
  return { text: j.message?.content ?? "", modelo };
}

export type Llamada = (m: Msg[]) => Promise<{ text: string; modelo: string } | null>;

/** Único punto de llamada al modelo. El texto del modelo solo se acepta si pasa la validación numérica. */
export async function generateSummary(facts: Facts, proveedores?: [string, Llamada][]): Promise<Resultado> {
  const mode = process.env.AI_MODE || "auto"; // auto | off | demo
  const intentos: Resultado["intentos"] = [];
  const plantilla = (): Resultado => ({ summary: templateSummary(facts), fuente: "plantilla", intentos });

  if (mode === "demo") {
    if (JSON.stringify(recorded.facts) === JSON.stringify(facts)) {
      return { summary: recorded.summary, fuente: "pregrabado", modelo: recorded.modelo, intentos };
    }
    return plantilla();
  }
  if (mode === "off") return plantilla();

  const messages = buildMessages(facts);
  for (const [nombre, fn] of proveedores ?? ([["groq", callGroq], ["ollama", callOllama]] as [string, Llamada][])) {
    let msgs = messages;
    for (let intento = 1; intento <= 2; intento++) {
      let motivo = "";
      try {
        const r = await fn(msgs);
        if (!r) { intentos.push({ proveedor: nombre, resultado: "sin configurar" }); break; }
        const s = parseModelJson(r.text);
        if (!s) motivo = "formato inválido";
        else {
          const v = validateSummary(s, facts);
          if (v.ok) {
            intentos.push({ proveedor: nombre, resultado: "ok" });
            return { summary: s, fuente: nombre as Fuente, modelo: r.modelo, intentos };
          }
          motivo = v.errors.slice(0, 3).join(" ");
        }
        intentos.push({ proveedor: nombre, resultado: "descartado: " + motivo });
        // reparación: se le dice al modelo qué falló (texto generado por nosotros, nunca del archivo)
        msgs = [...messages, { role: "user", content: "Tu respuesta anterior se descartó: " + motivo + " Escríbela de nuevo como un objeto JSON con las claves progress, plans y problems (listas de frases cortas), usando solo cifras del JSON y los ids entre corchetes." }];
      } catch (e) {
        const m = e instanceof Error ? e.message.slice(0, 40) : "error";
        intentos.push({ proveedor: nombre, resultado: "no disponible (" + m + ")" });
        break;
      }
    }
  }
  return plantilla();
}
