import { Dashboard } from "@/components/dashboard";
import { Faq, faqJsonLd, type Pregunta } from "@/components/faq";
import faqs from "../../seo/faq.json";

const PREGUNTAS: Pregunta[] = (faqs as Record<string, Pregunta[]>)["/"] ?? [];

export default function Page() {
  return (
    <>
      {/* JSON-LD: datos, no JavaScript ejecutable; la CSP no lo bloquea */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqJsonLd(PREGUNTAS, "https://p04-pulso-de-clips.vercel.app/") }} />
      <Dashboard faq={<Faq preguntas={PREGUNTAS} />} />
    </>
  );
}
