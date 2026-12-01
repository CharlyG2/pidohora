import type { Metadata } from 'next';
import ForBusiness from '../../views/ForBusiness';

export const metadata: Metadata = {
  title: 'Para negocios',
  description: 'Agenda online, recordatorios y reservas para barberías, salones, centros de salud y cualquier negocio con horas.',
};

export default function Page() {
  return <ForBusiness />;
}
