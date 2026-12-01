import type { Metadata } from 'next';
import ComingSoon from '../../../views/ComingSoon';

export const metadata: Metadata = {
  title: 'Modo Business: llega pronto',
  description: 'El Modo Business de PidoHora está en camino. Deja tu contacto y te avisamos.',
  robots: { index: false, follow: true },
};

export default function Page() {
  return <ComingSoon kind="business" />;
}
