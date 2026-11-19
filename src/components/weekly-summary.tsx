"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Sparkles } from "lucide-react";
import type { Facts } from "@/lib/summary/facts";
import { templateSummary } from "@/lib/summary/template";
import type { Summary } from "@/lib/summary/validate";
import recorded from "@/data/resumen-demo.json";
import { Button } from "@/components/ui/button";

type Fuente = "groq" | "ollama" | "pregrabado" | "plantilla";
type Estado = { summary: Summary; fuente: Fuente; modelo?: string };

const FUENTE_TXT: Record<Fuente, string> = {
  groq: "Redactado por IA",
  ollama: "Redactado por IA local",
  pregrabado: "Resumen de IA pregrabado para la demo",
  plantilla: "Plantilla sin IA",
};

const SECCIONES: { k: keyof Summary; titulo: string }[] = [
  { k: "progress", titulo: "Progreso" },
  { k: "plans", titulo: "Planes" },
  { k: "problems", titulo: "Problemas" },
];

/** Sustituye [id] por el título del clip como TEXTO (nunca HTML). */
function Linea({ texto, titulos }: { texto: string; titulos: Map<string, string> }) {
  const partes = texto.split(/(\[[^\]]+\])/g);
  return (
    <>
      {partes.map((p, i) => {
        const m = /^\[([^\]]+)\]$/.exec(p);
        if (!m) return <span key={i}>{p}</span>;
        const t = titulos.get(m[1]);
        return <strong key={i} className="break-words [overflow-wrap:anywhere]">{t ? `«${t}»` : p}</strong>;
      })}
    </>
  );
}

export function WeeklySummary({ facts, titulos, demo }: { facts: Facts; titulos: Map<string, string>; demo: boolean }) {
  const esRegistrado = useMemo(() => demo && JSON.stringify(recorded.facts) === JSON.stringify(facts), [demo, facts]);
  const base = useMemo<Estado>(
    () => (esRegistrado ? { summary: recorded.summary, fuente: "pregrabado", modelo: recorded.modelo } : { summary: templateSummary(facts), fuente: "plantilla" }),
    [esRegistrado, facts]
  );
  const [gen, setGen] = useState<{ para: string; r: Estado } | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [copiado, setCopiado] = useState(false);
  const clave = JSON.stringify(facts);
  const actual: Estado = gen && gen.para === clave ? gen.r : base;
  const aviso = useRef<HTMLDivElement>(null);

  useEffect(() => { setError(""); }, [clave]);

  async function generar() {
    setCargando(true);
    setError("");
    try {
      const res = await fetch("/api/resumen", { method: "POST", headers: { "content-type": "application/json" }, body: clave });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Error");
      setGen({ para: clave, r: { summary: j.summary, fuente: j.fuente, modelo: j.modelo } });
    } catch (e) {
      setError(e instanceof Error && e.message !== "Failed to fetch" ? e.message : "No se pudo contactar con el servidor. Vuelve a pulsar «Redactar con IA» o usa la plantilla.");
    } finally {
      setCargando(false);
    }
  }

  async function copiar() {
    const t = SECCIONES.map((s) => `${s.titulo}\n` + actual.summary[s.k].map((x) => "- " + x.replace(/\[([^\]]+)\]/g, (_, id) => titulos.get(id) ?? id)).join("\n")).join("\n\n");
    try { await navigator.clipboard.writeText(t); setCopiado(true); setTimeout(() => setCopiado(false), 2000); } catch { setError("No se pudo copiar. Selecciona el texto y copia a mano."); }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" onClick={generar} disabled={cargando}>
          <Sparkles aria-hidden />
          {cargando ? "Redactando…" : "Redactar con IA"}
        </Button>
        <Button onClick={copiar}>{copiado ? <Check aria-hidden /> : <Copy aria-hidden />}{copiado ? "Resumen copiado" : "Copiar resumen"}</Button>
        <p className="m-0 text-sm text-muted">
          <span className="font-bold text-fg">{FUENTE_TXT[actual.fuente]}</span>
          {actual.modelo ? ` (${actual.modelo})` : ""}. {actual.fuente === "plantilla" ? "Cada cifra sale directamente de tus datos." : "Cada cifra citada se comprobó contra los datos calculados."}
        </p>
      </div>
      <div ref={aviso} aria-live="polite" className="min-h-6">
        {cargando && <p className="m-0 mt-2 text-sm text-muted">Redactando y comprobando cifras…</p>}
        {error && <p role="alert" className="m-0 mt-2 text-sm font-bold text-neg">{error}</p>}
      </div>
      <div className="mt-4 grid gap-6 md:grid-cols-3" aria-busy={cargando}>
        {SECCIONES.map((s) => (
          <section key={s.k} aria-labelledby={`res-${s.k}`} className={cargando ? "opacity-60" : ""}>
            <h3 id={`res-${s.k}`} className="m-0 mb-2 border-b border-border pb-2 text-base font-bold">{s.titulo}</h3>
            <ul className="m-0 grid list-disc gap-2 pl-5 text-[0.95rem] marker:text-muted">
              {actual.summary[s.k].map((l, i) => <li key={i} className="max-w-[65ch]"><Linea texto={l} titulos={titulos} /></li>)}
            </ul>
          </section>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted">
        La IA solo redacta a partir de cifras ya calculadas en código; si una cifra de su texto no está en esos datos, se descarta y se usa la plantilla. Los títulos de tus clips nunca se envían al modelo.
      </p>
    </div>
  );
}
