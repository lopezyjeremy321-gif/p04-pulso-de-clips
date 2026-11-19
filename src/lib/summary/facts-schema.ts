import { z } from "zod";
import { DIAS, FRANJAS } from "../metrics";
import { PLATAFORMAS } from "../types";

const id = z.string().regex(/^[A-Za-z0-9_-]{1,40}$/);
const num = z.number().finite().min(-1e12).max(1e12);

/** JSON ya calculado que recibe el modelo. Nunca contiene títulos ni texto libre del archivo. */
export const FactsSchema = z
  .object({
    demo: z.boolean(),
    periodo: z.object({ desde: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), hasta: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).strict(),
    vistas: num,
    vistas_previas: num,
    variacion_pct: num.nullable(),
    clips_publicados: num,
    retencion_pct: num,
    retencion_previa_pct: num.nullable(),
    plataformas: z
      .array(z.object({ plataforma: z.enum(PLATAFORMAS), vistas: num, variacion_pct: num.nullable(), retencion_pct: num, clips: num }).strict())
      .max(3),
    mejores_franjas: z.array(z.object({ dia: z.enum(DIAS), franja: z.enum(FRANJAS), indice_vistas: num, clips: num }).strict()).max(3),
    top_clips: z
      .array(z.object({ id, plataforma: z.enum(PLATAFORMAS), indice_vistas: num, retencion_pct: num }).strict())
      .max(3),
    alertas: z
      .array(z.object({ tipo: z.enum(["caida_vistas", "caida_retencion"]), plataforma: z.enum(PLATAFORMAS).nullable(), valor_pct: num }).strict())
      .max(6),
  })
  .strict();

