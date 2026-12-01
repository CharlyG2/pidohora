# 0006. Priorizar la web app (cliente y negocio) y pausar la app móvil

- Estado: Propuesta (respaldo de la app aplicado; el plan espera aprobación de Charles)
- Fecha: 2026-12-01

## Contexto

Charles pidió (2026-12-01) guardar los diseños y el trabajo de la app móvil y concentrar el esfuerzo en que
todo (Modo Cliente y Modo Business) se pueda hacer desde la web, "como una web app", con precisión.
Hoy la web (`apps/web`, Vite) solo tiene la parte pública y reservas guardadas en el navegador; el Modo Business
existe solo en la app. La base de datos en Supabase (esquema, RLS, reservas validadas en el servidor) ya está hecha
pero ninguna pantalla la usa todavía.

## Decisión propuesta

Una sola web app en Next.js (lo ya aprobado en [ADR 0003](0003-nextjs-para-la-web.md)), con tres áreas:

- **Pública:** inicio, búsqueda, ficha del negocio.
- **Modo Cliente:** cuenta, reservar, modificar, cancelar, historial y perfil.
- **Modo Business (`/panel`):** reservas, calendario, profesionales, servicios, horarios, clientes e indicadores.

Una misma cuenta cambia entre Modo Cliente y Modo Business. Funciona en computador y en el navegador del celular,
y se puede instalar en la pantalla de inicio (PWA). Conectada a Supabase desde el inicio: cuentas reales y permisos
validados en el servidor con RLS.

## Referencia

AgendaPro es la referencia, no el modelo: diseño propio con el design system de PidoHora y mejoras
basadas en lo que reclaman sus usuarios (ver [agendapro-reclamos.md](../agendapro-reclamos.md)).

## Por qué

- No cambia la arquitectura aprobada: solo adelanta el panel del negocio y deja la app para después.
- Se reutiliza: `packages/core`, `packages/tokens`, la base de datos y sus pruebas, y las páginas actuales de la web.

## Alternativas descartadas

- **Usar la app Expo en el navegador:** ya existe como demo, pero queda limitada para la agenda en pantalla ancha
  y Google no indexa las páginas de los negocios.
- **Seguir con Vite:** sirve hoy, pero habría que migrar después y hacer el trabajo dos veces.

## Consecuencias

- La app móvil queda en pausa (ver [app-movil-en-pausa.md](../app-movil-en-pausa.md)); ADR 0004 se posterga.
- En iPhone, las notificaciones de una web app solo funcionan si se instala en la pantalla de inicio.
- Producción en Vercel requiere el plan Pro (US$20/mes) por uso comercial.
