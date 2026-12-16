'use client';

import { useEffect, useState } from 'react';
import ManageBooking from '../../views/ManageBooking';

export default function ManageRoute() {
  // El código del link está en la parte "#" de la dirección: solo existe en el navegador.
  const [token, setToken] = useState<string | null>(null);
  // Los botones del correo (C-1) agregan ?accion=editar o ?accion=cancelar para abrir ese paso.
  const [action, setAction] = useState<'editar' | 'cancelar' | null>(null);
  useEffect(() => {
    const a = new URLSearchParams(window.location.search).get('accion');
    setAction(a === 'editar' || a === 'cancelar' ? a : null);
    const read = () => setToken(decodeURIComponent(window.location.hash.replace(/^#/, '')).trim());
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  return token === null ? <div className="container page" aria-busy="true" /> : <ManageBooking key={token} token={token} action={action} />;
}
