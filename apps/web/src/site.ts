/** Dirección pública de la web, para links completos (Google, WhatsApp). Se define al publicar. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://charlyg2.github.io/pidohora').replace(/\/$/, '');
export const SITE_NAME = 'PidoHora';
export const SITE_DESCRIPTION = 'Reserva tu hora en barberías, peluquerías, uñas, spa, salud y más, cerca de ti.';

/**
 * Mientras la web muestre negocios de ejemplo (mockup), Google no debe guardarla: todas las páginas
 * llevan "noindex". Cuando haya negocios reales se publica con NEXT_PUBLIC_ALLOW_INDEXING=1.
 */
export const ALLOW_INDEXING = process.env.NEXT_PUBLIC_ALLOW_INDEXING === '1';
