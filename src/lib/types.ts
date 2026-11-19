export const PLATAFORMAS = ["shorts", "reels", "tiktok"] as const;
export type Plataforma = (typeof PLATAFORMAS)[number];

export const PLATAFORMA_NOMBRE: Record<Plataforma, string> = {
  shorts: "YouTube Shorts",
  reels: "Instagram Reels",
  tiktok: "TikTok",
};

export type Clip = {
  id: string;
  titulo: string;
  plataforma: Plataforma;
  /** Fecha y hora local de publicación, sin zona: AAAA-MM-DDTHH:mm */
  publicado: string;
  duracion_s: number;
  /** Vistas acumuladas en los 7 primeros días tras publicar */
  vistas_7d: number;
  likes: number;
  comentarios: number;
  compartidos: number;
  /** Segundos vistos de media por reproducción */
  seg_vistos: number;
};
