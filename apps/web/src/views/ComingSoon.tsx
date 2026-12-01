'use client';

// Pantalla "Llega pronto": reemplaza los botones que antes llevaban a la demo de la app en pausa
// (Expo, /app). Mientras no existan el Modo Business ni la app para el celular, la web lo dice claro
// y deja que la persona deje su contacto o siga navegando.
//
// Versión de prueba: el formulario no envía ni guarda nada todavía. Cuando exista el backend real
// (Etapa 2), este envío pasa a una tabla de interesados en Supabase.

import { useState, type FormEvent } from 'react';
import { Alert, Button, ButtonLink, Card, Field } from '../ds';
import { Icon, type IconName } from '../icons';
import { href } from '../state';

export type ComingSoonKind = 'business' | 'app';

const COPY: Record<ComingSoonKind, { icon: IconName; kicker: string; title: string; text: string; who: string; whoHint: string; back: { label: string; href: string } }> = {
  business: {
    icon: 'store',
    kicker: 'Modo Business',
    title: 'Tu agenda en PidoHora llega pronto',
    text: 'Estamos terminando el Modo Business: tu agenda, tus servicios y tu link para recibir reservas. Déjanos tu contacto y te avisamos apenas puedas crear tu cuenta.',
    who: 'Nombre de tu negocio',
    whoHint: 'Por ejemplo: Barbería El Corte',
    back: { label: 'Ver cómo funciona', href: href({ name: 'pro' }) },
  },
  app: {
    icon: 'phone',
    kicker: 'App para el celular',
    title: 'La app de PidoHora llega pronto',
    text: 'Mientras tanto puedes buscar y reservar tu hora desde esta misma web, en el celular o el computador. Si quieres, te avisamos cuando la app esté lista.',
    who: 'Tu nombre',
    whoHint: '',
    back: { label: 'Reservar desde la web', href: href({ name: 'search', q: '', cat: '' }) },
  },
};

const looksLikeContact = (v: string) => /^\S+@\S+\.\S+$/.test(v) || /^\+?[0-9 ]{8,16}$/.test(v);

export default function ComingSoon({ kind }: { kind: ComingSoonKind }) {
  const c = COPY[kind];
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState(false);

  const nameError = tried && name.trim().length < 2 ? 'Escribe al menos 2 letras.' : undefined;
  const contactError = tried && !looksLikeContact(contact.trim()) ? 'Escribe un correo o un WhatsApp válido.' : undefined;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (name.trim().length < 2 || !looksLikeContact(contact.trim())) return;
    setSent(true);
  };

  return (
    <div className="container page narrow">
      <Card className="soon">
        <span className="empty-icon" aria-hidden="true">
          <Icon name={c.icon} size={30} />
        </span>
        <p className="eyebrow">{c.kicker} · Próximamente</p>
        <h1 className="h1">{c.title}</h1>
        <p className="muted soon-text">{c.text}</p>

        {sent ? (
          <Alert tone="success">
            ¡Gracias, {name.trim()}! Así se verá la confirmación: en la versión real te avisaremos apenas esté listo.
          </Alert>
        ) : (
          <form className="soon-form" onSubmit={submit} noValidate>
            <div className="form-grid">
              <Field label={c.who} hint={c.whoHint || undefined} value={name} onChange={(e) => setName(e.target.value)} error={nameError} autoComplete={kind === 'app' ? 'name' : 'organization'} />
              <Field label="Correo o WhatsApp" hint="Solo para avisarte. Nada de spam." value={contact} onChange={(e) => setContact(e.target.value)} error={contactError} autoComplete="email" />
            </div>
            <Button type="submit" full icon="sparkle">
              Avísame cuando esté listo
            </Button>
          </form>
        )}

        <Alert tone="info">Versión de prueba: por ahora este formulario no envía ni guarda tus datos.</Alert>

        <div className="row center">
          <ButtonLink variant="secondary" href={c.back.href}>
            {c.back.label}
          </ButtonLink>
          <ButtonLink variant="ghost" icon="back" href={href({ name: 'home' })}>
            Volver al inicio
          </ButtonLink>
        </div>
      </Card>
    </div>
  );
}
