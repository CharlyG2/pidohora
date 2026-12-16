'use client';

import { useSearchParams } from 'next/navigation';
import Login from '../../views/Login';

export default function LoginRoute() {
  return <Login back={useSearchParams().get('volver')} />;
}
