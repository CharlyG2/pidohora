import type { Metadata } from 'next';
import ManageRoute from './manage-route';

// Página del link de gestión de una reserva (E2-3). El código va después de "#" y se lee en el navegador.
export const metadata: Metadata = { title: 'Tu reserva', robots: { index: false, follow: false } };

export default function Page() {
  return <ManageRoute />;
}
