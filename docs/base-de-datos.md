# Base de datos (Supabase)

La base de datos vive en Supabase (PostgreSQL). Su estructura se guarda en este repositorio como
**migraciones**: archivos SQL en `supabase/migrations/`, que se aplican en orden y nunca se editan
una vez aplicados (para cambiar algo se agrega una migración nueva). Ver [ADR 0001](decisiones/0001-supabase-como-backend.md).

| Migración | Qué hace |
| --- | --- |
| `…190000_esquema_base.sql` | Tablas, relaciones, restricciones e índices |
| `…190100_seguridad_rls.sql` | Row Level Security: quién puede ver y cambiar qué |
| `…190200_reservas.sql` | Funciones del servidor: crear negocio, reservar, mover, cancelar, asistencia, horas ocupadas |
| `20261214190000_e2_negocios_y_clientes.sql` | Etapa 2: archivar negocios, sin plan pagado, teléfono en formato único, notas internas aparte, consentimientos |
| `20261214190100_e2_reservas.sql` | Etapa 2: reserva de invitado, link secreto de gestión, avisos por correo, límite por correo y teléfono |
| `20261214190200_e2_cuentas.sql` | Etapa 2: unir reservas de invitado a la cuenta y "Mis horas" |
| `20261215120000_e2_link_detalle.sql` | Etapa 2: el link de gestión entrega también el profesional y los minutos que ocupa la reserva (para mover la hora) |
| `20261215130000_e2_fichas_invitado.sql` | Etapa 2: cada ficha recuerda si la creó la persona como invitada (`created_by_guest`); solo esas se unen a una cuenta. Quita el permiso público de `rls_auto_enable()` |

## Cómo llega a Supabase

El proyecto de Supabase está conectado a este repositorio (Project Settings → Integrations → GitHub,
directorio de trabajo `.`, "Deploy to production" con la rama `main`). Al unir un PR a `main`, Supabase
aplica solo las migraciones nuevas. `supabase/config.toml` sirve para correr Supabase localmente; como no
tiene bloque `[remotes]`, no cambia la configuración de Auth ni de la API del proyecto en la nube, y los
datos de `seed.sql` nunca se cargan en la nube.

Proyecto de desarrollo: **Pidohora-dev** (São Paulo). Producción será un proyecto aparte, en plan Pro.

## Reglas de seguridad

- Todas las tablas tienen RLS activado. Cada fila de un negocio lleva `business_id`.
- Roles por negocio en `memberships`: `owner` (dueño), `admin`, `reception` (recepción), `staff` (profesional).
  Una persona puede tener roles distintos en negocios distintos.
- **Público sin cuenta:** ve negocios publicados, su equipo, servicios y horarios, y las horas ocupadas
  (`busy_intervals`, solo intervalos, sin datos de clientes). No puede consultar clientes ni reservas.
- **Invitado (sesión anónima de Supabase):** puede reservar en negocios publicados dando nombre y correo.
  No puede crear negocios ni reservas manuales. La sesión anónima solo se crea con un captcha válido.
- **Cliente con cuenta:** ve sus reservas y su ficha en cada negocio (sin notas internas).
- **Profesional:** ve la agenda y los clientes de su negocio; marca asistencia de sus propias citas.
- **Recepción:** además crea, mueve y cancela cualquier reserva, y maneja bloqueos.
- **Admin y dueño:** además configuran equipo, servicios, horarios y precios, y ven pagos.
  Solo el dueño agrega o quita miembros, y un negocio nunca se queda sin dueño.
- Reservas, pagos, transacciones y notificaciones **no se escriben directo** en las tablas: solo con las
  funciones del servidor o desde Edge Functions con la llave de servidor.
- La llave `service_role` nunca va en la app ni en la web (la revisión automática lo verifica).
- Las notas que el negocio escribe sobre un cliente viven en `customer_notes`, que el cliente no puede leer.
- El negocio crea y corrige fichas (nombre, teléfono, correo), pero no puede marcar consentimientos por el
  cliente ni asignar una ficha a la cuenta de otra persona (permisos por columna).
