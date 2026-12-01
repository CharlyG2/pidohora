import type { Metadata } from 'next';
import Pricing from '../../views/Pricing';

export const metadata: Metadata = {
  title: 'Precios',
  description: 'La agenda es gratis. Pagas solo los WhatsApp que se envían, con el costo de Meta y el margen de PidoHora a la vista. Sin mensualidad.',
};

export default function Page() {
  return <Pricing />;
}
