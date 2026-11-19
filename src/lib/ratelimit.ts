/** Límite en memoria por IP (ventana deslizante). Suficiente para una instancia; documentado como límite. */
const hits = new Map<string, number[]>();

export function rateLimit(key: string, max = 5, windowMs = 60_000, now = Date.now()): boolean {
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= max) { hits.set(key, arr); return false; }
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) for (const k of hits.keys()) { hits.delete(k); if (hits.size < 2500) break; }
  return true;
}
