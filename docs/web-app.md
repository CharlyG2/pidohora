# Web app de PidoHora (Next.js) — Etapas 1 y 2

Plan aprobado en [ADR 0006](decisiones/0006-prioridad-web-app.md). La web vive en `apps/web/` y usa
Next.js 16 (App Router). Antes de tocar código de Next.js, leer la guía de la versión instalada en
`node_modules/next/dist/docs/` (cambia entre versiones).

## Páginas

| Dirección | Qué es | Se genera |
| --- | --- | --- |
| `/` | Inicio: buscador, rubros, recomendados cerca | Al publicar |
| `/buscar/?q=…&cat=…` | Búsqueda con filtros | En el navegador (depende de lo escrito) |
| `/negocio/<slug>/` | Ficha pública del negocio, para Google | Al publicar, una por negocio publicado |
| `/reservar/<slug>/` | Reserva de invitado en Supabase, con captcha | En el navegador; Google no la indexa |
| `/mis-horas/` | Horas de la cuenta (`my_bookings`). Solo con cuenta: si no, lleva a `/entrar/` (M-4, ver [cuenta.md](cuenta.md)) | En el navegador; Google no la indexa |
| `/entrar/` | Iniciar sesión o crear cuenta con código de 6 dígitos (M-2) | En el navegador; Google no la indexa |
| `/mis-datos/` | Nombre, teléfono y comuna de la cuenta (M-6) | En el navegador; Google no la indexa |
| `/mi-reserva/#<código>` | Ver, cambiar o cancelar una reserva con su link secreto. `?accion=editar` o `?accion=cancelar` (botones del correo) abren ese paso; cancelar siempre pide confirmar | En el navegador; Google no la indexa |
| `/contacto/` | Correo de contacto (hola@pidohora.cl) | Al publicar |
| `/privacidad/` | Privacidad y tratamiento de datos (texto provisional; el final lo define Charles con un abogado) | Al publicar |
| `/terminos/` | Términos y Condiciones (borrador de Notion del 15-12-2026; lo "Por confirmar" se ve marcado) | Al publicar |
| `/negocios/` | Página comercial para negocios | Al publicar |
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

Desde el 15-12-2026 la base de desarrollo (Pidohora-dev) tiene cargados los 10 negocios de ejemplo
(`supabase/demo/negocios-de-ejemplo.sql`, ver docs/base-de-datos.md) para probar reservas reales. Con
`NEXT_PUBLIC_SAMPLE_BUSINESSES=1` el pie de página sigue avisando que son de ejemplo. Un negocio nuevo aparece en la próxima publicación de la web;
cuando haya registro de negocios se pasará a generar su página al momento (Vercel).

Nunca va en la web la llave `service_role` ni ninguna llave secreta (la revisión automática lo verifica).

## Reservas (Etapa 2, conectadas a Supabase)

Todo lo que pasa en el navegador está en `src/lib/live.ts` (cliente `@supabase/supabase-js` con la llave pública):

1. **Horas libres:** `busy_intervals` entrega lo ocupado (sin datos de clientes) y `src/slots.ts` calcula las
   horas libres con el horario del negocio, su anticipación mínima y días máximos. La base vuelve a revisar todo al guardar.
2. **Reservar sin cuenta:** nombre y correo obligatorios, teléfono opcional (obligatorio si el negocio lo pide).
   Si el navegador no tiene sesión, se muestra el captcha de Cloudflare Turnstile (`src/turnstile.tsx`) y se abre
   una sesión de invitado (`signInAnonymously` con el código del captcha; Supabase la rechaza sin captcha válido).
   Antes, la persona debe marcar la casilla "Acepto los Términos y la Política de Privacidad" (enlaza a `/terminos/` y `/privacidad/` en otra pestaña);
   sin ella no se puede confirmar. Es la única casilla de este tipo en la web.
   Luego `create_booking` guarda la reserva con `p_accept_privacy = true` (la base anota la fecha en
   `customers.privacy_accepted_at`); el precio lo calcula la base.
3. **Correo de confirmación (C-1, 16-12-2026):** la pantalla final llama a la Edge Function `enviar-confirmacion`
   (ver [correo.md](correo.md)), que envía la reserva al correo con los botones "Editar" y "Cancelar". La pantalla dice
   a qué correo se envió (oculto: `an•••@gmail.com`) y muestra el ID corto de la reserva. **Si el correo no sale**, la
   pantalla vuelve a mostrar el link `…/mi-reserva/#<código>` para copiar, así nadie pierde el acceso a su reserva.
   El código va después de `#`, así el navegador nunca lo envía a un servidor.
4. **Mis horas:** `my_bookings` con la sesión de este navegador; cancelar usa `cancel_booking`.
5. Errores de la base (`PH001`–`PH006`) se muestran con su mensaje en español; cualquier otro, con un mensaje general.

