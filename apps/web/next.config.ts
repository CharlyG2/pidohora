import type { NextConfig } from 'next';

// STATIC_EXPORT=1 genera una copia 100 % estática (carpeta out/) para GitHub Pages, bajo BASE_PATH
// (por ejemplo /pidohora). Sin esa variable se construye la versión normal de Next.js (Vercel, ADR 0003).
const isStatic = process.env.STATIC_EXPORT === '1';
const basePath = process.env.BASE_PATH?.replace(/\/$/, '') || undefined;

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
];

const config: NextConfig = {
  // Los paquetes del monorepo se usan como código TypeScript directo.
  transpilePackages: ['@pidohora/core', '@pidohora/tokens'],
  poweredByHeader: false,
  // Para armar links completos (por ejemplo el link de gestión de una reserva) bajo GitHub Pages.
  env: { NEXT_PUBLIC_BASE_PATH: basePath ?? '' },
  trailingSlash: true,
  reactStrictMode: true,
  ...(isStatic
    ? { output: 'export', basePath, images: { unoptimized: true } }
    : { headers: async () => [{ source: '/:path*', headers: securityHeaders }] }),
};

export default config;
