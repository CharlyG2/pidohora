import type { MetadataRoute } from 'next';
import { getSource } from '../lib/data';
import { SITE_URL } from '../site';

export const dynamic = 'force-static';

/** Lista de páginas para Google: inicio, búsqueda, para negocios, precios y la ficha de cada negocio. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { businesses } = await getSource();
  return [
    { url: `${SITE_URL}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/buscar/`, changeFrequency: 'daily', priority: 0.6 },
    { url: `${SITE_URL}/negocios/`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/precios/`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/contacto/`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITE_URL}/privacidad/`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${SITE_URL}/terminos/`, changeFrequency: 'yearly', priority: 0.2 },
    ...businesses.map((b) => ({ url: `${SITE_URL}/negocio/${b.id}/`, changeFrequency: 'weekly' as const, priority: 0.8 })),
  ];
}
