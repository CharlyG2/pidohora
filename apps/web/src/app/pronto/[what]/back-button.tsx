'use client';

import { useRouter } from 'next/navigation';
import { Button } from '../../../ds';
import { canGoBack } from '../../../state';

/** Vuelve a la página anterior; si se llegó directo por un link, va al inicio. */
export default function BackButton() {
  const router = useRouter();
  const back = () => {
    if (canGoBack()) router.back();
    else router.push('/');
  };
  return (
    <Button icon="back" onClick={back}>
      Volver
    </Button>
  );
}
