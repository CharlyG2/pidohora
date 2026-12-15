import { categoryOf, type Business } from '@pidohora/core/data';
import { SITE_URL } from '../site';

const SCHEMA_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SCHEMA_TYPE: Partial<Record<Business['category'], string>> = {
  barberia: 'BarberShop',
  peluqueria: 'HairSalon',
  unas: 'NailSalon',
  estetica: 'BeautySalon',
  masajes: 'DaySpa',
  salud: 'MedicalBusiness',
  deporte: 'SportsActivityLocation',
};

function hhmm(h: number) {
  const hours = Math.floor(h);
  const min = Math.round((h - hours) * 60);
  return `${String(hours).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

/** Ficha del negocio en el formato que entiende Google (schema.org). Solo datos públicos y reales. */
export function businessJsonLd(b: Business) {
  const data: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': SCHEMA_TYPE[b.category] ?? 'LocalBusiness',
    name: b.name,
    description: b.description || undefined,
    url: `${SITE_URL}/negocio/${b.id}/`,
    telephone: b.phone || undefined,
    address: {
      '@type': 'PostalAddress',
      streetAddress: b.address || undefined,
      addressLocality: b.comuna || undefined,
      addressCountry: 'CL',
    },
    geo: b.lat != null && b.lng != null ? { '@type': 'GeoCoordinates', latitude: b.lat, longitude: b.lng } : undefined,
    openingHoursSpecification: Object.entries(b.hours).flatMap(([d, h]) =>
      h ? [{ '@type': 'OpeningHoursSpecification', dayOfWeek: SCHEMA_DAYS[Number(d)], opens: hhmm(h.open), closes: hhmm(h.close) }] : [],
    ),
    makesOffer: b.services.map((s) => ({
      '@type': 'Offer',
      priceCurrency: 'CLP',
      price: s.price,
      itemOffered: { '@type': 'Service', name: s.name },
    })),
    keywords: categoryOf(b.category).label,
  };
  // Solo se publica la nota si viene de reseñas reales (reviewsCount > 0).
  if (b.reviewsCount > 0) {
    data.aggregateRating = { '@type': 'AggregateRating', ratingValue: b.rating, reviewCount: b.reviewsCount };
  }
  return data;
}

/** Texto seguro para meter dentro de <script>: evita que un nombre con "</script>" rompa la página. */
export function jsonLdScript(data: unknown) {
  return JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}
