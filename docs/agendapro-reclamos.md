# Qué reclaman los usuarios de AgendaPro y cómo responde PidoHora

Investigación del 2026-12-01 para la web app ([ADR 0006](decisiones/0006-prioridad-web-app.md)).
AgendaPro es la **referencia**, no el modelo a copiar: PidoHora usa su propio design system
(`packages/tokens` y el Figma "PidoHora · Design System") y su propia forma de resolver cada problema.

## Fuentes y advertencias

- Capterra (159 reseñas, nota 4,8): se leyeron 75. Casi todas fueron invitadas o incentivadas por AgendaPro,
  así que la nota está inflada; los reclamos pesan más que el promedio.
- App Store, AgendaPro Business (Argentina, 4,7 con 238 notas): las 10 reseñas visibles son críticas.
- Software Advice (las mismas reseñas de Capterra) y el blog de Medesk (competidor, opinión sesgada).
- Frecuencias aproximadas sobre las 75 reseñas de Capterra.

## Reclamos y nuestra respuesta

| Reclamo (frecuencia aprox.) | Ejemplo | Cómo lo haremos distinto |
| --- | --- | --- |
| App lenta, se cae o no carga (~23 %) | La app del celular se congela al buscar un cliente | Web app rápida y probada con pruebas automáticas de cada flujo; medir velocidad en celulares modestos. |
| Cuesta aprender y configurar (~16 %) | Modificar una reserva obliga a cancelar y crear otra | Mover o editar una reserva en un paso (arrastrar en la agenda); configuración guiada del negocio en pocos pasos. |
| WhatsApp limitado y cobrado aparte (~15 %) | Se acabaron los recordatorios sin aviso | Aviso claro antes de llegar al límite; recordatorio por cliente y no por servicio; WhatsApp real en Fase 2 (ADR 0005). |
| Precio y extras pagados (~12 %) | Funciones útiles cobradas como extras | Plan base simple y precio visible; nada cobrado por sorpresa. |
| Pagos fuera del sistema (~12 %) | Hay que cobrar aparte | Estado de pago visible en cada reserva desde el MVP; pagos online en Fase 2. |
| Poca flexibilidad al reservar (~10 %) | No se puede dar una duración distinta por profesional; un solo link para todo | Duración por profesional y links por servicio o categoría. |
| Soporte lento (alto en App Store) | No logran hablar con nadie | Ayuda dentro de la web app y mensajes de error que dicen qué hacer. |
| Reportes rígidos (~5 %) | No se pueden personalizar | Indicadores simples y filtros por profesional y servicio. |
| Cancelar la suscripción es difícil | No encuentran cómo darse de baja | Cancelar el plan a la vista, sin trucos. |

## Lo que sí valoran (y debemos igualar o superar)

Facilidad de uso (la más mencionada), agenda ordenada, reserva online del cliente y recordatorios automáticos.

## Fuentes

- https://www.capterra.com/p/218709/AgendaPro/reviews/
- https://apps.apple.com/ar/app/agendapro-business/id1218956898?see-all=reviews&platform=iphone
- https://www.softwareadvice.com/calendar-app/agendapro-profile/reviews/
- https://www.medesk.net/es/blog/agenda-pro-review/
