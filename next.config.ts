import type { NextConfig } from "next";

// Cabeceras de seguridad estáticas: vercel.json. CSP con nonce por petición: src/proxy.ts
// (Next.js y next-themes usan scripts en línea; el nonce evita 'unsafe-inline' en script-src).
const nextConfig: NextConfig = {
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
