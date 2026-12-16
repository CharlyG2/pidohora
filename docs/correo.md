# Correo de confirmación de la reserva (C-1)

Pedido del 16-12-2026. Al confirmarse una reserva, la persona recibe un correo con negocio, servicio,
profesional, fecha, hora, el **ID corto** de la reserva y dos botones, **Editar** y **Cancelar**.

## Cómo funciona

1. La web crea la reserva (`create_booking`) y recibe el código secreto de gestión.
2. La web llama a la Edge Function `enviar-confirmacion` (`supabase/functions/enviar-confirmacion/`) con ese código.
3. La función (con la llave de servidor, que vive solo en Supabase):
   - busca la reserva por el código (guardado como huella SHA-256, nunca en claro);
   - toma el aviso `booking_confirmed` que la base dejó en cola al crear la reserva y lo marca como enviado
     (así se envía **una sola vez**, aunque llamen dos veces);
   - crea un código de gestión nuevo solo para los botones del correo (`issue_booking_manage_token`);
   - arma el correo con React Email (`correo.tsx`) y lo envía con Resend.
4. Si Resend falla, el aviso queda `failed` con el motivo, y la web muestra el link para copiar.

Seguridad: el correo va siempre a la dirección guardada en la reserva, nunca a una que mande el navegador.
Sin el código secreto (256 bits al azar) no se puede pedir ningún correo. Los links del correo llevan el código
después de `#` y `?accion=` solo abre el paso en la página: cancelar siempre pide "Sí, cancelar", así un
antivirus que abra los links no cancela nada.

## ID corto

Migración `20261216120000_c1_id_corto.sql`: columna `bookings.short_code`, 6 caracteres de
`23456789ABCDEFGHJKMNPQRSTUVWXYZ` (sin 0, 1, I, L ni O), único, se pone solo al crear la reserva y no cambia.
Solo identifica la reserva (para dictarlo por teléfono); no da acceso a nada. `get_booking_by_token` y
`my_bookings` ahora lo devuelven. Pruebas: `supabase/tests/30_c1_id_corto.sql`.

## Configuración (la hace Charles; nunca pegar llaves en el chat ni en el código)

1. Resend: dominio `pidohora.cl` (región São Paulo) verificado con los registros DKIM (`resend._domainkey`),
   SPF (`send`, MX y TXT) y DMARC (`_dmarc`). No activar "Receiving": hola@pidohora.cl recibe en otro lado.
2. Supabase → Edge Functions → Secrets:
   - `RESEND_API_KEY` (obligatorio)
   - `MAIL_FROM` (opcional, por defecto `PidoHora <reservas@pidohora.cl>`)
   - `SITE_URL` (opcional, por defecto `https://charlyg2.github.io/pidohora`; cambiar a `https://pidohora.cl` en la Etapa 2)
3. Publicar la función: `supabase functions deploy enviar-confirmacion` (config en `supabase/config.toml`,
   `verify_jwt = false` porque la prueba es el código secreto, no la sesión).
4. Plan de Resend: gratis mientras se prueba; Pro (US$20/mes) antes de pasar de 100 correos al día.
5. Inicio de sesión de Supabase con Resend como servidor de correo (SMTP): se configura con el PR de cuentas (M-2).

## Pruebas

- `npx deno@2.9.9 test --allow-env --config supabase/functions/enviar-confirmacion/deno.json supabase/functions/enviar-confirmacion/`
  (9 pruebas, sin conexión: contenido del correo, una sola vez, sin código no se envía, error de Resend).
- La revisión automática (CI) las corre en cada PR.
- Pendiente con el dominio verificado: prueba real en Gmail y Outlook.

## Pendiente

- Diseño y textos finales del correo: los entrega Charles (hoy es provisional, con los colores del design system).
- Reintentos automáticos de avisos `failed` y recordatorios del día anterior: necesitan una tarea programada (pg_cron), que es
  otro cambio de base de datos y se conversa antes.
