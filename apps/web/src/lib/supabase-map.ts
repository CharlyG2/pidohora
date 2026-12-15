// Convierte lo que entrega Supabase (vitrina pública de un negocio) al formato que usa la web.
// Es código puro, sin red, para poder probarlo con datos de ejemplo.

import type { Business, CategoryId, Hours } from '@pidohora/core/data';

/** Columnas que la web pide a Supabase. Solo datos públicos: nada de clientes ni reservas. */
export const PUBLIC_BUSINESS_SELECT = [
  'id,slug,name,category,description,phone',
  'min_advance_minutes,max_advance_days,cancellation_window_minutes,require_customer_phone',
  'branches(address,comuna,lat,lng,is_active,opening_hours(weekday,opens,closes))',
  'services(id,name,duration_minutes,price_clp,is_active,sort_order)',
  'staff(id,display_name,role_title,color,is_active,sort_order)',
].join(',');

export type DbBusiness = {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  phone: string | null;
  min_advance_minutes: number;
  max_advance_days: number;
  cancellation_window_minutes: number;
  require_customer_phone: boolean;
  branches: {
    address: string;
    comuna: string;
    lat: number | null;
    lng: number | null;
    is_active: boolean;
    opening_hours: { weekday: number; opens: string; closes: string }[];
  }[];
  services: { id: string; name: string; duration_minutes: number; price_clp: number; is_active: boolean; sort_order: number }[];
  staff: { id: string; display_name: string; role_title: string; color: string; is_active: boolean; sort_order: number }[];
};

const CATEGORIES: readonly CategoryId[] = ['barberia', 'peluqueria', 'estetica', 'unas', 'salud', 'masajes', 'mascotas', 'deporte', 'otro'];
const EMOJI: Record<CategoryId, string> = {
  barberia: '💈',
  peluqueria: '💇‍♀️',
  unas: '💅',
  estetica: '✨',
  masajes: '💆',
  salud: '🩺',
  mascotas: '🐶',
  deporte: '🏋️',
  otro: '📍',
};

/** "09:30:00" → 9.5 (horas decimales, como usa la web). */
export function timeToHours(t: string): number {
  const [h, m = '0'] = t.split(':');
  return Number(h) + Number(m) / 60;
}

/**
 * Horario de atención. La base permite varios tramos por día (por ejemplo 10–14 y 15–19);
 * la ficha muestra desde la primera apertura hasta el último cierre del día.
 */
export function toHours(rows: DbBusiness['branches'][number]['opening_hours']): Hours {
  const hours: Hours = {};
  for (const r of rows) {
    if (r.weekday < 0 || r.weekday > 6) continue;
    const open = timeToHours(r.opens);
    const close = timeToHours(r.closes);
    const cur = hours[r.weekday];
    hours[r.weekday] = cur ? { open: Math.min(cur.open, open), close: Math.max(cur.close, close) } : { open, close };
  }
  return hours;
}

const bySort = <T extends { sort_order: number }>(a: T, b: T) => a.sort_order - b.sort_order;

export function toBusiness(row: DbBusiness): Business {
  const branch = row.branches.find((b) => b.is_active) ?? row.branches[0];
  const category = (CATEGORIES as readonly string[]).includes(row.category) ? (row.category as CategoryId) : 'otro';
  return {
    // En la web el negocio se identifica por su link público (slug), igual que en pidohora.cl/<slug>.
    id: row.slug,
    name: row.name,
    category,
    emoji: EMOJI[category],
    comuna: branch?.comuna ?? '',
    lat: branch?.lat ?? undefined,
    lng: branch?.lng ?? undefined,
    address: branch?.address ?? '',
    phone: row.phone ?? undefined,
    description: row.description,
    // Reseñas y visitas todavía no existen en la base: se muestran como negocio nuevo, sin inventar notas.
    rating: 0,
    reviewsCount: 0,
    visits: 0,
    hours: branch ? toHours(branch.opening_hours) : {},
    services: row.services
      .filter((s) => s.is_active)
      .sort(bySort)
      .map((s) => ({ id: s.id, name: s.name, durationMin: s.duration_minutes, price: s.price_clp })),
    professionals: row.staff
      .filter((p) => p.is_active)
      .sort(bySort)
      .map((p) => ({ id: p.id, name: p.display_name, role: p.role_title, color: p.color })),
    reviews: [],
    isNew: true,
    dbId: row.id,
    rules: {
      minAdvanceMin: row.min_advance_minutes,
      maxAdvanceDays: row.max_advance_days,
      cancelWindowMin: row.cancellation_window_minutes,
      requirePhone: row.require_customer_phone,
    },
  };
}
