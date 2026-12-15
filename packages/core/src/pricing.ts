// Precios de PidoHora: una sola configuración para toda la web (y más adelante, la app y el cobro real).
//
// Modelo aprobado por Charles (2026-12-01):
// - Agenda, página de reservas y avisos por correo y calendario: gratis, sin mensualidad.
// - WhatsApp automático: se paga por uso, al costo de Meta + 20 % visible (15 % en el paquete anual), más IVA.
// - Abonos online: en el piloto PidoHora NO cobra comisión (decisión de Charles, 15-12-2026); solo se paga la
//   del medio de pago, a costo. Si algún día se cobra, se avisa con 90 días (sección 9 de /terminos).
//
// Si Meta cambia su tarifa, basta con cambiar META_COST_PER_MESSAGE_CLP: todos los precios de la web
// (paquetes, precio por mensaje, boleta de ejemplo y textos) se recalculan solos.

/**
 * Lo que cobra Meta por cada mensaje de WhatsApp de tipo "utilidad" (recordatorio) en Chile, en pesos y sin IVA.
 * PENDIENTE: confirmar la tarifa oficial de Meta para Chile. Hoy es un valor de referencia
 * (con 20 % e IVA da unos $29,6 por recordatorio).
 */
export const META_COST_PER_MESSAGE_CLP = 20.7;

/**
 * Lo que cobra Meta por cada mensaje de WhatsApp de MARKETING (promociones) en Chile, en pesos y sin IVA.
 * Meta cobra más caros los mensajes de promoción que los de recordatorio.
 * PENDIENTE: confirmar la tarifa oficial (con 20 % e IVA da unos $131 por mensaje).
 * Se cobra desde un "saldo de marketing" separado: el saldo de recordatorios nunca se usa para promociones.
 */
export const META_MARKETING_COST_PER_MESSAGE_CLP = 91.736;

/** IVA en Chile. */
export const IVA_RATE = 0.19;

/** Margen visible de PidoHora sobre el costo de Meta. */
export const PIDOHORA_MARGIN = 0.2;

/** Margen visible en el paquete anual. */
export const PIDOHORA_MARGIN_ANNUAL = 0.15;

/**
 * Comisión de PidoHora por cada abono pagado online. En el piloto es 0 (sin comisión) y la web no la muestra.
 * Antes era 1 %; se dejó la constante para no rehacer el cálculo si cambia la decisión.
 */
export const ONLINE_DEPOSIT_FEE = 0;

/**
 * Comisión del medio de pago (procesador) por cada abono, cobrada a costo, sin margen de PidoHora.
 * PENDIENTE: elegir proveedor. Mientras sea null, la web la muestra como "por confirmar".
 * Ejemplo: 0.0295 = 2,95 %.
 */
export const PAYMENT_PROCESSOR_FEE: number | null = null;

/** Monto del abono que se usa como ejemplo en la web. */
export const EXAMPLE_DEPOSIT_CLP = 10000;

/** Desglose de lo que se cobra por un abono: medio de pago (a costo) y PidoHora. */
export function depositFees(amount: number, processorFee: number | null = PAYMENT_PROCESSOR_FEE) {
  return {
    processor: processorFee == null ? null : Math.round(amount * processorFee),
    pidohora: Math.round(amount * ONLINE_DEPOSIT_FEE),
  };
}

/** Días de aviso si Meta cambia su precio. */
export const META_PRICE_CHANGE_NOTICE_DAYS = 30;

export type MessagePack = {
  id: string;
  messages: number;
  /** Margen de PidoHora aplicado a este paquete. */
  margin: number;
  annual?: boolean;
  recommended?: boolean;
};

/** Paquetes de mensajes. El primero es la recarga mínima. */
export const MESSAGE_PACKS: MessagePack[] = [
  { id: 'p100', messages: 100, margin: PIDOHORA_MARGIN },
  { id: 'p300', messages: 300, margin: PIDOHORA_MARGIN, recommended: true },
  { id: 'p600', messages: 600, margin: PIDOHORA_MARGIN },
  { id: 'p1200', messages: 1200, margin: PIDOHORA_MARGIN },
  { id: 'anual', messages: 3600, margin: PIDOHORA_MARGIN_ANNUAL, annual: true },
];

/** Recarga mínima: el paquete más chico. */
export const MIN_PACK = MESSAGE_PACKS.reduce((a, b) => (b.messages < a.messages ? b : a));

export type Receipt = {
  messages: number;
  /** Costo de Meta (sin IVA). */
  meta: number;
  /** Margen de PidoHora (sin IVA). */
  pidohora: number;
  margin: number;
  /** Suma antes de IVA. */
  net: number;
  iva: number;
  /** Total con IVA. */
  total: number;
  /** Precio por mensaje con IVA (con decimales). */
  perMessage: number;
};

/**
 * Desglose del cobro de N mensajes: costo de Meta, margen de PidoHora e IVA, cada línea redondeada a pesos
 * enteros y el total como suma de las líneas (para que la boleta siempre cuadre).
 */
export function receiptFor(messages: number, margin = PIDOHORA_MARGIN, metaCost = META_COST_PER_MESSAGE_CLP): Receipt {
  const meta = Math.round(messages * metaCost);
  const pidohora = Math.round(messages * metaCost * margin);
  const net = meta + pidohora;
  const iva = Math.round(net * IVA_RATE);
  const total = net + iva;
  return { messages, meta, pidohora, margin, net, iva, total, perMessage: messages > 0 ? total / messages : 0 };
}

export function packReceipt(pack: MessagePack): Receipt {
  return receiptFor(pack.messages, pack.margin);
}

/** Precio de un recordatorio suelto con IVA (el que se muestra como "unos $29,6"). */
export function pricePerMessage(margin = PIDOHORA_MARGIN, metaCost = META_COST_PER_MESSAGE_CLP): number {
  return metaCost * (1 + margin) * (1 + IVA_RATE);
}

/** Pesos con un decimal y coma (precio por mensaje): 29.556 → "$29,6". */
export function formatCLPDecimal(amount: number): string {
  const [int, dec] = amount.toFixed(1).split('.');
  return '$' + int.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (dec === '0' ? '' : ',' + dec);
}

/** Porcentaje legible: 0.2 → "20 %"; 0.01 → "1 %". */
export function formatPercent(rate: number): string {
  return `${Math.round(rate * 1000) / 10} %`.replace('.', ',');
}

/** Cantidad con punto de miles: 1200 → "1.200". */
export function formatCount(n: number): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Precio de un mensaje de promoción por WhatsApp con IVA (unos $131). */
export function marketingPricePerMessage(margin = PIDOHORA_MARGIN, metaCost = META_MARKETING_COST_PER_MESSAGE_CLP): number {
  return pricePerMessage(margin, metaCost);
}

/** Cuánto cuesta enviar una promoción por WhatsApp a N clientes (se muestra antes de enviar). */
export function marketingReceiptFor(recipients: number, margin = PIDOHORA_MARGIN, metaCost = META_MARKETING_COST_PER_MESSAGE_CLP): Receipt {
  return receiptFor(recipients, margin, metaCost);
}
