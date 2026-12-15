'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { categories, categoryOf, type Business } from '@pidohora/core/data';
import { formatDistance } from '@pidohora/core/location';
import { softTints } from '@pidohora/tokens';
import { LocationButton } from '../shell';
import { categoryIcon, Icon } from '../icons';
import { href, useBusinesses, useGo, isNear, promoOf, useDistance, usePlace } from '../state';
import { BusinessCard, Photo, Rail, Rating, Section, minPrice } from '../ui';

/** Tarjeta ancha para "Nuevos": foto al lado y el negocio como protagonista (distinta de la de "Cerca de ti"). */
function NewBusinessCard({ b, km }: { b: Business; km: number }) {
  return (
    <Link className="new-card" href={href({ name: 'business', id: b.id })}>
      <Photo b={b} className="new-card-photo">
        <span className="badge new">Nuevo</span>
      </Photo>
      <div className="new-card-body">
        <p className="bcard-cat">{categoryOf(b.category).label}</p>
        <h3 className="h2">{b.name}</h3>
        <p className="muted small">
          {b.comuna}
          {Number.isFinite(km) ? `, ${formatDistance(km)}` : ''}
        </p>
        <Rating b={b} />
        {b.services.length > 0 && (
          <p className="bcard-price">
            Desde <b>{'$' + minPrice(b).toLocaleString('es-CL')}</b>
          </p>
        )}
        <span className="link">Ver horas disponibles</span>
      </div>
    </Link>
  );
}

const POPULAR = ['Corte de pelo', 'Manicure', 'Masaje', 'Limpieza facial', 'Kinesiología', 'Baño de mascota'];

