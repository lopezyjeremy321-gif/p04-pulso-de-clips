import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Página no encontrada | Pulso de clips",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <main id="contenido" className="mx-auto w-full max-w-[40rem] px-4 py-16 sm:px-6">
      <h1 className="m-0 text-3xl font-bold leading-tight">Página no encontrada</h1>
      <p className="mt-3 text-muted">La dirección que buscas no existe o cambió de sitio.</p>
      <p className="mt-6">
        <a className="font-bold underline underline-offset-2" href="/">Volver al panel de métricas</a>
      </p>
    </main>
  );
}
