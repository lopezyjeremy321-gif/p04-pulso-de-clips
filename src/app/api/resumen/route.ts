import { FactsSchema } from "@/lib/summary/facts-schema";
import { generateSummary } from "@/lib/summary/generate";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
const MAX_BODY = 20_000;

const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "cache-control": "no-store", ...extra } });

export async function POST(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim().slice(0, 64);
  if (!rateLimit(ip)) return json({ error: "Demasiadas peticiones. Espera un minuto y vuelve a generar el resumen." }, 429, { "retry-after": "60" });
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) return json({ error: "Se esperaba JSON." }, 415);
  const len = Number(req.headers.get("content-length") ?? "0");
  if (len > MAX_BODY) return json({ error: "La petición es demasiado grande." }, 413);
  const text = await req.text();
  if (text.length > MAX_BODY) return json({ error: "La petición es demasiado grande." }, 413);
  let body: unknown;
  try { body = JSON.parse(text); } catch { return json({ error: "JSON no válido." }, 400); }
  const parsed = FactsSchema.safeParse(body);
  if (!parsed.success) return json({ error: "Los datos del resumen no tienen el formato esperado." }, 400);
  try {
    const r = await generateSummary(parsed.data);
    return json(r);
  } catch {
    return json({ error: "No se pudo generar el resumen. Inténtalo de nuevo." }, 500);
  }
}
