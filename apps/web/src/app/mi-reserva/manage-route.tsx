'use client';

import { useEffect, useState } from 'react';
import ManageBooking from '../../views/ManageBooking';

export default function ManageRoute() {
  // El código del link está en la parte "#" de la dirección: solo existe en el navegador.
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setToken(decodeURIComponent(window.location.hash.replace(/^#/, '')).trim());
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  return token === null ? <div className="container page" aria-busy="true" /> : <ManageBooking key={token} token={token} />;
}
