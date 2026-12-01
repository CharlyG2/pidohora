# PidoHora

App para pedir hora en negocios de servicios: barberías, estética, psicología, peluquería de mascotas y cualquier negocio que trabaje con citas. Funciona en Android, iPhone y web (escritorio).

## Cómo está organizado

| Carpeta | Qué es |
| --- | --- |
| `apps/mobile` | App Expo / React Native, **en pausa** ([dónde quedó](docs/app-movil-en-pausa.md)) |
| `apps/web` | **Web app (prioridad desde 2026-12-01)**: Next.js, ver [docs/web-app.md](docs/web-app.md) |
| `packages/core` | Lógica compartida: tipos, horas libres, formatos, validaciones, ubicación y datos de ejemplo |
| `packages/tokens` | Colores, tipografía, espaciados, radios y sombras: una sola fuente para la app y la web |
| `docs` | Auditoría, plan y decisiones de arquitectura |

## Estado actual (versión 2 del prototipo)

- **Entrada:** crear cuenta (cliente o negocio), iniciar sesión o seguir como invitado.
  Cuentas de prueba: `negocio@pidohora.cl` y `cliente@pidohora.cl` (en el prototipo la contraseña no se guarda ni se revisa; no uses una real).
- **Cliente (con o sin cuenta):** inicio con categorías, más visitados, mejor evaluados y nuevos;
  buscador por servicio; ficha del negocio con servicios, equipo, horario y reseñas; reserva con
  varios servicios, profesional o "cualquiera", día y hora libres; "Mis horas" con próximas y anteriores.
- **Negocio:** agenda tipo Google Calendar / Outlook con vista día (columnas por profesional), semana y
  mes; tocar un espacio libre crea una reserva a mano; detalle de cada cita (pagado, recordatorio,
  cancelar); clientes con visitas y gasto; servicios y equipo editables; horario de atención; plan y extras.
- Los datos son de ejemplo. En web se guardan en el navegador; pagos, WhatsApp y contraseñas están simulados.

## Próximos pasos

1. Base de datos y cuentas de usuario (Supabase).
2. Panel para que el negocio configure sus servicios, precios, profesionales y horarios.
3. Confirmaciones y recordatorios por WhatsApp.
4. Pagos reales con Mercado Pago o Webpay (pagos divididos).

## Documentación y plan

La auditoría, la arquitectura acordada (Supabase, monorepo, Next.js, Expo Router) y el registro de decisiones están en [`docs/`](docs/README.md).

## Cómo correrla

```bash
npm install           # una sola vez, en la raíz: instala todo
npm run mobile        # app: escanear el QR con Expo Go en el celular
npm run mobile:web    # app en el navegador
npm run web           # página web pública
```

Revisión de tipos: `npm run typecheck`. Pruebas: `npm test`. Compilar la web: `npm run build:web`. Todo corre solo en cada PR (GitHub Actions), junto con una revisión de librerías vulnerables y de llaves secretas. Para reportar una falla de seguridad, ver [`SECURITY.md`](SECURITY.md).

## Estilo visual

**Web (v4, desde 2026-12-01):** coral cálido + carbón, ver [docs/design-system.md](docs/design-system.md).

**App en pausa (v3):** la app usa el estilo "tecnológico y amable" del Figma (https://www.figma.com/design/F62XPHuK14vIa5nyCIrRUw): violeta `#5B4CF5` y menta `#12C29B`, sombras suaves, esquinas redondeadas e íconos de línea (`apps/mobile/src/icons.tsx`). Sus colores quedaron guardados en `packages/tokens/src/app-v3.ts`. Mientras no haya fotos reales, las tarjetas muestran un degradado de color. La tipografía Plus Jakarta Sans se incluye en el demo web; en el teléfono aún usa la letra del sistema.

## Lugares cerca de ti

El cliente ve primero los lugares cerca de donde está (`packages/core/src/location.ts`). Puede usar su ubicación actual (expo-location: GPS en el teléfono, ubicación del navegador en web), la comuna donde vive (se elige al crear la cuenta o en el perfil) o elegir cualquier comuna. El inicio muestra "más visitados cerca de ti" (hasta 8 km) y "lo más cerca"; la búsqueda se ordena por distancia y cada tarjeta muestra "a 1,2 km". Por ahora los negocios usan las coordenadas de su comuna; la versión real guardará su dirección exacta.

## Web app (computador y celular) — carpeta `apps/web/`

Desde el 2026-12-01 la prioridad es que todo se pueda hacer desde el navegador (plan en
[ADR 0006](docs/decisiones/0006-prioridad-web-app.md)). La web está hecha en Next.js, con el design system
v4 coral + carbón ([docs/design-system.md](docs/design-system.md)) y una página por negocio que Google puede
encontrar. Por ahora las reservas siguen siendo de prueba (se guardan en el navegador); las cuentas y
reservas reales llegan en la Etapa 2.

- Probar en tu computador: `npm install && npm run web` y abrir http://localhost:3000
- Cómo funciona, de dónde salen los datos y cómo publicar: [docs/web-app.md](docs/web-app.md).