export default function Home() {
  const businesses = useBusinesses();
  const go = useGo();
  const { place, chosen } = usePlace();
  const distance = useDistance();
  const [q, setQ] = useState('');

  // Cada negocio aparece en una sola sección del inicio (brief C11):
  // primero los nuevos, después las ofertas, y "Cerca de ti" con el resto.
  const withDist = businesses.map((b) => ({ b, km: distance(b) }));
  const byDistance = [...withDist].sort((a, b) => a.km - b.km);
  const fresh = byDistance.filter((x) => x.b.isNew);
  const offers = byDistance.filter((x) => !x.b.isNew && promoOf(x.b)).map((x) => x.b);
  const rest = byDistance.filter((x) => !x.b.isNew && !promoOf(x.b));
  const nearSorted = rest.filter((x) => isNear(x.km)).sort((a, b) => b.b.visits - a.b.visits).map((x) => x.b);
  const closest = rest.map((x) => x.b);
  const comunas = Object.entries(
    businesses.reduce<Record<string, number>>((acc, b) => ({ ...acc, [b.comuna]: (acc[b.comuna] ?? 0) + 1 }), {}),
  ).sort((a, b) => b[1] - a[1]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    go({ name: 'search', q: q.trim(), cat: '' });
  };

  return (
    <>
      <section className="hero">
        <div className="container hero-in">
          <p className="hero-kicker">
            <Icon name="sparkle" size={16} /> Reserva en línea las 24 horas
          </p>
          <h1 className="hero-title">
            Reserva tu hora <span>cerca de ti</span>, sin llamar ni esperar.
          </h1>
          <p className="hero-sub">Barberías, peluquerías, uñas, spa, salud, mascotas y más. Eliges el día, la hora y listo.</p>
          <form className="hero-search" onSubmit={submit} role="search">
            <label className="hero-field">
              <Icon name="search" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="¿Qué quieres reservar?" aria-label="¿Qué quieres reservar?" />
            </label>
            <span className="hero-divider" aria-hidden="true" />
            <LocationButton light />
            <button type="submit" className="btn">
              Buscar
            </button>
          </form>
          <div className="hero-popular">
            <span>Lo más buscado:</span>
            {POPULAR.map((p) => (
              <Link key={p} className="chip light" href={href({ name: 'search', q: p, cat: '' })}>
                {p}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="container">
        <Section title="Categorías">
          <div className="cats">
            {categories.map((c, i) => (
              <Link key={c.id} className="cat" href={href({ name: 'search', q: '', cat: c.id })} style={{ background: softTints[i % softTints.length].bg, color: softTints[i % softTints.length].ink }}>
                <Icon name={categoryIcon[c.id] ?? 'store'} size={26} />
                <span>{c.label}</span>
              </Link>
            ))}
          </div>
        </Section>

        {/* Si todos los negocios ya salen en "Nuevos" u "Ofertas", esta sección quedaría vacía: no se muestra. */}
        {rest.length > 0 && (
          <Section
            title={nearSorted.length ? 'Cerca de ti' : `Los más cercanos a ${place.label}`}
            sub={
              chosen
                ? place.source === 'gps'
                  ? `Cerca de ${place.label}, según tu ubicación actual.`
                  : `Cerca de ${place.label}, la comuna que elegiste.`
                : `Cerca de ${place.label}. Elige tu comuna arriba para ver lo que tienes más cerca.`
            }
            action={
              <Link className="link" href={href({ name: 'search', q: '', cat: '' })}>
                Ver todos
              </Link>
            }
          >
            {nearSorted.length === 0 && <p className="note">Aún no hay lugares a menos de 8 km de {place.label}. Te mostramos los más cercanos.</p>}
            <Rail label="lugares cerca">
              {(nearSorted.length ? nearSorted : closest).map((b) => (
                <BusinessCard key={b.id} b={b} />
              ))}
            </Rail>
          </Section>
        )}

        {offers.length > 0 && (
          <Section title="Ofertas de la semana" sub="Descuentos que publican los negocios. Se aplican al reservar.">
            <div className="offers">
              {offers.slice(0, 4).map((b) => (
                <Link key={b.id} className="offer" href={href({ name: 'business', id: b.id })}>
                  <Photo b={b} variant={2} className="offer-photo">
                    <span className="offer-off">{promoOf(b)!.off === 100 ? 'Gratis' : `-${promoOf(b)!.off}%`}</span>
                  </Photo>
                  <div className="offer-body">
                    <p className="h3">{promoOf(b)!.title}</p>
                    <p className="muted small">
                      {b.name} · {b.comuna}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </Section>
        )}

        {fresh.length > 0 && (
          <Section title="Nuevos en PidoHora" sub="Negocios que recién se unieron.">
            <div className="new-cards">
              {fresh.map(({ b, km }) => (
                <NewBusinessCard key={b.id} b={b} km={km} />
              ))}
            </div>
          </Section>
        )}

        <Section title="Explora por comuna">
          <div className="comuna-chips">
            {comunas.map(([c, n]) => (
              <Link key={c} className="chip" href={href({ name: 'search', q: c, cat: '' })}>
                <Icon name="pin" size={15} /> {c} <span className="muted">{n}</span>
              </Link>
            ))}
          </div>
        </Section>

        <section className="promo-band">
          <div className="promo-band-text">
            <p className="eyebrow light">Para negocios</p>
            <h2 className="h1">¿Tienes un negocio? Que tus clientes te encuentren aquí.</h2>
            <p>Quienes entran a PidoHora buscan dónde atenderse cerca de su casa. Suma tu negocio y empieza a recibir sus reservas.</p>
            <div className="row">
              <Link className="btn mint" href={href({ name: 'pro' })}>
                Conoce PidoHora para negocios
              </Link>
            </div>
          </div>
        </section>

        <section className="app-band">
          <span className="app-band-icon">
            <Icon name="phone" size={30} />
          </span>
          <div>
            <h2 className="h2">Lleva tus horas en el bolsillo</h2>
            <p className="muted">La app de PidoHora llega pronto. Mientras tanto, reserva desde esta web en tu celular: funciona igual.</p>
          </div>
          <Link className="btn sec" href={href({ name: 'soon', what: 'app' })}>
            Abrir la app
          </Link>
        </section>
      </div>
    </>
  );
}
