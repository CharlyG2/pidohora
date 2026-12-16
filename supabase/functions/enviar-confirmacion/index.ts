// Edge Function "enviar-confirmacion" (pedido del 16-12-2026, C-1).
// La web la llama justo después de crear una reserva, con el código secreto de gestión.
// Envía el correo de confirmación con Resend, desde una dirección de pidohora.cl.
//
// Secretos (Supabase → Edge Functions → Secrets; nunca en el código ni en el chat):
//   RESEND_API_KEY   llave de Resend
//   MAIL_FROM        opcional, por defecto "PidoHora <reservas@pidohora.cl>"
//   SITE_URL         opcional, por defecto "https://charlyg2.github.io/pidohora"
// SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY los pone Supabase solo; la llave de servidor vive solo aquí.

import { createClient } from '@supabase/supabase-js';
import { type Dependencias, procesar, type Reserva } from './enviar.ts';
import { unirDireccion } from './datos.ts';

const ORIGENES = new Set([
  'https://charlyg2.github.io',
  'https://pidohora.cl',
  'https://www.pidohora.cl',
  'http://localhost:3000',
]);

function cors(origen: string | null): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origen && ORIGENES.has(origen) ? origen : 'https://charlyg2.github.io',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

async function sha256Hex(texto: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

function dependencias(): Dependencias {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const resendKey = Deno.env.get('RESEND_API_KEY');

  return {
    sitio: Deno.env.get('SITE_URL') ?? 'https://charlyg2.github.io/pidohora',

    async reservaPorToken(token): Promise<Reserva | null> {
      const { data: t, error: e1 } = await db
        .from('booking_access_tokens')
        .select('booking_id')
        .eq('token_hash', `\\x${await sha256Hex(token)}`)
        .maybeSingle();
      if (e1) throw new Error(`token: ${e1.message}`);
      if (!t) return null;
      const { data: b, error: e2 } = await db
        .from('bookings')
        .select(
          'id, business_id, starts_at, short_code, ' +
            'businesses(name, timezone), staff(display_name), branches(address, comuna), customers(full_name, email, user_id), ' +
            'booking_services(name, position)',
        )
        .eq('id', t.booking_id)
        .single();
      if (e2) throw new Error(`reserva: ${e2.message}`);
      // deno-lint-ignore no-explicit-any
      const r = b as any;
      // ¿La ficha es de una cuenta real? (las sesiones de invitado son anónimas)
      let tieneCuenta = false;
      if (r.customers.user_id) {
        const { data: u } = await db.auth.admin.getUserById(r.customers.user_id);
        tieneCuenta = !!u?.user && !u.user.is_anonymous && !!u.user.email_confirmed_at;
      }
      const direccion = unirDireccion(r.branches?.address, r.branches?.comuna);
      return {
        bookingId: r.id,
        businessId: r.business_id,
        negocio: r.businesses.name,
        direccion,
        servicios: [...r.booking_services].sort((a, b) => a.position - b.position).map((s: { name: string }) => s.name),
        profesional: r.staff.display_name,
        inicio: r.starts_at,
        zonaHoraria: r.businesses.timezone,
        idCorto: r.short_code,
        nombreCliente: r.customers.full_name,
        correo: r.customers.email,
        tieneCuenta,
      };
    },

    async tomarAviso(bookingId) {
      // Se marca como enviado ANTES de enviar: si llegan dos pedidos a la vez, solo uno lo toma.
      const { data, error } = await db
        .from('notifications')
        .update({ status: 'sent', sent_at: new Date().toISOString() })
        .eq('booking_id', bookingId)
        .eq('template', 'booking_confirmed')
        .eq('audience', 'customer')
        .eq('channel', 'email')
        .eq('status', 'queued')
        .select('id');
      if (error) throw new Error(`aviso: ${error.message}`);
      return data?.[0]?.id ?? null;
    },

    async nuevoToken(bookingId) {
      const { data, error } = await db.rpc('issue_booking_manage_token', { p_booking_id: bookingId });
      if (error) throw new Error(`token nuevo: ${error.message}`);
      return data as string;
    },

    async enviarCorreo(m) {
      if (!resendKey) throw new Error('Falta el secreto RESEND_API_KEY');
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
          // Si el mismo aviso se intentara enviar dos veces, Resend lo envía una sola.
          'Idempotency-Key': m.idempotencia,
        },
        body: JSON.stringify({
          from: Deno.env.get('MAIL_FROM') ?? 'PidoHora <reservas@pidohora.cl>',
          to: [m.para],
          reply_to: 'hola@pidohora.cl',
          subject: m.asunto,
          html: m.html,
          text: m.texto,
        }),
      });
      if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 300)}`);
      return (await res.json()) as { id: string };
    },

    async marcarFallido(avisoId, error) {
      await db.from('notifications').update({ status: 'failed', sent_at: null, error }).eq('id', avisoId);
    },
  };
}

Deno.serve(async (req) => {
  const h = cors(req.headers.get('Origin'));
  if (req.method === 'OPTIONS') return new Response(null, { headers: h });
  if (req.method !== 'POST') return new Response('Método no permitido', { status: 405, headers: h });

  let token = '';
  try {
    token = String((await req.json())?.token ?? '');
  } catch {
    // cuerpo inválido: se trata como reserva no encontrada
  }

  const resultado = await procesar(token, dependencias()).catch((e) => ({ estado: 'error' as const, mensaje: String(e) }));
  if (resultado.estado === 'error') console.error('enviar-confirmacion:', resultado.mensaje);

  // Al navegador solo se le dice qué pasó, sin detalles internos.
  const cuerpo = resultado.estado === 'error' ? { estado: 'error' } : resultado;
  const status = resultado.estado === 'no_encontrada' ? 404 : resultado.estado === 'error' ? 502 : 200;
  return new Response(JSON.stringify(cuerpo), { status, headers: { ...h, 'Content-Type': 'application/json' } });
});
