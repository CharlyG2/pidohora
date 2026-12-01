# Precios de PidoHora

Modelo aprobado por Charles el 2026-12-01. Página pública: `/precios`.

| Qué | Precio |
| --- | --- |
| Agenda, página de reservas, avisos por correo y al calendario | Gratis, sin mensualidad (uso justo) |
| Recordatorios por WhatsApp | Costo de Meta + 20 % de PidoHora + IVA (15 % en el paquete anual) |
| Abonos online | 1 % de cada abono |

## Una sola configuración

Todos los números de la web salen de `packages/core/src/pricing.ts`. Para cambiar la tarifa de Meta se
cambia solo `META_COST_PER_MESSAGE_CLP` (hoy 20,70 pesos sin IVA, valor de referencia) y la web recalcula
paquetes, precio por mensaje, boleta de ejemplo y textos. Las pruebas están en
`packages/core/src/__tests__/pricing.test.ts`.

Paquetes: 100 (recarga mínima), 300 (recomendado), 600, 1.200 y anual de 3.600. Cada línea de la boleta
se redondea a pesos y el total es la suma de las líneas, para que siempre cuadre.

## Pendiente (fuera del equipo de la app)

- Tarifa oficial de Meta para Chile.
- Número exacto del uso justo (la web dice solo "uso justo").
- Si el 1 % de los abonos lleva IVA y si incluye la comisión de la pasarela de pago.
- Política de privacidad revisada por un abogado.

## Lo que todavía es solo interfaz

La vista previa del panel (saldo bajo, agotado, boleta del mes y recargar) y el mensaje de WhatsApp de
ejemplo son pantallas sin lógica: no hay cobros, conexión con Meta ni pasarela de pago.
