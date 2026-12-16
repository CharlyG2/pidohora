// Cuenta del cliente (pedido del 16-12-2026, M-2, M-3, M-6): entrar con un código de 6 dígitos que llega
// al correo, sin contraseña. Una sesión anónima de invitado cuenta como "sin sesión" para el menú.

'use client';

import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { BOOKINGS_ENABLED } from '../site';
import { db, fail, GENERIC, LiveError } from './live';

export type AccountState = { status: 'loading' } | { status: 'none' } | { status: 'guest' } | { status: 'account'; email: string; userId: string };

function stateOf(session: Session | null): AccountState {
  const u = session?.user;
  if (!u) return { status: 'none' };
  if (u.is_anonymous || !u.email) return { status: 'guest' };
  return { status: 'account', email: u.email, userId: u.id };
}

/** Estado de la cuenta en este navegador. Se actualiza solo al entrar o salir (también en otra pestaña). */
export function useAccount(): AccountState {
  const [state, setState] = useState<AccountState>({ status: BOOKINGS_ENABLED ? 'loading' : 'none' });
  useEffect(() => {
    if (!BOOKINGS_ENABLED) return;
    let alive = true;
    void db()
      .auth.getSession()
      .then(({ data }) => alive && setState(stateOf(data.session)));
    const { data } = db().auth.onAuthStateChange((_e, session) => alive && setState(stateOf(session)));
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, []);
  return state;
}

/** Cómo se verifica el código: "convert" si la sesión de invitado pasa a ser cuenta (conserva sus reservas). */
export type CodeMode = 'convert' | 'signin';

/**
 * Envía el código de 6 dígitos al correo.
 * - Si en este navegador hay una sesión de invitado, se convierte en cuenta con ese correo: sus reservas
 *   siguen siendo suyas (la sesión no se reemplaza).
 * - Si no, o si ese correo ya tiene cuenta, se entra o se crea la cuenta normalmente. Las reservas de
 *   invitado con ese correo se unen a la cuenta al verificarlo (claim_guest_bookings).
 */
export async function requestCode(email: string, captchaToken: string): Promise<CodeMode> {
  const clean = email.trim().toLowerCase();
  const { data } = await db().auth.getSession();
  if (data.session?.user.is_anonymous) {
    const { error } = await db().auth.updateUser({ email: clean });
    if (!error) return 'convert';
    // Ese correo ya tiene cuenta: se entra a ella (más abajo).
    if (error.code !== 'email_exists' && error.status !== 422) fail({ code: error.code, message: error.message }, GENERIC);
  }
  const { error } = await db().auth.signInWithOtp({ email: clean, options: { shouldCreateUser: true, captchaToken } });
  if (error) {
    if (error.status === 429) throw new LiveError('Pediste muchos códigos seguidos. Espera un minuto e intenta de nuevo.', 'rate');
    fail({ code: error.code, message: error.message }, 'No pudimos enviarte el código. Intenta de nuevo.');
  }
  return 'signin';
}

/** Revisa el código. Si es correcto, la persona queda con su cuenta abierta y el correo verificado. */
export async function verifyCode(email: string, code: string, mode: CodeMode): Promise<void> {
  const token = code.replace(/\D/g, '');
  if (token.length !== 6) throw new LiveError('El código tiene 6 números.');
  const { error } = await db().auth.verifyOtp({ email: email.trim().toLowerCase(), token, type: mode === 'convert' ? 'email_change' : 'email' });
  if (error) throw new LiveError('El código no es correcto o ya venció. Revísalo o pide uno nuevo.', 'otp');
  // Respaldo: la base ya une las reservas de invitado al verificar el correo; esto lo repite sin riesgo.
  await db().rpc('claim_guest_bookings');
}

// Mientras se cierra sesión, las páginas "solo con cuenta" no deben mandar a iniciar sesión:
// la persona va al inicio (M-2: "Cerrar sesión vuelve a la web pública").
let signingOut = false;
export function isSigningOut() {
  return signingOut;
}

export async function signOut(): Promise<void> {
  signingOut = true;
  try {
    await db().auth.signOut();
  } finally {
    setTimeout(() => (signingOut = false), 1500);
  }
}

// ---------- Mis datos (M-6) ----------

export type Profile = { fullName: string; phone: string; comuna: string };

export async function getProfile(userId: string): Promise<Profile> {
  const { data, error } = await db().from('profiles').select('full_name, phone, home_comuna').eq('id', userId).maybeSingle();
  if (error) fail(error, 'No pudimos cargar tus datos. Intenta de nuevo.');
  return { fullName: data?.full_name ?? '', phone: data?.phone ?? '', comuna: data?.home_comuna ?? '' };
}

export async function saveProfile(userId: string, p: Profile): Promise<void> {
  const { error } = await db()
    .from('profiles')
    .update({ full_name: p.fullName.trim(), phone: p.phone.trim() || null, home_comuna: p.comuna || null })
    .eq('id', userId);
  if (error) fail(error, 'No pudimos guardar tus datos. Revisa el teléfono e intenta de nuevo.');
}

/** Solo direcciones internas para "volver" después de entrar (evita mandar a la persona a otro sitio). */
export function safeReturn(path: string | null | undefined, fallback = '/mis-horas/'): string {
  if (!path || !path.startsWith('/') || path.startsWith('//') || path.includes('\\')) return fallback;
  return path;
}
