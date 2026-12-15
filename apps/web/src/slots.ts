// Horas libres para reservar o mover una hora, con lo ocupado que entrega Supabase (busy_intervals).
// La base de datos vuelve a revisar todo al guardar: esto solo sirve para mostrar opciones reales.

import type { Business } from '@pidohora/core/data';
import { availableSlots } from '@pidohora/core/utils';
import type { Busy } from './lib/live';

export type Slot = { time: Date; proId: string };

/** Horas libres del día para uno o varios profesionales (si son varios, la primera persona libre). */
export function freeSlots(b: Business, staffIds: string[], day: Date, durationMin: number, busy: Busy[], ignore?: { staffId: string; start: Date }): Slot[] {
  const taken = busy
    // Al mover una hora, la reserva misma no cuenta como ocupada.
    .filter((x) => !(ignore && x.staffId === ignore.staffId && x.start.getTime() === ignore.start.getTime()))
    .map((x) => ({ businessId: b.id, professionalId: x.staffId, start: x.start.toISOString(), durationMin: (x.end.getTime() - x.start.getTime()) / 60_000 }));
  // No se ofrecen horas antes de la anticipación mínima del negocio.
  const earliest = new Date(Date.now() + (b.rules?.minAdvanceMin ?? 0) * 60_000);
  const map = new Map<number, string>();
  for (const id of staffIds) {
    for (const t of availableSlots(b, id, day, durationMin, taken, earliest)) if (!map.has(t.getTime())) map.set(t.getTime(), id);
  }
  return [...map.entries()].sort((x, y) => x[0] - y[0]).map(([t, p]) => ({ time: new Date(t), proId: p }));
}

/** Cuántos días mostrar para elegir: 14, o menos si el negocio no permite reservar tan adelante. */
export function bookableDays(b: Business): number {
  return Math.max(1, Math.min(14, b.rules?.maxAdvanceDays ?? 14));
}

/** "2 horas", "30 minutos", "1 día": para explicar el plazo de cancelación. */
export function windowText(min: number): string {
  if (min % 1440 === 0) return min === 1440 ? '1 día' : `${min / 1440} días`;
  if (min % 60 === 0) return min === 60 ? '1 hora' : `${min / 60} horas`;
  return `${min} minutos`;
}

/** Teléfono opcional: vacío, celular chileno o número internacional con "+". La base lo deja en un solo formato. */
export function phoneLooksOk(raw: string): boolean {
  const v = raw.trim();
  if (!v) return true;
  const digits = v.replace(/\D/g, '');
  return /^(56)?9\d{8}$/.test(digits) || /^(56)?2\d{8}$/.test(digits) || (v.startsWith('+') && /^[1-9]\d{7,14}$/.test(digits));
}

export function emailLooksOk(raw: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(raw.trim());
}
