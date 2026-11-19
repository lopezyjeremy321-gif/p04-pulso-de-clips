# Pulso de clips · cuánto rinde cada clip

Panel de métricas para clips cortos (Shorts, Reels, TikTok): tendencia semanal, retención por duración, mejores horas para publicar, los 5 clips que conviene repetir (con su razón) y un resumen semanal Progreso/Planes/Problemas que redacta una IA **solo a partir de cifras ya calculadas en código**.

> **Los datos de la demostración son 100 % sintéticos**: 250 clips inventados por `scripts/generar-datos.mjs` con semilla fija (20261118). No hay ninguna cuenta real ni datos de ViralClip. Está declarado en la propia interfaz.

**Demo desplegada** (sin claves; resumen pregrabado o plantilla): https://p04-pulso-de-clips.vercel.app

Capturas en `docs/capturas/`: `escritorio-claro.png`, `escritorio-oscuro.png`, `movil-claro.png`, `movil-oscuro.png`.

## Qué hace

| Sección | Cálculo (en código, con pruebas) |
|---|---|
| Panorama | Vistas a 7 días de la última semana frente a la anterior; serie de 28 días con ventana móvil de 7 días por plataforma; retención media; clips publicados |
| Clips a repetir | Top 5 por puntuación 0-100 = 45 % vistas frente a la mediana de su plataforma + 35 % retención + 20 % interacción (rangos percentiles); la razón se genera con las cifras reales del clip |
| Mejores horas | Mapa de calor día × franja de 3 h; valor = vistas ÷ mediana de la plataforma; solo franjas con 3 clips o más |
| Retención | Segundos vistos ÷ duración, ponderada por vistas, por tramo de duración |
| Resumen semanal | JSON de cifras calculado en código → la IA solo redacta → cada cifra e id citados se validan contra ese JSON |
| Tus datos | Importar CSV/JSON con esquema estricto (2 MB, 5.000 filas); exportar CSV con neutralización de fórmulas |

Diseño: Next.js 16 + componentes al estilo shadcn con tokens propios en 3 capas, Figtree, claro/oscuro por clase, móvil en una columna, gráficos SVG propios (tabla alternativa, resumen para lector de pantalla, tooltips con teclado, forma y trazo además de color; paleta validada con el skill `dataviz`).

## Cómo ejecutarlo

```powershell
cd <ruta-local>
$env:npm_config_cache = '<ruta-local>'
npm ci --ignore-scripts
npx vitest run                       # pruebas de lógica y de bundle
npx next build
$env:PORT = '3140'; npx next start   # sin clave: plantilla sin IA
# con IA (Groq): la clave se lee en tiempo de ejecución del .env de viralclip-pro, sin copiarla
$env:PORT = '3140'; .\scripts\con-groq.ps1 npx next start
# E2E y seguridad (servidor en 3140):
$env:CHROMIUM_PATH = '<ruta-local>'; npx playwright test
```

`AI_MODE`: `auto` (Groq → Ollama si hay `OLLAMA_URL` → plantilla), `off` (plantilla), `demo` (resumen pregrabado si los datos son los de la demo, plantilla en otro caso; no llama a ningún modelo; es el de la demo desplegada).

## Resultados medidos (2026-11-18, PC local con otros procesos en marcha)

| Verificación | Resultado |
|---|---|
| Pruebas de lógica (Vitest) | 56 pasan, 1 omitida (la de grabación del resumen, solo con `RECORD=1`) |
| E2E y seguridad (Playwright) | 11 de 11 pasan |
| `sloplint` de hallmark (tier estático) | 0 FAIL, 0 REFLEX, 0 WARN |
| Lighthouse 13 (rendimiento / accesibilidad / buenas prácticas / SEO), servidor de producción local | Móvil claro 89 / 100 / 100 / 100 · móvil oscuro 94 / 100 / 100 / 100 · escritorio claro 100 / 100 / 100 / 100 · escritorio oscuro 100 / 100 / 100 / 100 |
| Core Web Vitals en esas pasadas | LCP 0,2-1,0 s, CLS 0, TBT 10-460 ms |
| Variación entre pasadas (móvil, 4× CPU simulada, PC cargado) | Móvil claro 88 y 89 (antes de las tablas perezosas), 91 y 89 (build final); móvil oscuro 88, 91, 92 y 94. **El objetivo ≥ 90 en móvil se cumple en la mayoría de pasadas pero no en todas** |
| Antes de optimizar (móvil claro) | 58 (TBT 3.430 ms). Se recortó: `zod` fuera del JS inicial, `content-visibility` en secciones bajo el pliegue, tablas alternativas renderizadas solo al abrirlas |
| `gitleaks` (3+ commits) / `npm audit` | Sin fugas / 0 vulnerabilidades |
| Claves en el bundle | `tests/bundle.test.ts`: 0 patrones de claves ni nombres de variables secretas en `.next/static` |
| Demo desplegada | Responde 200; `POST /api/resumen` con los datos de la demo devuelve el resumen pregrabado |

