import type { Business } from '@pidohora/core/data';
import type { MyBooking } from './live';
import { href } from '../state';

/**
 * "Volver a reservar" (M-7): mismo negocio, servicios y profesional ya elegidos; solo falta día y hora.
 * Se buscan por nombre entre los que el negocio tiene activos hoy. Si alguno ya no está, la página de
 * reserva lo avisa y deja elegir otro.
 */
export function againHref(biz: Business, bk: Pick<MyBooking, 'services' | 'staffName'>): string {
  const serviceIds = bk.services.map((name) => biz.services.find((s) => s.name === name)?.id);
  const pro = biz.professionals.find((p) => p.name === bk.staffName)?.id;
  const missing = [serviceIds.some((x) => !x) && 'servicio', !pro && 'profesional'].filter(Boolean).join(',');
  return href({
    name: 'book',
    id: biz.id,
    service: serviceIds.filter(Boolean).join(',') || undefined,
    pro,
    again: missing || undefined,
  });
}
