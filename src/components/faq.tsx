// Preguntas frecuentes visibles (fuente: seo/faq.json). Componente de servidor, sin JS ni estilos en línea:
// <details> nativo con clases de Tailwind, así no choca con la CSP de nonce.
export type Pregunta = { q: string; a: string };

export function Faq({ preguntas }: { preguntas: Pregunta[] }) {
  if (!preguntas.length) return null;
  return (
    <section id="preguntas" aria-labelledby="preguntas-t" className="scroll-mt-24 border-t border-border py-8 [content-visibility:auto] [contain-intrinsic-size:auto_900px] lg:scroll-mt-6">
      <h2 id="preguntas-t" className="m-0 text-xl font-bold leading-snug sm:text-2xl">Preguntas frecuentes</h2>
      <div className="mt-5 grid gap-2">
        {preguntas.map((p) => (
          <details key={p.q} className="group rounded-[6px] border border-border bg-surface px-4 py-3">
            <summary className="cursor-pointer font-bold marker:text-muted">{p.q}</summary>
            <p className="m-0 mt-2 max-w-[70ch] text-muted">{p.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function faqJsonLd(preguntas: Pregunta[], url: string) {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "FAQPage",
        "@id": `${url}#preguntas`,
        mainEntity: preguntas.map((p) => ({ "@type": "Question", name: p.q, acceptedAnswer: { "@type": "Answer", text: p.a } })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [{ "@type": "ListItem", position: 1, name: "Pulso de clips", item: url }],
      },
    ],
  }).replace(/</g, "\\u003c");
}
