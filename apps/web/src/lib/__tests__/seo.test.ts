import { describe, expect, it } from 'vitest';
import { seedBusinesses } from '@pidohora/core/data';
import { businessJsonLd, jsonLdScript } from '../seo';

describe('Ficha para buscadores', () => {
  it('no se puede salir del <script> con un nombre malicioso', () => {
    const text = jsonLdScript({ name: '</script><script>alert(1)</script>' });
    expect(text).not.toContain('<');
    expect(text).not.toContain('>');
    expect(JSON.parse(text).name).toBe('</script><script>alert(1)</script>');
  });

  it('solo publica la nota cuando hay reseñas', () => {
    const b = seedBusinesses[0];
    expect(businessJsonLd({ ...b, reviewsCount: 0 }).aggregateRating).toBeUndefined();
    expect(businessJsonLd(b).aggregateRating).toBeDefined();
  });

  it('incluye horario, dirección y precios en pesos', () => {
    const ld = businessJsonLd(seedBusinesses[0]) as Record<string, any>;
    expect(ld.address.addressCountry).toBe('CL');
    expect(ld.openingHoursSpecification.length).toBeGreaterThan(0);
    expect(ld.makesOffer[0].priceCurrency).toBe('CLP');
  });
});
