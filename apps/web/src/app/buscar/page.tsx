import type { Metadata } from 'next';
import { Suspense } from 'react';
import SearchRoute from './search-route';

export const metadata: Metadata = { title: 'Buscar lugares', description: 'Busca servicios y negocios cerca de ti y reserva tu hora.' };

export default function Page() {
  // La búsqueda depende de lo que se escribe en la dirección (?q=…): se dibuja en el navegador.
  return (
    <Suspense fallback={<div className="container page" aria-busy="true" />}>
      <SearchRoute />
    </Suspense>
  );
}