Lighthouse no se pudo ejecutar con el Chromium de Playwright (da `NO_FCP`); se usó Chrome instalado. Las puntuaciones salen de los JSON de `docs/lighthouse/`.

## Seguridad (todo con prueba automática)

- **Importación**: `zod .strict()`, parser CSV propio sin `eval`, tope de bytes comprobado antes de leer (`file.size`) y de filas/campos/columnas durante el parseo. Un archivo de 1.000.000 de filas se rechaza en unos segundos con un mensaje claro.
- **XSS**: los nombres de clip se pintan como texto de React; nunca `innerHTML` ni `dangerouslySetInnerHTML`. Prueba e2e con `<img src=x onerror=...>`: cero `<img>` inyectados y el script no se ejecuta.
- **Exportación**: celdas que empiezan por `= + - @` (o tab/CR) llevan apóstrofo delante.
- **IA**: la clave solo existe en el servidor (`GROQ_API_KEY`); el modelo nunca recibe títulos (solo ids validados, plataformas y cifras). Una instrucción «ignora lo anterior» en un título no llega al modelo (prueba e2e sobre el cuerpo de la petición). La respuesta del modelo se valida (estructura, cifras, ids, sin marcado ni enlaces) y se muestra como texto. La API valida el cuerpo con esquema estricto, tope de 20 KB, límite de 5 peticiones por minuto y errores genéricos sin traza.
- **Cabeceras**: CSP, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`.

## Límites honestos

- La validación del resumen comprueba que cada cifra **existe** en los datos de entrada (con tolerancia de redondeo), no que el **significado** sea correcto.
- Con las cuotas de Groq de ese día, `gpt-oss-120b` respondía 429 y el resumen pregrabado de la demo salió de `gpt-oss-20b`: frases telegráficas y ids sin corchetes. Se aceptó tras revisarlo; no se retocó a mano.
- `vistas_7d` es una columna que define este proyecto; los exportes reales de cada red habría que mapearlos a ese formato.
- Los datos sintéticos incluyen a propósito una caída de TikTok y una subida de Reels en la última semana.
- Rate limit en memoria: en serverless cada instancia lleva su propio contador.
- Las pruebas de lógica se escribieron antes que el código, pero no se registró su ejecución en rojo.
- Retención y CTR reales requerirían OAuth de YouTube Analytics (cuenta del autor): no incluido.
- No se pudo ejecutar `impeccable detect` (su lanzador descarga un binario externo; no permitido sin aprobación). Se usó `sloplint` de hallmark y revisión manual; no se ejecutó una auditoría hallmark completa de las 57 puertas ni las puntuaciones critique/audit de impeccable.
- Ollama no estaba instalado en esta PC, así que el respaldo Ollama está implementado pero sin probar.
- No se probó en un teléfono real ni con lector de pantalla; solo emulación de 390 px, comprobaciones por teclado y Lighthouse.

## Licencias y créditos

Código propio. Dependencias MIT/Apache-2.0/ISC/BSD: Next.js, React, Tailwind CSS, zod, next-themes, lucide-react, class-variance-authority, clsx, tailwind-merge, @radix-ui/react-slot, server-only; pruebas con Vitest y Playwright. Tipografía **Figtree** (SIL OFL 1.1, Google Fonts, de `recursos\tipografias`). Paleta de series validada con el skill `dataviz`.


## Rutas de la PC del autor
Algunos scripts de apoyo (compilación, base de datos, capturas) contienen rutas absolutas del equipo del autor (D:\ClaudeBrain\...). No son secretos, pero esos scripts no funcionarán en otra máquina sin cambiar las rutas. El código del proyecto y su sitio publicado no dependen de ellas.

