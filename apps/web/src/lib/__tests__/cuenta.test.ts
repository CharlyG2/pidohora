import { describe, expect, it } from 'vitest';
import type { Business } from '@pidohora/core/data';
import { againHref } from '../again';
import { safeReturn } from '../account';

const biz = {
  id: 'barber-king',
  services: [
    { id: 's1', name: 'Corte' },
    { id: 's2', name: 'Barba' },
  ],
  professionals: [{ id: 'p1', name: 'Beto' }],
} as unknown as Business;

describe('Volver a reservar (M-7)', () => {
  it('lleva el mismo servicio y profesional ya elegidos', () => {
    expect(againHref(biz, { services: ['Corte', 'Barba'], staffName: 'Beto' })).toBe('/reservar/barber-king?servicio=s1%2Cs2&profesional=p1');
  });
  it('avisa si el servicio o el profesional ya no están activos', () => {
    expect(againHref(biz, { services: ['Tinte'], staffName: 'Beto' })).toBe('/reservar/barber-king?profesional=p1&repetir=servicio');
    expect(againHref(biz, { services: ['Corte'], staffName: 'Ana' })).toBe('/reservar/barber-king?servicio=s1&repetir=profesional');
  });
});

describe('Volver después de iniciar sesión (M-2)', () => {
  it('solo acepta direcciones de esta web', () => {
    expect(safeReturn('/mis-horas/')).toBe('/mis-horas/');
    expect(safeReturn('https://otro.sitio')).toBe('/mis-horas/');
    expect(safeReturn('//otro.sitio')).toBe('/mis-horas/');
    expect(safeReturn('/\\otro.sitio')).toBe('/mis-horas/');
    expect(safeReturn(null)).toBe('/mis-horas/');
  });
});
