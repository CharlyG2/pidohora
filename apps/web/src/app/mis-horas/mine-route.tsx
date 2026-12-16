'use client';

import MyBookings from '../../views/MyBookings';
import { RequireAccount } from '../../views/RequireAccount';

// "Mis horas" solo con cuenta (M-4): sin cuenta lleva a iniciar sesión y vuelve aquí.
export default function MineRoute() {
  return <RequireAccount back="/mis-horas/">{() => <MyBookings />}</RequireAccount>;
}
