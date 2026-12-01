'use client';

import Link from 'next/link';
import { categoryOf } from '@pidohora/core/data';
import { formatDistance } from '@pidohora/core/location';
import { formatCLP, formatDuration } from '@pidohora/core/utils';
import { Icon } from '../icons';
import { href, promos, useBusiness, useBusinesses, useDistance, useToday } from '../state';
import { ButtonLink } from '../ds';
import { BusinessCard, Empty, minPrice, Photo, Rating } from '../ui';

const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const ORDER = [1, 2, 3, 4, 5, 6, 0];

export default function BusinessPage({ id }: { id: string }) {
  const b = useBusiness(id);
  const businesses = useBusinesses();
  const now = useToday();
  const distance = useDistance();
  if (!b) {
    return (
      <div className="container page">
        <Empty
          title="No encontramos este negocio"
          text="Puede que el link esté mal escrito o que el negocio ya no esté en PidoHora."
          action={
            <Link className="btn" href={href({ name: 'home' })}>
              Volver al inicio
            </Link>
          }
        />
      </div>
    );
  }
  const km = distance(b);
  const promo = promos[b.id];
  const today = now ? now.getDay() : -1;
  const similar = businesses.filter((x) => x.id !== b.id && x.category === b.category).concat(businesses.filter((x) => x.id !== b.id && x.category !== b.category)).slice(0, 4);

  return (
    <div className="container page">
      <nav className="crumbs small" aria-label="Ruta">
        <Link href={href({ name: 'home' })}>Inicio</Link>
        <Icon name="chevron" size={14} />
        <Link href={href({ name: 'search', q: '', cat: b.category })}>{categoryOf(b.category).label}</Link>
        <Icon name="chevron" size={14} />
        <span>{b.name}</span>
      </nav>

      <div className="gallery">
        <Photo b={b} className="g-main" />
        <Photo b={b} variant={1} className="g-side" />
        <Photo b={b} variant={3} className="g-side" />
      </div>

      <div className="biz-layout">
        <div className="biz-main">
          <header className="biz-head">
            <p className="bcard-cat">{categoryOf(b.category).label}</p>
            <h1 className="h1">{b.name}</h1>
            <div className="bcard-meta">
              <Rating b={b} />
              <span className="dot">·</span>
              <span className="muted">
                <Icon name="pin" size={15} /> {b.address}
              </span>
              {Number.isFinite(km) && (
                <>
                  <span className="dot">·</span>
                  <span className="near">{formatDistance(km)}</span>
                </>
              )}
            </div>
            <p className="biz-desc">{b.description}</p>
            {promo && (
              <p className="promo-line big">
                <Icon name="tag" size={17} /> {promo.title}
              </p>
            )}
          </header>

          <section className="biz-section" aria-labelledby="servicios">
            <h2 id="servicios" className="h2">
              Servicios
            </h2>
            <ul className="service-list">
              {b.services.map((s) => (
                <li key={s.id} className="service">
                  <div>
                    <p className="service-name">{s.name}</p>
                    <p className="muted small">
                      <Icon name="clock" size={14} /> {formatDuration(s.durationMin)}
                    </p>
                  </div>
                  <b className="service-price">{formatCLP(s.price)}</b>
                  <ButtonLink size="sm" href={href({ name: 'book', id: b.id, service: s.id })} aria-label={`Reservar ${s.name}`}>
                    Reservar
                  </ButtonLink>
                </li>
              ))}
            </ul>
          </section>

          <section className="biz-section" aria-labelledby="equipo">
            <h2 id="equipo" className="h2">
              Equipo
            </h2>
            <div className="team">
              {b.professionals.map((p) => (
                <div key={p.id} className="pro">
                  <span className="avatar" style={{ background: p.color }}>
                    {p.name[0]}
                  </span>
                  <p className="service-name">{p.name}</p>
                  <p className="muted small">{p.role}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="biz-section" aria-labelledby="resenas">
            <h2 id="resenas" className="h2">
              Reseñas <span className="muted">({b.reviewsCount})</span>
            </h2>
            {b.reviews.length === 0 && b.reviewsCount === 0 && <p className="muted">Aún no tiene reseñas. Aparecerán aquí a medida que sus clientes reserven por PidoHora.</p>}
            {b.reviews.length === 0 && b.reviewsCount > 0 && <p className="muted">Calificación {b.rating.toString().replace('.', ',')} de 5 según {b.reviewsCount} clientes. Los comentarios aparecerán aquí a medida que reserven por PidoHora.</p>}
            <div className="reviews">
              {b.reviews.map((r, i) => (
                <article key={i} className="review card">
                  <div className="review-head">
                    <span className="avatar sm">{r.author[0]}</span>
                    <b>{r.author}</b>
                    <span className="stars" aria-label={`${r.rating} de 5 estrellas`}>
                      {Array.from({ length: 5 }, (_, k) => (
                        <Icon key={k} name="star" size={14} strokeWidth={0} fill={k < r.rating ? 'currentColor' : 'var(--borde)'} />
                      ))}
                    </span>
                    <span className="muted small">hace {r.daysAgo} {r.daysAgo === 1 ? 'día' : 'días'}</span>
                  </div>
                  <p>{r.text}</p>
                </article>
              ))}
            </div>
          </section>
        </div>

        <aside className="biz-side">
          <div className="card sticky">
            <ButtonLink full icon="calendar" href={href({ name: 'book', id: b.id })}>
              Reservar hora
            </ButtonLink>
            <p className="muted small center">Eliges servicio, profesional, día y hora en un minuto.</p>
            <h3 className="h3 side-title">Horario</h3>
            <ul className="hours">
              {ORDER.map((d) => {
                const h = b.hours[d];
                return (
                  <li key={d} className={d === today ? 'today' : ''}>
                    <span>{DAY_NAMES[d]}</span>
                    <span className={h ? '' : 'muted'}>{h ? `${String(h.open).padStart(2, '0')}:00 – ${String(h.close).padStart(2, '0')}:00` : 'Cerrado'}</span>
                  </li>
                );
              })}
            </ul>
            <h3 className="h3 side-title">Ubicación</h3>
            <div className="map" role="img" aria-label={`Mapa de ${b.address}`}>
              <span className="map-pin">
                <Icon name="pin" size={26} />
              </span>
            </div>
            <p className="small">{b.address}</p>
            {b.phone && (
              <a className="link small" href={`https://wa.me/${b.phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer">
                WhatsApp {b.phone}
              </a>
            )}
            <a className="link small" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.address)}`} target="_blank" rel="noreferrer">
              Cómo llegar
            </a>
          </div>
        </aside>
      </div>

      <section className="section">
        <h2 className="h2">Otros lugares que te pueden gustar</h2>
        <div className="grid-cards four">
          {similar.map((x) => (
            <BusinessCard key={x.id} b={x} compact />
          ))}
        </div>
      </section>

      <div className="mobile-cta">
        <div>
          <b>{b.name}</b>
          {b.services.length > 0 && <p className="muted small">Desde {formatCLP(minPrice(b))}</p>}
        </div>
        <ButtonLink href={href({ name: 'book', id: b.id })}>Reservar</ButtonLink>
      </div>
    </div>
  );
}
