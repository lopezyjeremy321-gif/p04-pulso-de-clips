import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import path from "node:path";

function walk(d: string): string[] {
  return readdirSync(d).flatMap((f) => {
    const p = path.join(d, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

describe.skipIf(!existsSync(".next/static"))("el bundle del cliente no contiene claves", () => {
  const files = existsSync(".next/static") ? walk(".next/static").filter((f) => /\.(js|css|html|json|map)$/.test(f)) : [];
  const all = files.map((f) => readFileSync(f, "utf8")).join("\n");
  it("sin patrones de claves (gsk_, sk-, AKIA, JWT largo)", () => {
    expect(all).not.toMatch(/gsk_[A-Za-z0-9]{20,}/);
    expect(all).not.toMatch(/sk-[A-Za-z0-9]{20,}/);
    expect(all).not.toMatch(/AKIA[0-9A-Z]{16}/);
    expect(all).not.toMatch(/eyJ[A-Za-z0-9_-]{30,}\.[A-Za-z0-9_-]{30,}\./);
  });
  it("sin nombres de variables secretas ni proveedores de IA en el cliente", () => {
    expect(all).not.toMatch(/GROQ_API_KEY|api\.groq\.com|OLLAMA_URL/);
  });
  it("sin NEXT_PUBLIC_ con secretos", () => {
    expect(all).not.toMatch(/NEXT_PUBLIC_[A-Z_]*(KEY|SECRET|TOKEN)/);
  });
});
