'use client';

import MyData from '../../views/MyData';
import { RequireAccount } from '../../views/RequireAccount';

export default function MyDataRoute() {
  return <RequireAccount back="/mis-datos/">{(a) => <MyData userId={a.userId} email={a.email} />}</RequireAccount>;
}
