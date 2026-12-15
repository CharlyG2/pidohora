import type { Metadata } from 'next';
import MineRoute from './mine-route';

export const metadata: Metadata = { title: 'Mis horas', robots: { index: false, follow: false } };

export default function Page() {
  return <MineRoute />;
}
