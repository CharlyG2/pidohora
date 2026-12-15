# App móvil en pausa (desde el 2026-12-01)

Charles decidió concentrar el esfuerzo en la **web app**: que todo lo del Modo Cliente y del Modo Business
se pueda hacer desde el navegador. La app móvil **no se abandona ni se borra**: queda en pausa, tal como estaba.

## Dónde quedó todo

| Qué | Dónde |
| --- | --- |
| Código de la app (Expo / React Native) | `apps/mobile/` en `main`. No se mueve ni se borra. |
| Punto exacto de respaldo | commit `1d49b6b` de `main` (2026-12-01). Etiqueta sugerida: `app-movil-pausa-2026-12-01`. |
| Lógica compartida (horas libres, ubicación, formatos) | `packages/core/` — la web la sigue usando, así que se mantiene viva. |
| Colores y tipografía | `packages/tokens/` — compartido con la web. |
| Diseños de la app en Figma | https://www.figma.com/design/XWT5q5oJigHvZIFuwbaF62 (páginas 01 App cliente y 02 App negocio) |
| Design System en Figma | https://www.figma.com/design/F62XPHuK14vIa5nyCIrRUw |
| Demo de la app en el navegador | `https://charlyg2.github.io/pidohora/app/` (rama `gh-pages`) |
| Ramas antiguas de la app | `primera-version`, `estilo-v3` (se conservan) |

## Qué significa "en pausa"

- No se agregan pantallas nuevas a la app mientras la web app avanza.
- La migración a Expo Router ([ADR 0004](decisiones/0004-expo-router.md)) queda postergada.
- Las actualizaciones automáticas de Expo (Dependabot) pueden esperar; al retomar, primero se actualiza el SDK.
- Toda regla de negocio nueva se escribe en `packages/core` o en la base de datos (Supabase), nunca dentro de la web,
  para que la app la reutilice al volver.

## Cómo retomar la app

1. Partir desde `main` (o desde el commit `1d49b6b` si se quiere ver la app exactamente como quedó).
2. Actualizar Expo al SDK vigente y revisar `AGENTS.md`.
3. Conectar la app a Supabase con las mismas funciones que use la web app.
