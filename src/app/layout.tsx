import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { headers } from "next/headers";
import { ThemeProvider } from "next-themes";
import "./globals.css";

const figtree = localFont({
  src: [
    { path: "./Figtree-400.woff2", weight: "400", style: "normal" },
    { path: "./Figtree-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-figtree",
  display: "swap",
});

const URL_PROD = "https://p04-pulso-de-clips.vercel.app";
const TITULO = "Panel de métricas de clips cortos para creadores | Jeiperd";
const DESCRIPCION =
  "Panel de métricas para Shorts, Reels y TikTok: vistas, retención, mejores horas y resumen semanal, con tus datos en el navegador. Prueba la demo.";

export const metadata: Metadata = {
  metadataBase: new URL(URL_PROD),
  title: TITULO,
  description: DESCRIPCION,
  alternates: { canonical: "/" },
  openGraph: {
    title: TITULO,
    description: DESCRIPCION,
    url: "/",
    type: "website",
    locale: "es_ES",
    siteName: "Pulso de clips",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Panel de Pulso de clips con datos de demostración" }],
  },
  twitter: { card: "summary_large_image", title: TITULO, description: DESCRIPCION, images: ["/og.png"] },
};

// Datos estructurados (JSON-LD): no es JavaScript ejecutable, la CSP no lo bloquea.
const JSON_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": `${URL_PROD}/#pagina`,
  url: `${URL_PROD}/`,
  name: TITULO,
  description: DESCRIPCION,
  inLanguage: "es",
  isPartOf: { "@type": "WebSite", name: "Pulso de clips", url: `${URL_PROD}/` },
  primaryImageOfPage: `${URL_PROD}/og.png`,
  publisher: { "@type": "Organization", name: "Jeiperd Solutions", url: "https://jeiperd-servicios.vercel.app/" },
  author: { "@type": "Person", name: "Jeremy López", url: "https://jeiperd-servicios.vercel.app/" },
}).replace(/</g, "\\u003c");

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f9fafb" },
    { media: "(prefers-color-scheme: dark)", color: "#030712" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // nonce de la CSP (src/proxy.ts): lo usa el script de next-themes que evita el parpadeo de tema
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="es" suppressHydrationWarning className={figtree.variable}>
      <head>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON_LD }} />
      </head>
      <body>
        <ThemeProvider nonce={nonce} attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
