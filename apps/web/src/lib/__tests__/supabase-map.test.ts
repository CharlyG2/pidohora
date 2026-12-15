import { describe, expect, it } from 'vitest';
import { timeToHours, toBusiness, toHours, type DbBusiness } from '../supabase-map';

const row: DbBusiness = {
  id: '6f1c0000-0000-4000-8000-000000000001',
  slug: 'barberia-prueba',
  name: 'Barbería Prueba',
  category: 'barberia',
  description: 'Cortes y barba.',
  phone: '+56 9 1234 5678',
  min_advance_minutes: 60,
  max_advance_days: 30,
  cancellation_window_minutes: 120,
  require_customer_phone: true,
  branches: [
    {
      address: 'Av. Siempre Viva 123',
      comuna: 'Ñuñoa',
      lat: -33.45,
      lng: -70.6,
      is_active: true,
      opening_hours: [
        { weekday: 1, opens: '10:00:00', closes: '14:00:00' },
        { weekday: 1, opens: '15:00:00', closes: '19:30:00' },
        { weekday: 6, opens: '09:30:00', closes: '13:00:00' },
      ],
    },
  ],
  services: [
    { id: 's2', name: 'Barba', duration_minutes: 20, price_clp: 6000, is_active: true, sort_order: 2 },
    { id: 's1', name: 'Corte', duration_minutes: 30, price_clp: 10000, is_active: true, sort_order: 1 },
    { id: 's3', name: 'Antiguo', duration_minutes: 30, price_clp: 1, is_active: false, sort_order: 0 },
  ],
  staff: [
    { id: 'p1', display_name: 'Ana', role_title: 'Barbera', color: '#5B4CF5', is_active: true, sort_order: 0 },
    { id: 'p2', display_name: 'Ex', role_title: '', color: '#000000', is_active: false, sort_order: 1 },
  ],
};

describe('Supabase → web', () => {
  it('convierte horas de la base a horas decimales', () => {
    expect(timeToHours('09:30:00')).toBe(9.5);
    expect(timeToHours('20:00')).toBe(20);
  });

  it('junta los tramos de un día desde la primera apertura hasta el último cierre', () => {
    expect(toHours(row.branches[0].opening_hours)).toEqual({ 1: { open: 10, close: 19.5 }, 6: { open: 9.5, close: 13 } });
  });

  it('usa el link público (slug) como identificador y no muestra servicios ni profesionales inactivos', () => {
    const b = toBusiness(row);
    expect(b.id).toBe('barberia-prueba');
    expect(b.services.map((s) => s.name)).toEqual(['Corte', 'Barba']);
    expect(b.professionals.map((p) => p.name)).toEqual(['Ana']);
    expect(b.comuna).toBe('Ñuñoa');
  });

  it('guarda el id interno y las reglas de reserva del negocio', () => {
    const b = toBusiness(row);
    expect(b.dbId).toBe(row.id);
    expect(b.rules).toEqual({ minAdvanceMin: 60, maxAdvanceDays: 30, cancelWindowMin: 120, requirePhone: true });
  });

  it('no inventa reseñas ni notas para negocios reales', () => {
    const b = toBusiness(row);
    expect(b.rating).toBe(0);
    expect(b.reviewsCount).toBe(0);
    expect(b.reviews).toEqual([]);
  });

  it('un rubro desconocido queda como "otro" y un negocio sin sucursal no se cae', () => {
    const b = toBusiness({ ...row, category: 'tatuajes', branches: [] });
    expect(b.category).toBe('otro');
    expect(b.hours).toEqual({});
    expect(b.address).toBe('');
  });
});
