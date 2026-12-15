import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { categoryOf } from '@pidohora/core/data';
import { getBusiness, getSource } from '../../../lib/data';
import { businessJsonLd, jsonLdScript } from '../../../lib/seo';
import BusinessPage from '../../../views/Business';

type Props = { params: Promise<{ slug: string }> };

// Cada negocio publicado tiene su página generada de antemano, para que Google la encuentre.
// Por ahora un negocio nuevo aparece en la próxima publicación de la web (ver docs/web-app.md).
export const dynamicParams = false;

export async function generateStaticParams() {
  const { businesses } = await getSource();
  return businesses.map((b) => ({ slug: b.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = await getBusiness((await params).slug);
  if (!b) return { title: 'Negocio no encontrado' };
  const cat = categoryOf(b.category).label;
  const title = `${b.name}, ${cat.toLowerCase()} en ${b.comuna}`;
  const description = (b.description || `${cat} en ${b.comuna}.`).slice(0, 155) + ' Reserva tu hora online en PidoHora.';
  const url = `/negocio/${b.id}/`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title: `${b.name} · PidoHora`, description, url, type: 'website' },
    twitter: { card: 'summary', title: b.name, description },
  };
}

export default async function Page({ params }: Props) {
  const b = await getBusiness((await params).slug);
  if (!b) notFound();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(businessJsonLd(b)) }} />
      <BusinessPage id={b.id} />
    </>
  );
}
