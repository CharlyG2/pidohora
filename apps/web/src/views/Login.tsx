'use client';

// Iniciar sesión o crear cuenta (M-2): correo → código de 6 dígitos → listo. Sin contraseña.
// Textos provisionales: los define Charles.

import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Alert, Button, Card, Field } from '../ds';
import { requestCode, safeReturn, useAccount, verifyCode, type CodeMode } from '../lib/account';
import { LiveError } from '../lib/live';
import { BOOKINGS_ENABLED } from '../site';
import { emailLooksOk } from '../slots';
import { Turnstile } from '../turnstile';

/** Correo que la pantalla de reserva deja listo para "Crea tu cuenta" (M-8). Nunca va en la dirección web. */
export const PREFILL_KEY = 'pidohora-entrar-correo';

export default function Login({ back }: { back: string | null }) {
  const router = useRouter();
  const account = useAccount();
  const target = safeReturn(back);
  const [email, setEmail] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [mode, setMode] = useState<CodeMode>('signin');
  const [code, setCode] = useState('');
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [captchaKey, setCaptchaKey] = useState(0);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [tried, setTried] = useState(false);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(PREFILL_KEY);
      if (saved) setEmail(saved);
    } catch {
      // sin sessionStorage: se escribe a mano
    }
  }, []);

  // Con la cuenta ya abierta no hay nada que hacer aquí.
  useEffect(() => {
    if (account.status === 'account') router.replace(target);
  }, [account.status, router, target]);

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    setTried(true);
    setError('');
    if (!emailLooksOk(email) || !captcha || working) return;
    setWorking(true);
    try {
      setMode(await requestCode(email, captcha));
      setStep('code');
      setCode('');
    } catch (err) {
      setError(err instanceof LiveError ? err.message : 'No pudimos enviarte el código. Intenta de nuevo.');
    } finally {
      // El captcha es de un solo uso: para reenviar se pide otro.
      setCaptcha(null);
      setCaptchaKey((k) => k + 1);
      setWorking(false);
    }
  };

  const check = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (working) return;
    setWorking(true);
    try {
      await verifyCode(email, code, mode);
      try {
        sessionStorage.removeItem(PREFILL_KEY);
      } catch {
        // nada
      }
      router.replace(target);
    } catch (err) {
      setError(err instanceof LiveError ? err.message : 'No pudimos revisar el código. Intenta de nuevo.');
      setWorking(false);
    }
  };

  if (!BOOKINGS_ENABLED) {
    return (
      <div className="container page narrow">
        <Alert>Las cuentas todavía no están activas en esta versión de la web.</Alert>
      </div>
    );
  }

  return (
    <div className="container page narrow">
      <Card className="login-card">
        <h1 className="h1">{step === 'email' ? 'Inicia sesión o crea tu cuenta' : 'Revisa tu correo'}</h1>
        {step === 'email' ? (
          <form onSubmit={send} noValidate className="login-form">
            <p className="muted">Te enviaremos un código de 6 números. No necesitas contraseña.</p>
            <Field
              label="Correo"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="tu@correo.cl"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={tried && !emailLooksOk(email) ? 'Revisa tu correo.' : undefined}
            />
            <div className="captcha-wrap">
              <Turnstile key={captchaKey} onToken={setCaptcha} onError={() => setError('No pudimos cargar la verificación. Recarga la página.')} />
              {tried && !captcha && !error && <span className="help err">Marca la casilla "No soy un robot".</span>}
            </div>
            {error && <Alert tone="danger">{error}</Alert>}
            <Button type="submit" full disabled={working} aria-busy={working}>
              {working ? 'Enviando…' : 'Enviar código'}
            </Button>
          </form>
        ) : (
          <form onSubmit={check} noValidate className="login-form">
            <p className="muted">
              Enviamos un código de 6 números a <b>{email.trim().toLowerCase()}</b>. Vence en unos minutos y sirve una sola vez.
            </p>
            <Field
              label="Código"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              pattern="[0-9]*"
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="otp-input"
            />
            {error && <Alert tone="danger">{error}</Alert>}
            <Button type="submit" full disabled={working || code.length !== 6} aria-busy={working}>
              {working ? 'Revisando…' : 'Entrar'}
            </Button>
            <div className="row center">
              <button type="button" className="link" onClick={() => (setStep('email'), setError(''), setTried(false))}>
                Usar otro correo o pedir un código nuevo
              </button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}
