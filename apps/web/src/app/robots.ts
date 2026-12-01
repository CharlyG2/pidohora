import type { MetadataRoute } from 'next';
import { ALLOW_INDEXING, SITE_URL } from '../site';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  // Mientras sea un mockup se deja entrar a Google para que lea el "noindex" de cada página, sin mapa del sitio.
  if (!ALLOW_INDEXING) return { rules: { userAgent: '*', allow: '/' } };
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/reservar/', '/mis-horas/', '/pronto/'] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
