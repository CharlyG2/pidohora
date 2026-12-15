import { describe, expect, it } from 'vitest';
import { createBookingArgs } from '../live';

const base = {
  businessDbId: 'b1',
  staffId: 's1',
  serviceIds: ['x'],
  start: new Date('2026-12-20T15:00:00Z'),
  name: 'Ana',
  email: 'ana@correo.cl',
  phone: '',
};

describe('createBookingArgs', () => {
  it('envía p_accept_privacy = true cuando la persona marcó la casilla', () => {
    const a = createBookingArgs({ ...base, acceptPrivacy: true });
    expect(a.p_accept_privacy).toBe(true);
    expect(a.p_source).toBe('web');
    expect(a.p_customer_phone).toBeNull();
  });
  it('nunca envía precio: lo calcula la base', () => {
    const a = createBookingArgs({ ...base, acceptPrivacy: true });
    expect(Object.keys(a).some((k) => /price|total/.test(k))).toBe(false);
  });
});
