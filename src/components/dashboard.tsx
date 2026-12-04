"use client";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Info } from "lucide-react";
import { demoClips } from "@/data/demo";
import { computeMetrics, DIAS, FRANJAS } from "@/lib/metrics";
import { buildFacts } from "@/lib/summary/facts";
import { PLATAFORMAS, PLATAFORMA_NOMBRE, type Clip, type Plataforma } from "@/lib/types";
import { fmt1, fmtDayLong, fmtDelta, fmtInt, fmtPct } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { TrendChart } from "@/components/charts/trend-chart";
import { RetentionBars } from "@/components/charts/retention-bars";
import { Heatmap } from "@/components/charts/heatmap";
import { TopClips } from "@/components/top-clips";
import { ClipsTable } from "@/components/clips-table";
import { WeeklySummary } from "@/components/weekly-summary";
import { DataPanel } from "@/components/data-panel";

const NAV = [
  { id: "panorama", label: "Panorama" },
  { id: "repetir", label: "Clips a repetir" },
  { id: "horas", label: "Mejores horas" },
  { id: "resumen", label: "Resumen semanal" },
  { id: "datos", label: "Tus datos" },
];

type Filtro = "todas" | Plataforma;

function Seccion({ id, titulo, children, descr }: { id: string; titulo: React.ReactNode; descr?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-t`} className={cn("scroll-mt-24 border-t border-border py-8 lg:scroll-mt-6", id !== "panorama" && "[content-visibility:auto] [contain-intrinsic-size:auto_640px]")}>
      <h2 id={`${id}-t`} className="m-0 max-w-[60ch] text-xl font-bold leading-snug sm:text-2xl">{titulo}</h2>
      {descr && <p className="m-0 mt-2 max-w-[65ch] text-muted">{descr}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function Dashboard({ faq }: { faq?: React.ReactNode }) {
  const [clips, setClips] = useState<Clip[]>(demoClips);
  const [demo, setDemo] = useState(true);
  const [origen, setOrigen] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [visible, setVisible] = useState<Record<Plataforma, boolean>>({ shorts: true, reels: true, tiktok: true });

  const filtrados = useMemo(() => (filtro === "todas" ? clips : clips.filter((c) => c.plataforma === filtro)), [clips, filtro]);
  const m = useMemo(() => computeMetrics(filtrados), [filtrados]);
  const facts = useMemo(() => buildFacts(m, demo), [m, demo]);
  const titulos = useMemo(() => new Map(clips.map((c) => [c.id, c.titulo])), [clips]);

  const s = m.semana;
  const mejor = m.horas.mejores[0];
  const durs = m.retencion.porDuracion;
  const dRet = s.retencionPreviaPct === null ? null : Math.round((s.retencionPct - s.retencionPreviaPct) * 10) / 10;

  return (
    <div className="lg:grid lg:grid-cols-[15rem_1fr]">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-[6px] focus:bg-action focus:px-4 focus:py-3 focus:text-action-fg">Saltar al contenido</a>

      <header className="sticky top-0 z-30 border-b border-border bg-bg lg:fixed lg:inset-y-0 lg:left-0 lg:w-60 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-3 px-4 py-2 lg:flex-col lg:items-start lg:gap-6 lg:px-5 lg:py-6">
          <p className="m-0 text-lg font-bold leading-tight">Pulso de clips</p>
          <ThemeToggle />
        </div>
        <nav aria-label="Secciones" className="px-2 pb-2 lg:px-3">
          <ul className="m-0 flex list-none gap-1 overflow-x-auto p-0 lg:flex-col lg:overflow-visible">
            {NAV.map((n) => (
              <li key={n.id} className="shrink-0">
                <a href={`#${n.id}`} className="flex min-h-11 items-center rounded-[6px] px-3 text-sm font-bold text-muted hover:bg-surface-2 hover:text-fg">{n.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <p className="m-0 hidden px-5 pt-6 text-xs leading-relaxed text-muted lg:block">Proyecto de portafolio. No está conectado a ninguna cuenta de redes.</p>
      </header>

      <main id="contenido" className="mx-auto w-full min-w-0 max-w-[68rem] px-4 pb-16 pt-6 sm:px-6 lg:col-start-2 lg:px-10 lg:pt-10">
        <h1 className="m-0 text-3xl font-bold leading-tight sm:text-4xl">Panel de métricas de clips cortos: cuánto rinde cada clip</h1>

        <div className="mt-4 flex items-start gap-3 rounded-[6px] border border-border-strong bg-surface p-3 text-sm" role="note">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          {demo ? (
            <p className="m-0"><strong>Datos sintéticos de demostración.</strong> {fmtInt(demoClips.length)} clips inventados por un script con semilla fija; no pertenecen a ninguna cuenta real. Puedes subir los tuyos en «Tus datos».</p>
          ) : (
            <p className="m-0"><strong>Estás viendo tus datos importados</strong> ({fmtInt(clips.length)} clips de «{origen}»). Se quedan en este navegador.</p>
          )}
        </div>

        <div role="radiogroup" aria-label="Plataforma" className="mt-6 flex flex-wrap gap-2 lg:sticky lg:top-0 lg:z-20 lg:-mx-2 lg:bg-bg lg:px-2 lg:py-2">
          {(["todas", ...PLATAFORMAS] as Filtro[]).map((f) => (
            <button
              key={f}
              type="button"
              role="radio"
              aria-checked={filtro === f}
              onClick={() => setFiltro(f)}
              className={cn("min-h-11 rounded-[6px] border px-4 text-sm font-bold", filtro === f ? "border-action bg-action text-action-fg" : "border-border-strong bg-surface hover:bg-surface-2")}
            >
              {f === "todas" ? "Todas las plataformas" : PLATAFORMA_NOMBRE[f]}
            </button>
          ))}
        </div>

        {m.vacio ? (
          <section className="mt-6 border-t border-border py-10">
            <h2 className="m-0 text-xl font-bold">Aún no hay clips que mostrar</h2>
            <p className="mt-2 max-w-[65ch] text-muted">Sube un CSV o JSON con tus clips en «Tus datos» o elige otra plataforma. Cada fila necesita id, título, plataforma, fecha de publicación, duración, vistas a 7 días, interacciones y segundos vistos de media.</p>
          </section>
        ) : (
          <>
            <Seccion
              id="panorama"
              titulo={
                <>
                  Esta semana los clips suman {fmtInt(s.vistas)} vistas a 7 días,{" "}
                  <span className={cn("whitespace-nowrap", s.variacionPct === null ? "text-muted" : s.variacionPct >= 0 ? "text-pos" : "text-neg")}>
                    {s.variacionPct !== null && (s.variacionPct >= 0 ? <ArrowUp className="mr-1 inline size-5 align-[-3px]" aria-hidden /> : <ArrowDown className="mr-1 inline size-5 align-[-3px]" aria-hidden />)}
                    {fmtDelta(s.variacionPct)}
                  </span>{" "}
                  frente a la anterior
                </>
              }
              descr={<>Del {fmtDayLong(s.desde)} al {fmtDayLong(s.hasta)}. La semana anterior sumó {fmtInt(s.vistasPrevia)}.</>}
            >
              <TrendChart m={m} visible={visible} onToggle={(p) => setVisible((v) => ({ ...v, [p]: !v[p] }))} />
              <dl className="m-0 mt-6 grid gap-y-4 border-t border-border pt-4 sm:grid-cols-3">
                <div className="sm:pr-6">
                  <dt className="text-sm text-muted">Retención media de la semana</dt>
                  <dd className="tnum m-0 text-lg font-bold">{fmtPct(s.retencionPct)}{" "}
                    {dRet !== null && <span className={cn("text-sm", dRet >= 0 ? "text-pos" : "text-neg")}>{dRet >= 0 ? "▲" : "▼"} {fmt1(Math.abs(dRet))} puntos</span>}
                  </dd>
                </div>
                <div className="sm:border-l sm:border-border sm:px-6">
                  <dt className="text-sm text-muted">Clips publicados esta semana</dt>
                  <dd className="tnum m-0 text-lg font-bold">{fmtInt(s.clips)}</dd>
                </div>
                <div className="sm:border-l sm:border-border sm:pl-6">
                  <dt className="text-sm text-muted">Franja que mejor rinde</dt>
                  <dd className="m-0 text-lg font-bold first-letter:uppercase">{mejor ? <>{DIAS[mejor.dia]}, <span className="tnum">{FRANJAS[mejor.franja]}</span></> : "Faltan datos"}</dd>
                </div>
              </dl>
            </Seccion>

            <Seccion
              id="repetir"
              titulo="Los 5 clips que conviene repetir"
              descr="Puntuación de 0 a 100 que combina vistas frente a la mediana de su plataforma (45 %), retención (35 %) e interacción (20 %). La razón sale de las cifras de cada clip."
            >
              <TopClips top={m.top5} />
            </Seccion>

            <div className="xl:grid xl:grid-cols-2 xl:gap-x-10">
              <Seccion
                id="horas"
                titulo={mejor ? <>Publicar el {DIAS[mejor.dia]} de {FRANJAS[mejor.franja]} rinde {fmt1(mejor.indice)} veces la mediana</> : "Aún no hay franja con datos suficientes"}
                descr="Vistas de cada clip divididas por la mediana de su plataforma, promediadas por día y franja de 3 horas. Solo cuentan franjas con 3 clips o más."
              >
                <Heatmap m={m} />
              </Seccion>
              <section id="retencion" aria-labelledby="retencion-t" className="scroll-mt-24 border-t border-border py-8 lg:scroll-mt-6">
                <h2 id="retencion-t" className="m-0 max-w-[60ch] text-xl font-bold leading-snug sm:text-2xl">
                  {durs.length >= 2
                    ? <>Los clips de {durs[0].etiqueta} retienen un {fmtPct(durs[0].retencionPct)}; los de {durs[durs.length - 1].etiqueta}, un {fmtPct(durs[durs.length - 1].retencionPct)}</>
                    : "Retención según la duración"}
                </h2>
                <p className="m-0 mt-2 max-w-[65ch] text-muted">Retención media: segundos vistos entre duración, ponderada por vistas.</p>
                <div className="mt-5"><RetentionBars m={m} /></div>
              </section>
            </div>

            <Seccion id="resumen" titulo="Resumen semanal" descr="Progreso, planes y problemas de la semana, en menos de un minuto de lectura.">
              <WeeklySummary facts={facts} titulos={titulos} demo={demo && filtro === "todas"} />
            </Seccion>

            <Seccion id="clips" titulo={`Todos los clips (${fmtInt(filtrados.length)})`}>
              <ClipsTable clips={filtrados} />
            </Seccion>
          </>
        )}

        <Seccion id="datos" titulo="Tus datos" descr="Importa y exporta clips en CSV o JSON con esquema estricto.">
          <DataPanel
            clips={clips}
            demo={demo}
            onLoad={(c, nombre) => { setClips(c); setDemo(false); setOrigen(nombre); setFiltro("todas"); }}
            onReset={() => { setClips(demoClips); setDemo(true); setOrigen(""); setFiltro("todas"); }}
          />
        </Seccion>

        {faq}

        <footer className="border-t border-border pt-6 text-sm text-muted">
          <p className="m-0 max-w-[65ch]">Pulso de clips es un proyecto de portafolio. Todos los clips, títulos y cifras de la demostración son inventados. Tipografía Figtree (SIL OFL).</p>
          <p className="mt-3 mb-0"><a className="underline underline-offset-2" href="https://jeiperd-servicios.vercel.app/es/">Más servicios de Jeiperd Solutions</a></p>
        </footer>
      </main>
    </div>
  );
}
