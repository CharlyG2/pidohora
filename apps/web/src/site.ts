/** Dirección pública de la web, para links completos (Google, WhatsApp). Se define al publicar. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://charlyg2.github.io/pidohora').replace(/\/$/, '');
export const SITE_NAME = 'PidoHora';
export const SITE_DESCRIPTION = 'Reserva tu hora en barberías, peluquerías, uñas, spa, salud y más, cerca de ti.';

/**
 * Mientras la web muestre negocios de ejemplo (mockup), Google no debe guardarla: todas las páginas
 * llevan "noindex". Cuando haya negocios reales se publica con NEXT_PUBLIC_ALLOW_INDEXING=1.
 */
export const ALLOW_INDEXING = process.env.NEXT_PUBLIC_ALLOW_INDEXING === '1';

/** Supabase (llave pública: la seguridad la ponen las reglas RLS de la base). Sin ellas, la web usa negocios de ejemplo y no reserva. */
export const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';
/** Las reservas funcionan solo si la web está conectada a Supabase. */
export const BOOKINGS_ENABLED = !!(SUPABASE_URL && SUPABASE_KEY);

/** Llave pública del captcha (Cloudflare Turnstile). La secreta vive solo en Supabase. */
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '0x4AAAAAAGwAHfj4pMTHHEYo';

/** Prefijo de publicación (por ejemplo /pidohora en GitHub Pages). */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';
