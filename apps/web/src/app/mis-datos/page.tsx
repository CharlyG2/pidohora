import type { Metadata } from 'next';
import MyDataRoute from './my-data-route';

export const metadata: Metadata = { title: 'Mis datos', robots: { index: false, follow: false } };

export default function Page() {
  return <MyDataRoute />;
}
