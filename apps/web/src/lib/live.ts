// Conexión de la web con Supabase desde el navegador: sesión de invitado con captcha, horas ocupadas,
// reservar, "Mis horas" y el link de gestión. Usa solo la llave pública: lo que cada persona puede
// ver o hacer lo deciden las reglas de la base de datos (RLS y funciones del servidor).

'use client';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { BASE_PATH, BOOKINGS_ENABLED, SUPABASE_KEY, SUPABASE_URL } from '../site';

let client: SupabaseClient | null = null;

export function db(): SupabaseClient {
  if (!BOOKINGS_ENABLED) throw new LiveError('Las reservas no están disponibles en esta versión de la web.');
  // La sesión (también la de invitado) se guarda en este navegador para ver "Mis horas" después.
  client ??= createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'pidohora-sesion' } });
  return client;
}

/** Error con un mensaje que se puede mostrar tal cual a la persona. */
export class LiveError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
  }
}

// Los errores de la base vienen con código PH001–PH006 y mensaje en español: esos se muestran tal cual.
// Cualquier otro error puede traer detalles internos: se cambia por un mensaje general.
export function fail(error: { code?: string; message?: string } | null, fallback: string): never {
  if (error?.code?.startsWith('PH') && error.message) throw new LiveError(error.message, error.code);
  if (error?.code === 'captcha_failed' || /captcha/i.test(error?.message ?? '')) {
    throw new LiveError('No pudimos comprobar que no eres un robot. Vuelve a marcar la casilla e intenta de nuevo.', 'captcha');
  }
  throw new LiveError(fallback);
}

export const GENERIC = 'Algo salió mal. Revisa tu conexión e intenta de nuevo.';

/** ¿Hay una sesión (de invitado o con cuenta) en este navegador? */
export async function hasSession(): Promise<boolean> {
  if (!BOOKINGS_ENABLED) return false;
  const { data } = await db().auth.getSession();
  return !!data.session;
}

/** Abre una sesión de invitado. Supabase la rechaza si el captcha no es válido. */
export async function startGuestSession(captchaToken: string): Promise<void> {
  const { error } = await db().auth.signInAnonymously({ options: { captchaToken } });
  if (error) fail({ code: error.code, message: error.message }, GENERIC);
}

export type Busy = { staffId: string; start: Date; end: Date };

/** Horas ocupadas de un negocio (reservas y bloqueos), sin datos de clientes. */
export async function busyIntervals(businessDbId: string, from: Date, to: Date): Promise<Busy[]> {
  const { data, error } = await db().rpc('busy_intervals', { p_business_id: businessDbId, p_from: from.toISOString(), p_to: to.toISOString() });
  if (error) fail(error, 'No pudimos cargar las horas libres. Intenta de nuevo.');
  return (data as { staff_id: string; starts_at: string; ends_at: string }[]).map((r) => ({
    staffId: r.staff_id,
    start: new Date(r.starts_at),
    end: new Date(r.ends_at),
  }));
}

export type NewBooking = {
  businessDbId: string;
  staffId: string;
  serviceIds: string[];
  start: Date;
  name: string;
  email: string;
  phone: string;
  /** La persona marcó la casilla de tratamiento de datos. Sin esto no se reserva. */
  acceptPrivacy: boolean;
};

/** Lo que se envía a create_booking. Aparte para poder probarlo sin conexión. */
export function createBookingArgs(b: NewBooking) {
  return {
    p_business_id: b.businessDbId,
    p_staff_id: b.staffId,
    p_service_ids: b.serviceIds,
    p_starts_at: b.start.toISOString(),
    p_customer_name: b.name,
    p_customer_phone: b.phone || null,
    p_customer_email: b.email,
    p_source: 'web',
    // La base guarda la fecha en customers.privacy_accepted_at.
    p_accept_privacy: b.acceptPrivacy,
  };
}

/** Crea la reserva. El precio y la hora de término los calcula la base de datos. Devuelve el código del link. */
export async function createBooking(b: NewBooking): Promise<{ bookingId: string; token: string }> {
  if (!b.acceptPrivacy) throw new LiveError('Para reservar, acepta los Términos y la Política de Privacidad.');
  const { data, error } = await db().rpc('create_booking', createBookingArgs(b));
  if (error) fail(error, 'No pudimos guardar tu reserva. Intenta de nuevo.');
  const row = (data as { booking_id: string; manage_token: string }[])[0];
  return { bookingId: row.booking_id, token: row.manage_token };
}

