'use client';

import { useEffect, useState } from 'react';
import MyBookings from '../../views/MyBookings';

export default function MineRoute() {
  // Las horas dependen de la sesión guardada en este navegador: se cargan recién cuando la página despierta en él.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready ? <MyBookings /> : <div className="container page" aria-busy="true" />;
}
