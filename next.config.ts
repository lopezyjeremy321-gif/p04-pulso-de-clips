import type { NextConfig } from "next";

// Cabeceras de seguridad estáticas: vercel.json. CSP con nonce por petición: src/proxy.ts
// (Next.js y next-themes usan scripts en línea; el nonce evita 'unsafe-inline' en script-src).
const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Markdown para agentes: «/» con Accept: text/markdown sirve public/index.md (antes de buscar páginas)
  async rewrites() {
    return { beforeFiles: [{ source: "/", has: [{ type: "header", key: "accept", value: ".*text/markdown.*" }], destination: "/index.md" }], afterFiles: [], fallback: [] };
  },
  async headers() {
    return [
      // Markdown para agentes (isitagentready): cabecera Link en la portada y tipo del index.md
      { source: "/", headers: [{ key: "Link", value: '</llms.txt>; rel="describedby"; type="text/plain", </sitemap.xml>; rel="sitemap"; type="application/xml", </index.md>; rel="alternate"; type="text/markdown"' }, { key: "Vary", value: "Accept" }] },
      { source: "/index.md", headers: [{ key: "Content-Type", value: "text/markdown; charset=utf-8" }, { key: "X-Robots-Tag", value: "noindex" }] },
    ];
  },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
