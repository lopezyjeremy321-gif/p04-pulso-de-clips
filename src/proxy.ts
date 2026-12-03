import { NextResponse, type NextRequest } from "next/server";

// CSP con nonce por petición: Next.js mete scripts en línea (arranque y datos RSC) y next-themes otro;
// con el nonce se permiten solo esos, sin 'unsafe-inline' en script-src. El resto de cabeceras va en vercel.json.
// Los estilos sí llevan 'unsafe-inline': los gráficos usan atributos style de React (no ejecutan código).
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const dev = process.env.NODE_ENV === "development";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self'${dev ? " ws: wss:" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|favicon.ico|og.png|robots.txt|sitemap.xml|llms.txt|google2cf860c57e9ffff8.html|82a7a7e989141bcb33c8e323d47e9f6c.txt|datos-demo.csv).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
