import { describe, expect, it } from 'vitest';

import {
  MESSAGE_PACKS,
  MIN_PACK,
  ONLINE_DEPOSIT_FEE,
  depositFees,
  marketingPricePerMessage,
  marketingReceiptFor,
  formatCLPDecimal,
  formatPercent,
  packReceipt,
  pricePerMessage,
  receiptFor,
} from '../pricing';

describe('precios de WhatsApp', () => {
  it('un recordatorio cuesta unos $29,6 con IVA', () => {
    expect(formatCLPDecimal(pricePerMessage())).toBe('$29,6');
  });

  it('la boleta de ejemplo (300 recordatorios) da $8.868 y cuadra línea por línea', () => {
    const r = receiptFor(300);
    expect(r).toMatchObject({ meta: 6210, pidohora: 1242, net: 7452, iva: 1416, total: 8868 });
    expect(r.meta + r.pidohora + r.iva).toBe(r.total);
  });

  it('cada paquete cuadra y el de 300 es el recomendado', () => {
    for (const p of MESSAGE_PACKS) {
      const r = packReceipt(p);
      expect(r.meta + r.pidohora + r.iva).toBe(r.total);
    }
    expect(MESSAGE_PACKS.filter((p) => p.recommended).map((p) => p.messages)).toEqual([300]);
  });

  it('paquetes de 100, 300, 600, 1.200 y anual de 3.600; la recarga mínima es 100', () => {
    expect(MESSAGE_PACKS.map((p) => p.messages)).toEqual([100, 300, 600, 1200, 3600]);
    expect(MIN_PACK.messages).toBe(100);
  });

  it('el anual usa 15 % y sale más barato por mensaje', () => {
    const anual = MESSAGE_PACKS.find((p) => p.annual)!;
    expect(anual.margin).toBe(0.15);
    expect(packReceipt(anual).perMessage).toBeLessThan(receiptFor(300).perMessage);
  });

  it('si cambia la tarifa de Meta, cambia todo desde una sola variable', () => {
    expect(receiptFor(100, 0.2, 30).total).toBe(Math.round(3000 * 1.2 * 1.19));
  });

  it('formatea porcentajes y decimales en chileno', () => {
    expect(formatPercent(0.2)).toBe('20 %');
    expect(formatPercent(0.01)).toBe('1 %');
    expect(formatCLPDecimal(1234.04)).toBe('$1.234');
  });

  it('abono de $10.000: PidoHora no cobra comisión en el piloto; el medio de pago aparte (por confirmar o según su %)', () => {
    expect(ONLINE_DEPOSIT_FEE).toBe(0);
    expect(depositFees(10000)).toEqual({ processor: null, pidohora: 0 });
    expect(depositFees(10000, 0.0295)).toEqual({ processor: 295, pidohora: 0 });
  });

  it('promociones por WhatsApp: unos $131 por mensaje y 120 clientes cuestan $15.720', () => {
    expect(Math.round(marketingPricePerMessage())).toBe(131);
    expect(marketingReceiptFor(120).total).toBe(15720);
    expect(marketingPricePerMessage()).toBeGreaterThan(pricePerMessage());
  });
});