- Nada borra negocios, reservas, su historial, pagos ni transacciones (un freno en la base lo impide incluso
  a un administrador). Un negocio se **archiva** con `archive_business` (solo el dueño): deja de verse y de
  recibir reservas, y no se puede volver a publicar.

## Reglas de reservas

- Un profesional no puede tener dos reservas activas que se pisen: lo garantiza la restricción
  `bookings_no_overlap`, incluso si dos personas reservan en el mismo instante.
- El precio y la hora de término los calcula el servidor desde los servicios (con el precio o duración
  propios del profesional, si existen). La agenda queda bloqueada también el tiempo de limpieza (`buffer_minutes`).
- La hora debe caer dentro de un tramo del horario del profesional (en la zona horaria del negocio) y no
  cruzar un bloqueo (`time_off`).
- Plazos por negocio: anticipación mínima, días máximos hacia adelante y plazo para cancelar o mover.
  Recepción puede saltarse la anticipación mínima y el plazo de cancelación.
- Límite contra reservas falsas: máximo 3 horas futuras activas por persona en un mismo negocio, contadas
  por cuenta, por correo y por teléfono (abrir otra sesión anónima no lo reinicia).
- Teléfono: se guarda siempre como `+56912345678` ("9 1234 5678", "+56 9 1234 5678" y "56912345678" quedan
  iguales). Ya no es único por negocio. Cada negocio puede pedirlo obligatorio (`require_customer_phone`,
  apagado por defecto). Recepción encuentra la ficha existente por teléfono (si hay varias, la más antigua).
- Las reservas no se borran: cancelar cambia el estado y todo queda en `booking_events`.

Errores con mensaje en español y código propio: `PH001` sin permiso, `PH002` dato inválido,
`PH003` fuera de horario o bloqueado, `PH004` hora ocupada, `PH005` fuera de plazo, `PH006` no encontrado.

## Etapa 2: invitados, link de gestión, avisos y cuentas

**Reservar sin cuenta (E2-1).** La web abre una sesión anónima de Supabase (`signInAnonymously`, con el
captcha) y llama a `create_booking`. Para un invitado nombre y correo son obligatorios (`PH002`).

**Link de gestión (E2-3).** `create_booking` devuelve `booking_id` y `manage_token`: un código al azar de
256 bits que se muestra una sola vez. La base guarda solo su hash SHA-256 (`booking_access_tokens`, que
nadie puede leer desde la web). Sin iniciar sesión:
`get_booking_by_token` (negocio, servicios, profesional, fecha, hora y estado de esa sola reserva),
`cancel_booking_by_token` y `reschedule_booking_by_token`, con los mismos plazos del negocio que el cliente
con cuenta. Un código inválido o inexistente responde `PH006` igual. Todo queda en `booking_events` con
`by = 'link'`. Para el link del correo, quien envía el correo (Edge Function con la llave de servidor)
pide un código nuevo con `issue_booking_manage_token`, así el código no se guarda nunca en la cola.

**Avisos (E2-7).** Crear, mover y cancelar dejan en `notifications` un correo al cliente (si dio correo) y un
aviso al negocio (`audience`). Plantillas: `booking_confirmed`, `booking_rescheduled`, `booking_cancelled`,
`booking_reminder` (24 horas antes; se anula al cancelar y se reprograma al mover) y
`business_booking_created|rescheduled|cancelled`. Estos correos son parte del servicio: se envían siempre.

**Consentimientos (E2-6).** La ficha guarda con fecha `privacy_accepted_at`, `whatsapp_opt_in_at` y
`marketing_opt_in_at`. WhatsApp y promociones parten apagados; solo `create_booking` los enciende, cuando la
persona los acepta.

**Cuentas (E2-4).** Si el invitado crea su cuenta en el mismo navegador, la sesión anónima se convierte en
cuenta con el mismo id y sus reservas siguen ahí. Cuando una cuenta tiene el correo verificado, un trigger
une a ella las fichas de invitado con ese correo en cualquier negocio; si ya tenía ficha en ese negocio,
las reservas pasan a esa ficha. Nunca toca fichas de otra cuenta real.
También se puede pedir a mano con `claim_guest_bookings()`.

