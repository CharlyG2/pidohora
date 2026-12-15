'use client';

// Captcha "no soy un robot" de Cloudflare Turnstile. Entrega un código de un solo uso que Supabase
// revisa antes de abrir una sesión de invitado. Para pedir otro código, cambia la prop `key`.

import { useEffect, useRef } from 'react';
import { TURNSTILE_SITE_KEY } from './site';

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let loading: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true;
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile')));
    s.onerror = () => {
      loading = null;
      reject(new Error('turnstile'));
    };
    document.head.appendChild(s);
  });
  return loading;
}

export function Turnstile({ onToken, onError }: { onToken: (token: string | null) => void; onError?: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  // Las funciones cambian en cada dibujo: se guardan en una referencia para no volver a crear el captcha.
  const cb = useRef({ onToken, onError });
  cb.current = { onToken, onError };

  useEffect(() => {
    let id: string | null = null;
    let alive = true;
    loadTurnstile()
      .then((t) => {
        if (!alive || !box.current) return;
        id = t.render(box.current, {
          sitekey: TURNSTILE_SITE_KEY,
          language: 'es',
          // La web es siempre clara: sin esto, el captcha sale oscuro si el computador usa modo oscuro.
          theme: 'light',
          callback: (token: string) => cb.current.onToken(token),
          'expired-callback': () => cb.current.onToken(null),
          'error-callback': () => {
            cb.current.onToken(null);
            cb.current.onError?.();
          },
        });
      })
      .catch(() => alive && cb.current.onError?.());
    return () => {
      alive = false;
      if (id && window.turnstile) window.turnstile.remove(id);
    };
  }, []);

  return <div ref={box} className="captcha" />;
}
