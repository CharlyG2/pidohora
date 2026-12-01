/** Dirección pública de la web, para links completos (Google, WhatsApp). Se define al publicar. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://charlyg2.github.io/pidohora').replace(/\/$/, '');
/**
 * ¿Puede Google guardar la web en sus resultados? Mientras sea un mockup con negocios de ejemplo, NO.
 * Al lanzar con negocios reales se activa con NEXT_PUBLIC_ALLOW_INDEXING=1 al publicar.
 */
export const ALLOW_INDEXING = process.env.NEXT_PUBLIC_ALLOW_INDEXING === '1';
export const SITE_NAME = 'PidoHora';
export const SITE_DESCRIPTION = 'Reserva tu hora en barberías, peluquerías, uñas, spa, salud y más, cerca de ti.';
