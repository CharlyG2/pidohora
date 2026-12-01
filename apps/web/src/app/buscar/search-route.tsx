'use client';

import { useSearchParams } from 'next/navigation';
import SearchPage from '../../views/Search';

export default function SearchRoute() {
  const params = useSearchParams();
  const q = params.get('q') ?? '';
  const cat = params.get('cat') ?? '';
  return <SearchPage key={q + '|' + cat} q={q} cat={cat} />;
}