Sin las variables de Supabase, la página de reserva avisa que las reservas no están activas (ya no hay modo
"reserva guardada en el navegador").

Limitación conocida: las horas se muestran en la hora del dispositivo. Para alguien en Chile coincide con la del
negocio; desde otra zona horaria la base rechaza horas fuera del horario (`PH003`).

### Menú superior e inicio (pedido del 16-12-2026: M-1, M-5, M-9, M-10)

- Menú sin sesión: logo (lleva al inicio), "Iniciar sesión" y una acción destacada. En celular, las mismas dos
  acciones dentro del botón de menú. Ya no lleva buscador, comuna, "Mis horas", "Precios" ni "Reservar una hora".
  "Precios" sigue en la página para negocios ("Ver precios") y en el pie de página.
- "Iniciar sesión" lleva a `/entrar/`. Con cuenta, el menú muestra "Mis horas", "Mis datos" y "Cerrar sesión" (M-3, ver [cuenta.md](cuenta.md)).
- En `/negocios/` y `/precios/` la acción destacada es "Empieza gratis" (texto provisional) y lleva a `/pronto/negocios/`,
  igual que el botón principal de esas páginas (M-9). En el resto es "Para negocios".
- Inicio: la comuna se elige solo dentro de la búsqueda (se quitó la sección "Explora por comuna" y el botón de comuna
  del menú). Sección "Cómo reservar" con 3 pasos (texto provisional). Rubros, "Lo más buscado" y la frase del inicio
  muestran solo lo que tiene negocios publicados.
- Se borró `HeaderSearch` (buscador del menú) y sus estilos `.header-search`: ya no se usan.

### Inicio: carrusel y secciones vacías (15-12-2026)

- Las flechas del carrusel "Cerca de ti" solo aparecen si hay más tarjetas hacia ese lado. Si todas caben
  (por ejemplo 4 tarjetas en 1366 px) no se ve ninguna. En celular nunca hay flechas: se desliza con el dedo.
- Si todos los negocios ya salen en "Nuevos en PidoHora" u "Ofertas", la sección "Cerca de ti" no se muestra
  (antes quedaba el título con el carrusel vacío; pasaba con los negocios de ejemplo de Supabase, que son todos nuevos).

### Lo que se borró o cambió al conectar Supabase (15-12-2026)

- Reservas, nombre y teléfono guardados en el navegador (`localStorage`): eliminados. Al abrir la web se borran
  los que hubiera de versiones anteriores; solo queda guardada la comuna o ubicación elegida.
- Horas ocupadas de ejemplo (`sampleBookings`) en la web: ya no se usan (siguen en `@pidohora/core` para la app en pausa).
- Opción "Pagar ahora con Webpay" (era de prueba, no cobraba): eliminada; los abonos online llegan después con su propio flujo.
- Descuentos de ofertas en el resumen de la reserva: eliminados, porque la base no los cobra. Las ofertas de
  ejemplo (`promoOf` en `src/state.ts`) solo se muestran en negocios de ejemplo sin base de datos.
- Texto "si pagaste en línea, te devolvemos el dinero" al cancelar: eliminado (no hay pagos).
- Campo "WhatsApp" obligatorio: reemplazado por correo obligatorio y teléfono opcional (decisión del 14-12-2026).

## Comandos

```bash
npm run web                         # web en http://localhost:3000
npm run build:web                   # compilación normal (Vercel)
npm run build:static -w @pidohora/web   # copia estática en apps/web/out (GitHub Pages); con BASE_PATH=/pidohora
npm test -w @pidohora/web           # pruebas de la web (Supabase → web, ficha para buscadores)
```

## Publicar

- **Vercel** (destino aprobado, ADR 0003): carpeta raíz `apps/web`, comando `npm run build`. Variables:
  `NEXT_PUBLIC_SITE_URL` (dirección pública), las dos de Supabase y, mientras los negocios sean de ejemplo,
  `NEXT_PUBLIC_SAMPLE_BUSINESSES=1`. `NEXT_PUBLIC_TURNSTILE_SITE_KEY` es opcional (por defecto, la llave pública
  del widget de PidoHora, válida en charlyg2.github.io y pidohora.cl).
- **Valores de Pidohora-dev** (todos públicos): `NEXT_PUBLIC_SUPABASE_URL=https://mtubpeyxkckqhpboopwq.supabase.co`,
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_ymykzI37LZM8QTXHINU4cA_-cWkD1yL`.
- **GitHub Pages** (vista previa): `STATIC_EXPORT=1 BASE_PATH=/pidohora` genera `apps/web/out/`, que se
  copia a la rama `gh-pages` conservando la carpeta `app/` (demo de la app en pausa).
