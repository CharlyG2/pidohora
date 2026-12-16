# Cuenta del cliente (pedido del 16-12-2026: M-2, M-3, M-4, M-6, M-7, M-8)

## Páginas

| Dirección | Qué es |
| --- | --- |
| `/entrar/?volver=…` | Iniciar sesión o crear cuenta: correo → código de 6 dígitos → listo, sin contraseña. `volver` solo acepta direcciones de esta web. |
| `/mis-horas/` | Solo con cuenta. Sin cuenta (o con sesión de invitado) lleva a `/entrar/?volver=/mis-horas/`. |
| `/mis-datos/` | Solo con cuenta. Nombre, teléfono y comuna (tabla `profiles`, RLS: cada persona solo la suya). El correo se ve pero no se cambia. |

Código: `apps/web/src/lib/account.ts` (sesión, código, perfil), `views/Login.tsx`, `views/MyData.tsx`,
`views/RequireAccount.tsx`, `lib/again.ts` ("Volver a reservar").

## Cómo funciona el código (M-2)

- Si en el navegador hay una **sesión de invitado** (reservó sin cuenta), `updateUser({ email })` la convierte en
  cuenta: el código llega como "cambio de correo" y se verifica con `verifyOtp(type: 'email_change')`. La sesión
  conserva su id, así que sus reservas siguen siendo suyas.
- Si no hay sesión, o si ese correo ya tiene cuenta, se usa `signInWithOtp` (con captcha) y `verifyOtp(type: 'email')`.
- Al verificar, la base une a la cuenta las reservas de invitado con ese correo (trigger de la Etapa 2) y la web
  llama además a `claim_guest_bookings()` como respaldo.
- Cerrar sesión vuelve al inicio con el menú público (M-1).

Caso borde conocido: un invitado que reservó con el correo A en este navegador y entra a una cuenta existente con
otro correo B: las reservas con el correo A no pasan a la cuenta B (no son del mismo correo). Se ven con el correo de A.

## Menú (M-3)

Con cuenta: "Mis horas", "Mis datos", "Cerrar sesión" y la acción destacada. La sesión de invitado ve el menú
público. La entrada "Mis negocios" para cuentas con membresía se agrega con el Modo Business (Etapa 3).

## Configuración en Supabase (la hace Charles en el panel; nunca pegar llaves en el chat)

1. **Authentication → Emails → SMTP Settings** → activar "Custom SMTP":
   host `smtp.resend.com`, puerto `465`, usuario `resend`, contraseña = la llave de Resend,
   remitente `reservas@pidohora.cl`, nombre `PidoHora`. Sin esto Supabase envía solo ~2 correos por hora.
2. **Authentication → Emails → Templates**: en **Confirm signup**, **Magic Link** y **Change Email Address**,
   asunto `Tu código de PidoHora: {{ .Token }}` y como cuerpo el contenido de `supabase/templates/codigo.html`
   (muestra el código, no un link).
3. **Authentication → Providers → Email**: largo del código (Email OTP Length) `6`, vencimiento
   (Email OTP Expiration) `600` segundos. "Confirm email" sigue activo.

`supabase/config.toml` tiene lo mismo para el entorno local.

## Dependencia (M-4)

"Mis horas" solo con cuenta y la confirmación sin "Ver mis horas" salen a producción **solo cuando el correo de
confirmación (C-1) funcione**: sin correo, el invitado que no guardó su link pierde el acceso. Si el correo falla,
la pantalla final igual muestra el link para copiar.
