# Registro de decisiones de arquitectura (ADR)

Cada archivo explica una decisión: el contexto, lo que se decidió, por qué y qué se descartó.
Estados: **Propuesta** (esperando aprobación), **Aceptada**, **Reemplazada** (por otra ADR).

| N.º | Decisión | Estado |
| --- | --- | --- |
| [0001](0001-supabase-como-backend.md) | Supabase como backend | Aceptada |
| [0002](0002-monorepo.md) | Un solo repositorio con lógica y tokens compartidos | Aceptada, aplicada |
| [0003](0003-nextjs-para-la-web.md) | Next.js para la web pública y el panel del negocio | Aceptada |
| [0004](0004-expo-router.md) | Expo Router para la navegación de la app | Aceptada, postergada (ver 0006) |
| [0005](0005-alcance-del-mvp.md) | MVP sin pagos ni WhatsApp reales | Propuesta |
| [0006](0006-prioridad-web-app.md) | Priorizar la web app y pausar la app móvil | Propuesta |

Para una nueva decisión, copiar [plantilla.md](plantilla.md) con el número siguiente.
