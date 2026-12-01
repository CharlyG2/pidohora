# Web app de PidoHora (Next.js) — Etapa 1

Plan aprobado en [ADR 0006](decisiones/0006-prioridad-web-app.md). La web vive en `apps/web/` y usa
Next.js 16 (App Router). Antes de tocar código de Next.js, leer la guía de la versión instalada en
`node_modules/next/dist/docs/` (cambia entre versiones).

## Páginas

| Dirección | Qué es | Se genera |
| --- | --- | --- |
| `/` | Inicio: buscador, rubros, recomendados cerca | Al publicar |
| `/buscar/?q=…&cat=…` | Búsqueda con filtros | En el navegador (depende de lo escrito) |
| `/negocio/<slug>/` | Ficha pública del negocio, para Google | Al publicar, una por negocio publicado |
| `/reservar/<slug>/` | Reserva (aún de prueba, se guarda en el navegador) | En el navegador; Google no la indexa |
| `/mis-horas/` | Horas reservadas en este navegador | En el navegador; Google no la indexa |
| `/negocios/` | Página comercial para negocios | Al publicar |
| `/negocios/pronto/` | "Llega pronto" del Modo Business: todos los "Empezar" y "Entrar a mi agenda" llevan aquí | Al publicar; Google no la indexa |
| `/app-celular/` | "Llega pronto" de la app para el celular | Al publicar; Google no la indexa |
| `/sitemap.xml`, `/robots.txt` | Mapa del sitio y reglas para buscadores | Al publicar |

Cada ficha de negocio lleva título y descripción propios, link canónico, vista previa para WhatsApp e
Instagram (Open Graph) y una ficha `schema.org` (tipo de negocio, dirección, horario y precios). La nota
de estrellas solo se publica si hay reseñas reales.

## De dónde salen los negocios

`src/lib/data.ts` (solo en el servidor):

- Con `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` definidas, lee de Supabase con la
  llave **pública**. La base solo entrega negocios publicados con su vitrina (sucursal, horario, servicios y
  equipo activos); clientes y reservas quedan bloqueados por RLS.
- Sin esas variables usa los datos de ejemplo de `@pidohora/core` y el pie de página lo avisa.
- `src/lib/supabase-map.ts` traduce la base al formato de la web, sin inventar reseñas ni notas.

Hoy la base de desarrollo no tiene negocios publicados, así que la web se publica con los datos de ejemplo
hasta que existan negocios reales (Etapa 2 y 3). Un negocio nuevo aparece en la próxima publicación de la web;
cuando haya registro de negocios se pasará a generar su página al momento (Vercel).

Mientras la web sea un mockup, **ninguna página aparece en Google** (`noindex` en todas y robots.txt sin mapa del sitio).
Al lanzar con negocios reales se activa con `NEXT_PUBLIC_ALLOW_INDEXING=1` al publicar.

Nunca va en la web la llave `service_role` ni ninguna llave secreta (la revisión automática lo verifica).

## Comandos

```bash
npm run web                         # web en http://localhost:3000
npm run build:web                   # compilación normal (Vercel)
npm run build:static -w @pidohora/web   # copia estática en apps/web/out (GitHub Pages); con BASE_PATH=/pidohora
npm test -w @pidohora/web           # pruebas de la web (Supabase → web, ficha para buscadores)
```

## Publicar

- **Vercel** (destino aprobado, ADR 0003): carpeta raíz `apps/web`, comando `npm run build`. Variables:
  `NEXT_PUBLIC_SITE_URL` (dirección pública) y, cuando haya negocios reales, las dos de Supabase.
- **GitHub Pages** (vista previa): `STATIC_EXPORT=1 BASE_PATH=/pidohora` genera `apps/web/out/`, que se
  copia a la rama `gh-pages` conservando la carpeta `app/` (demo de la app en pausa).
