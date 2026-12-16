'use client';

// Mis datos (M-6): nombre, teléfono y comuna. El correo se muestra pero no se cambia aquí.

import { useEffect, useState, type FormEvent } from 'react';
import { COMUNAS } from '@pidohora/core/location';
import { Alert, Button, Card, Field } from '../ds';
import { getProfile, saveProfile, type Profile } from '../lib/account';
import { LiveError } from '../lib/live';
import { phoneLooksOk } from '../slots';

export default function MyData({ userId, email }: { userId: string; email: string }) {
  const [p, setP] = useState<Profile | null>(null);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [working, setWorking] = useState(false);

  useEffect(() => {
    getProfile(userId).then(setP, (e) => setLoadError(e instanceof LiveError ? e.message : 'No pudimos cargar tus datos.'));
  }, [userId]);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!p || working) return;
    setError('');
    setSaved(false);
    if (!phoneLooksOk(p.phone)) return setError('Revisa el teléfono. Ejemplo: 9 1234 5678.');
    setWorking(true);
    try {
      // Mismo formato que la base guarda en las reservas (+569…), para que el teléfono no quede duplicado.
      const digits = p.phone.replace(/\D/g, '');
      const phone = !digits ? '' : /^[29]\d{8}$/.test(digits) ? '+56' + digits : '+' + digits;
      await saveProfile(userId, { ...p, phone });
      setP({ ...p, phone });
      setSaved(true);
    } catch (err) {
      setError(err instanceof LiveError ? err.message : 'No pudimos guardar tus datos.');
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="container page narrow">
      <h1 className="h1">Mis datos</h1>
      {loadError ? (
        <Alert tone="danger">{loadError}</Alert>
      ) : !p ? (
        <p className="muted" aria-busy="true">
          Cargando tus datos…
        </p>
      ) : (
        <Card>
          <form onSubmit={save} noValidate className="login-form">
            <Field label="Correo" value={email} readOnly disabled hint="Con este correo entras a tu cuenta. Por ahora no se puede cambiar aquí." />
            <Field label="Nombre" autoComplete="name" value={p.fullName} maxLength={120} onChange={(e) => setP({ ...p, fullName: e.target.value })} />
            <Field label="Teléfono" autoComplete="tel" inputMode="tel" placeholder="9 1234 5678" value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} />
            <div className="field">
              <label htmlFor="md-comuna">Comuna</label>
              <select id="md-comuna" value={p.comuna} onChange={(e) => setP({ ...p, comuna: e.target.value })}>
                <option value="">Sin elegir</option>
                {COMUNAS.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            {error && <Alert tone="danger">{error}</Alert>}
            {saved && <Alert tone="success">Guardamos tus datos.</Alert>}
            <Button type="submit" disabled={working} aria-busy={working}>
              {working ? 'Guardando…' : 'Guardar'}
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
