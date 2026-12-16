import type { Metadata } from 'next';
import { Suspense } from 'react';
import LoginRoute from './login-route';

export const metadata: Metadata = { title: 'Iniciar sesión', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <Suspense fallback={<div className="container page" aria-busy="true" />}>
      <LoginRoute />
    </Suspense>
  );
}