Solo se unen las fichas que **la propia persona creó reservando como invitada** (columna
`customers.created_by_guest`, que calcula un disparador y nadie puede escribir desde la web). Las fichas que
creó el negocio (recepción o reserva manual) nunca pasan a una cuenta por coincidir el correo: si recepción
escribe mal un correo, un desconocido no puede ver esas horas ni el teléfono. Decisión de Charles, 15-12-2026 (H1).
Cuando exista el inicio de sesión, la web debe llamar a `claim_guest_bookings()` después de cada inicio con
correo verificado.

**Mis horas (E2-8).** `my_bookings()` devuelve las reservas de la persona en todos los negocios, aunque el
negocio se haya despublicado o archivado, sin datos de otras personas ni notas internas.

**Plan (E2-10).** `create_business` ya no crea suscripción y el plan "base" de $5.990 quedó inactivo.

### Negocios de ejemplo en desarrollo

`supabase/demo/negocios-de-ejemplo.sql` carga en Pidohora-dev los 10 negocios de ejemplo de `@pidohora/core`
(sucursal, horario, servicios, equipo; cada profesional atiende en el horario del negocio). **No es una
migración** y nunca va a producción. Se puede correr más de una vez. Se regenera con
`node --experimental-strip-types scripts/negocios-de-ejemplo.mjs`. Cargado en Pidohora-dev el 15-12-2026.

### Ajustes que se hacen en el panel de Supabase (no son migraciones)

Estado verificado el 15-12-2026: los tres ajustes están activos (sin captcha, Supabase rechaza la sesión).

1. **Authentication → Sign In / Providers → Allow anonymous sign-ins:** encender.
2. **Authentication → Attack Protection → Enable Captcha protection:** encender, con Cloudflare Turnstile
   (gratis). La llave secreta va solo ahí; la llave pública va en la web.
3. **Authentication → Sign In / Providers → Email → Confirm email:** debe quedar **encendido**. Si se
   apaga, cualquiera podría crear una cuenta con un correo ajeno y recibir las reservas de invitado de ese correo.

**`public.rls_auto_enable()`** no es nuestra: la crea Supabase con la opción del panel que activa RLS solo en
cada tabla nueva (disparador de eventos `ensure_rls`). Por eso no aparece en las migraciones anteriores. Venía con
permiso de ejecución para cualquiera; la migración `20261215130000` se lo quita a `anon` y `authenticated`. El
disparador sigue funcionando igual.

## Pruebas

`scripts/test-db.sh` crea una base de datos temporal en un PostgreSQL normal, imita lo mínimo de
Supabase (`supabase/tests/00_supabase_local.sql`), aplica las migraciones y corre 140 verificaciones: `supabase/tests/10_pruebas.sql` (aislamiento entre
negocios, lo que ve el público, reglas de reserva, mover, cancelar, roles), `supabase/tests/20_etapa2.sql`
(cada criterio de E2-1 a E2-10, incluido lo que no debe pasar) y dos reservas simultáneas a la misma hora.
Antes de las migraciones de la Etapa 2 carga datos "antiguos" (`05_datos_antes_de_etapa2.sql`) para
comprobar que las notas y teléfonos que ya existían se traspasan. Corre sola en cada PR, con PostgreSQL 17 como Supabase.

```bash
# con PostgreSQL instalado localmente (Supabase usa la versión 17; la revisión automática prueba con 17)
PGUSER=postgres scripts/test-db.sh
```

## Pendiente

- Programar `private.expire_pending_bookings()` cada 5 minutos con pg_cron cuando existan pagos (Fase 2).
- Motor de horas libres para mostrar en la app y la web (Fase 1), sobre `busy_intervals` y los horarios.
- Edge Function que envía los correos de `notifications` (con `issue_booking_manage_token` para el link).
- Una forma de que el cliente retire su permiso de WhatsApp o promociones.
