'use client';

import { useSearchParams } from 'next/navigation';
import BookingPage from '../../../views/Booking';

export default function BookingRoute({ id }: { id: string }) {
  const service = useSearchParams().get('servicio') ?? undefined;
  return <BookingPage key={id} id={id} service={service} />;
}
