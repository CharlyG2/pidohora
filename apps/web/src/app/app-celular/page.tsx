import type { Metadata } from 'next';
import ComingSoon from '../../views/ComingSoon';

export const metadata: Metadata = {
  title: 'App para el celular: llega pronto',
  description: 'La app de PidoHora está en camino. Mientras tanto, reserva desde la web.',
  robots: { index: false, follow: true },
};

export default function Page() {
  return <ComingSoon kind="app" />;
}
