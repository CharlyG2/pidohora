import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { cssVariablesText } from '@pidohora/tokens';
import { getSource } from '../lib/data';
import { Shell } from '../shell';
import { ALLOW_INDEXING, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '../site';
import '../styles.css';
import '../motion.css';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL + '/'),
  title: { default: 'PidoHora · Reserva tu hora cerca de ti', template: '%s · PidoHora' },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  robots: ALLOW_INDEXING ? { index: true, follow: true } : { index: false, follow: false },
  openGraph: { siteName: SITE_NAME, locale: 'es_CL', type: 'website' },
  icons: {
    // Ícono de la pestaña: reloj carbón sobre el coral de marca.
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='9' fill='%23FF5A4E'/%3E%3Ccircle cx='16' cy='16' r='8' fill='none' stroke='%231F1F24' stroke-width='3'/%3E%3Cpath d='M16 11v5l3 2' stroke='%231F1F24' stroke-width='3' stroke-linecap='round' fill='none'/%3E%3C/svg%3E",
  },
};

export const viewport: Viewport = { themeColor: '#1F1F24', width: 'device-width', initialScale: 1 };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { businesses, isDemo } = await getSource();
  return (
    <html lang="es">
      <head>
        {/* Colores, sombras y radios desde la misma fuente que la app (@pidohora/tokens). */}
        <style dangerouslySetInnerHTML={{ __html: `:root { ${cssVariablesText()} }` }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>
        <Shell businesses={businesses} isDemo={isDemo}>
          {children}
        </Shell>
      </body>
    </html>
  );
}
