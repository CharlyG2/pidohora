'use client';

// Páginas solo para quien tiene cuenta (M-4, M-6). Sin cuenta (o con una sesión de invitado) lleva a
// iniciar sesión y, al entrar, vuelve a esta misma página.

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { isSigningOut, useAccount, type AccountState } from '../lib/account';

export function RequireAccount({ back, children }: { back: string; children: (a: Extract<AccountState, { status: 'account' }>) => ReactNode }) {
  const account = useAccount();
  const router = useRouter();
  useEffect(() => {
    if ((account.status === 'none' || account.status === 'guest') && !isSigningOut()) router.replace('/entrar/?volver=' + encodeURIComponent(back));
  }, [account.status, back, router]);
  if (account.status !== 'account') return <div className="container page" aria-busy="true" />;
  return <>{children(account)}</>;
}
