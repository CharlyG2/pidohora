'use client';

import { useSearchParams } from 'next/navigation';
import BookingPage from '../../../views/Booking';

export default function BookingRoute({ id }: { id: string }) {
  const params = useSearchParams();
  const service = params.get('servicio') ?? undefined;
  const pro = params.get('profesional') ?? undefined;
  const again = params.get('repetir') ?? undefined;
  return <BookingPage key={id} id={id} service={service} pro={pro} again={again} />;
}