export type MyBooking = {
  id: string;
  businessName: string;
  businessSlug: string;
  services: string[];
  staffName: string;
  start: Date;
  end: Date;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';
  total: number;
  /** ID corto de 6 caracteres para dictar por teléfono (C-1). */
  shortCode: string;
};

/** Las reservas de la persona de este navegador, en todos los negocios. */
export async function myBookings(): Promise<MyBooking[]> {
  if (!(await hasSession())) return [];
  const { data, error } = await db().rpc('my_bookings');
  if (error) fail(error, 'No pudimos cargar tus horas. Intenta de nuevo.');
  return (data as Record<string, unknown>[]).map((r) => ({
    id: r.booking_id as string,
    businessName: r.business_name as string,
    businessSlug: r.business_slug as string,
    services: r.services as string[],
    staffName: r.staff_name as string,
    start: new Date(r.starts_at as string),
    end: new Date(r.ends_at as string),
    status: r.status as MyBooking['status'],
    total: r.total_clp as number,
    shortCode: r.short_code as string,
  }));
}

export async function cancelBooking(id: string): Promise<void> {
  const { error } = await db().rpc('cancel_booking', { p_booking_id: id, p_reason: 'Cancelada por el cliente desde la web' });
  if (error) fail(error, 'No pudimos cancelar la hora. Intenta de nuevo.');
}

// ---------- Link de gestión (funciona sin sesión) ----------

export type LinkedBooking = {
  businessName: string;
  businessSlug: string;
  services: string[];
  staffId: string;
  staffName: string;
  start: Date;
  end: Date;
  blockedMin: number;
  status: MyBooking['status'];
  shortCode: string;
};

/** Link completo para guardar o compartir. El código va después de "#": el navegador no lo envía a ningún servidor. */
export function manageLink(token: string): string {
  return `${window.location.origin}${BASE_PATH}/mi-reserva/#${token}`;
}

export async function bookingByToken(token: string): Promise<LinkedBooking> {
  const { data, error } = await db().rpc('get_booking_by_token', { p_token: token });
  if (error) fail(error, 'No pudimos cargar la reserva. Intenta de nuevo.');
  const r = (data as Record<string, unknown>[])[0];
  if (!r) throw new LiveError('No encontramos la reserva.', 'PH006');
  return {
    businessName: r.business_name as string,
    businessSlug: r.business_slug as string,
    services: r.services as string[],
    staffId: r.staff_id as string,
    staffName: r.staff_name as string,
    start: new Date(r.starts_at as string),
    end: new Date(r.ends_at as string),
    blockedMin: r.blocked_minutes as number,
    status: r.status as MyBooking['status'],
    shortCode: r.short_code as string,
  };
}

export async function cancelByToken(token: string): Promise<void> {
  const { error } = await db().rpc('cancel_booking_by_token', { p_token: token, p_reason: 'Cancelada con el link de la reserva' });
  if (error) fail(error, 'No pudimos cancelar la hora. Intenta de nuevo.');
}

export async function rescheduleByToken(token: string, start: Date): Promise<void> {
  const { error } = await db().rpc('reschedule_booking_by_token', { p_token: token, p_new_starts_at: start.toISOString() });
  if (error) fail(error, 'No pudimos cambiar la hora. Intenta de nuevo.');
}

// ---------- Correo de confirmación (C-1) ----------

/** Qué pasó con el correo de confirmación. "correo" viene oculto (an•••@gmail.com). */
export type EmailResult = { sent: true; to: string } | { sent: false };

/**
 * Pide a la Edge Function "enviar-confirmacion" que envíe el correo de la reserva. Solo se envía con el
 * código secreto que devolvió create_booking, a la dirección guardada en la reserva y una sola vez.
 * Si algo falla, la web vuelve a mostrar el link para copiarlo (así nadie pierde su reserva).
 */
const emailRequests = new Map<string, Promise<EmailResult>>();

export function sendConfirmationEmail(token: string): Promise<EmailResult> {
  // Una sola llamada por reserva, aunque la pantalla se dibuje dos veces.
  let p = emailRequests.get(token);
  if (!p) {
    p = requestEmail(token);
    emailRequests.set(token, p);
  }
  return p;
}

async function requestEmail(token: string): Promise<EmailResult> {
  try {
    const { data, error } = await db().functions.invoke('enviar-confirmacion', { body: { token } });
    if (error) return { sent: false };
    const r = data as { estado?: string; correo?: string };
    return r?.estado === 'enviado' && r.correo ? { sent: true, to: r.correo } : { sent: false };
  } catch {
    return { sent: false };
  }
}
