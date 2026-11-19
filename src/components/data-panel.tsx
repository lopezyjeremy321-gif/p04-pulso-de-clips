"use client";
import { useId, useRef, useState } from "react";
import { Download, RotateCcw, Upload } from "lucide-react";
import { CSV_HEADERS, LIMITS } from "@/lib/limits";
import { clipsToCsv } from "@/lib/export";
import type { Clip } from "@/lib/types";
import { fmtInt } from "@/lib/format";
import { Button } from "@/components/ui/button";

export function DataPanel({ clips, demo, onLoad, onReset }: { clips: Clip[]; demo: boolean; onLoad: (c: Clip[], nombre: string) => void; onReset: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [estado, setEstado] = useState("");
  const [leyendo, setLeyendo] = useState(false);
  const uid = useId();

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError(""); setEstado("");
    const kind = /\.json$/i.test(file.name) ? "json" : /\.csv$/i.test(file.name) ? "csv" : null;
    if (!kind) { setError("Formato no admitido. Sube un archivo .csv o .json."); return; }
    // el tope de tamaño se comprueba ANTES de leer el archivo
    if (file.size > LIMITS.maxBytes) {
      setError(`El archivo pesa ${(file.size / 1e6).toLocaleString("es", { maximumFractionDigits: 1 })} MB y el máximo es ${(LIMITS.maxBytes / 1e6).toLocaleString("es")} MB (unas ${fmtInt(LIMITS.maxRows)} filas). Sube solo los últimos meses o divídelo.`);
      return;
    }
    setLeyendo(true);
    try {
      const text = await file.text();
      const { importClips } = await import("@/lib/import"); // zod solo se descarga al importar
      const r = importClips(text, kind);
      if (!r.ok) setError(r.error);
      else { onLoad(r.clips, file.name); setEstado(`Importados ${fmtInt(r.clips.length)} clips de «${file.name}».`); }
    } catch {
      setError("No se pudo leer el archivo. Vuelve a seleccionarlo.");
    } finally {
      setLeyendo(false);
      if (input.current) input.current.value = "";
    }
  }

  function descargar() {
    const blob = new Blob([clipsToCsv(clips)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = demo ? "clips-demo.csv" : "clips.csv";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <div>
        <h3 className="m-0 mb-2 text-base font-bold">Subir tus clips</h3>
        <p className="m-0 mb-3 max-w-[65ch] text-sm text-muted">
          Un archivo .csv o .json de hasta {(LIMITS.maxBytes / 1e6).toLocaleString("es")} MB y {fmtInt(LIMITS.maxRows)} filas. Se procesa en tu navegador; al servidor solo viajan las cifras agregadas si pides un resumen con IA.
        </p>
        <div className="flex flex-wrap gap-3">
          <input ref={input} id={uid} name="archivo" aria-label="Archivo de clips (CSV o JSON)" type="file" accept=".csv,.json,text/csv,application/json" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
          <Button variant="primary" onClick={() => input.current?.click()} disabled={leyendo}><Upload aria-hidden />{leyendo ? "Leyendo archivo…" : "Subir archivo"}</Button>
          <Button onClick={descargar}><Download aria-hidden />Descargar CSV</Button>
          {!demo && <Button onClick={onReset}><RotateCcw aria-hidden />Volver a los datos de demostración</Button>}
        </div>
        <div aria-live="polite" className="min-h-6">
          {estado && <p className="m-0 mt-3 text-sm font-bold">{estado}</p>}
          {error && <p role="alert" className="m-0 mt-3 max-w-[65ch] text-sm font-bold text-neg">{error}</p>}
        </div>
      </div>
      <div>
        <h3 className="m-0 mb-2 text-base font-bold">Columnas esperadas</h3>
        <p className="m-0 mb-2 text-sm text-muted">Cabecera exacta; sin columnas de más. Un clip por fila.</p>
        <code className="block break-words rounded-[6px] border border-border bg-surface-2 p-3 text-sm leading-relaxed">{CSV_HEADERS.join(", ")}</code>
        <ul className="m-0 mt-3 grid list-disc gap-1 pl-5 text-sm text-muted">
          <li><code>plataforma</code>: shorts, reels o tiktok.</li>
          <li><code>publicado</code>: AAAA-MM-DDTHH:mm, hora local sin zona.</li>
          <li><code>seg_vistos</code>: segundos vistos de media; no puede superar <code>duracion_s</code>.</li>
        </ul>
        <p className="m-0 mt-3 text-sm"><a className="font-bold underline underline-offset-2" href="/datos-demo.csv" download>Descargar los datos de demostración (CSV)</a></p>
        <p className="m-0 mt-2 text-sm text-muted">Al descargar, los textos que una hoja de cálculo leería como fórmula (empiezan por = + - @) llevan un apóstrofo delante.</p>
      </div>
    </div>
  );
}
