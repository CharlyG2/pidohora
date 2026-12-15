import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getBusiness, getSource } from '../../../lib/data';
import BookingRoute from './booking-route';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export async function generateStaticParams() {
  const { businesses } = await getSource();
  return businesses.map((b) => ({ slug: b.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const b = await getBusiness((await params).slug);
  // La página de reserva no se muestra en Google: la que se indexa es la del negocio.
  return { title: b ? `Reservar en ${b.name}` : 'Reservar', robots: { index: false, follow: true } };
}

export default async function Page({ params }: Props) {
  const b = await getBusiness((await params).slug);
  if (!b) notFound();
  // Días y horas libres dependen de la fecha y hora de quien reserva: se calculan en el navegador.
  return (
    <Suspense fallback={<div className="container page" aria-busy="true" />}>
      <BookingRoute id={b.id} />
    </Suspense>
  );
}
