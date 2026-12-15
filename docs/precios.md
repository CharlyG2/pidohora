# Precios de PidoHora

Modelo aprobado por Charles el 2026-12-01. Página pública: `/precios`.

| Qué | Precio |
| --- | --- |
| Agenda, página de reservas, avisos por correo y al calendario | Gratis, sin mensualidad (uso justo) |
| Recordatorios por WhatsApp | Costo de Meta + 20 % de PidoHora + IVA (15 % en el paquete anual) |
| Abonos online | Comisión del medio de pago a costo (`PAYMENT_PROCESSOR_FEE`, por confirmar). PidoHora no cobra comisión en el piloto (`ONLINE_DEPOSIT_FEE = 0`, decisión de Charles 15-12-2026) |
| Aparecer en "Cerca de ti"; crear promociones y enviarlas por correo | Gratis |
| Promociones por WhatsApp (opcional) | Precio de Meta para marketing + 20 % + IVA, unos $131 (por confirmar, `META_MARKETING_COST_PER_MESSAGE_CLP`). Saldo de marketing separado: el de recordatorios nunca se usa para promociones. Antes de enviar se muestra el costo. |

## Una sola configuración

Todos los números de la web salen de `packages/core/src/pricing.ts`. Para cambiar la tarifa de Meta se
cambia solo `META_COST_PER_MESSAGE_CLP` (hoy 20,70 pesos sin IVA, valor de referencia) y la web recalcula
paquetes, precio por mensaje, boleta de ejemplo y textos. Las pruebas están en
`packages/core/src/__tests__/pricing.test.ts`.

Paquetes: 100 (recarga mínima), 300 (recomendado: alcanza para un mes de un negocio con 2 profesionales), 600, 1.200 y anual de 3.600 (15 % en vez de 20 %). Ningún mensaje vence, tampoco los del anual. Cada línea de la boleta
se redondea a pesos y el total es la suma de las líneas, para que siempre cuadre.

## Pendiente (fuera del equipo de la app)

- Tarifas oficiales de Meta para Chile (utilidad y marketing).
- Número exacto del uso justo (la web dice solo "uso justo").
- Proveedor de pagos y su comisión (`PAYMENT_PROCESSOR_FEE`).
- Dominio pidohora.cl: es de PidoHora (confirmado 2026-12-01), aún no conectado; se conecta en Etapa 2.
- Política de privacidad revisada por un abogado.

## Lo que todavía es solo interfaz

La vista previa del panel (saldo bajo, agotado, boleta del mes y recargar) y el mensaje de WhatsApp de
ejemplo son pantallas sin lógica: no hay cobros, conexión con Meta ni pasarela de pago.
