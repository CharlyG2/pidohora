'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import type { Business } from '@pidohora/core/data';
import { ButtonLink } from './ds';
import { Icon } from './icons';
import { BusinessesProvider, href, hydrateState, notePageView, useAppState, useGo, usePlace } from './state';
import { LocationPicker } from './ui';
import { useMotion } from './motion';

export function Logo() {
  return (
    <Link className="logo" href={href({ name: 'home' })} aria-label="PidoHora, inicio">
      <span className="logo-mark" aria-hidden="true">
        <Icon name="clock" size={18} strokeWidth={2.6} />
      </span>
      <span className="logo-text">
        Pido<span>Hora</span>
      </span>
    </Link>
  );
}

export function LocationButton({ light }: { light?: boolean }) {
  const { place, chosen } = usePlace();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={'locbtn' + (light ? ' light' : '')} onClick={() => setOpen(true)} aria-label={`Ubicación: ${place.label}. Cambiar`}>
        <Icon name={place.source === 'gps' ? 'navigation' : 'pin'} size={17} />
        <span className="locbtn-label">
          {chosen ? (
            place.label
          ) : (
            <>
              <span className="locbtn-full">Elige tu comuna</span>
              {/* En celular no cabe completo: se muestra corto en vez de cortado con "…". */}
              <span className="locbtn-short">Tu comuna</span>
            </>
          )}
        </span>
        <Icon name="down" size={16} />
      </button>
      {open && <LocationPicker onClose={() => setOpen(false)} />}
    </>
  );
}

function HeaderSearch() {
  const go = useGo();
  const [q, setQ] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    go({ name: 'search', q: q.trim(), cat: '' });
  };
  return (
    <form className="search header-search" onSubmit={submit} role="search">
      <Icon name="search" size={18} />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca un servicio o negocio" aria-label="Busca un servicio o negocio" />
    </form>
  );
}

function Header({ onHome }: { onHome: boolean }) {
  const { upcoming } = useAppState();
  const [menu, setMenu] = useState(false);
  return (
    <header className={'topbar' + (onHome ? ' on-home' : '')}>
      <div className="container topbar-in">
        <Logo />
        {!onHome && <HeaderSearch />}
        <div className="topbar-spacer" />
        <LocationButton />
        <nav className={'topnav' + (menu ? ' open' : '')} aria-label="Principal">
          <Link href={href({ name: 'mine' })} onClick={() => setMenu(false)}>
            <Icon name="calendar" size={18} /> Mis horas{upcoming > 0 && <span className="count">{upcoming}</span>}
          </Link>
          <Link href={href({ name: 'pro' })} onClick={() => setMenu(false)}>
            <Icon name="store" size={18} /> Para negocios
          </Link>
          <Link href={href({ name: 'pricing' })} onClick={() => setMenu(false)}>
            <Icon name="tag" size={18} /> Precios
          </Link>
          <ButtonLink size="sm" icon="search" href={href({ name: 'search', q: '', cat: '' })}>
            Reservar una hora
          </ButtonLink>
        </nav>
        <button type="button" className="iconbtn menu-btn" aria-label={menu ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={menu} onClick={() => setMenu(!menu)}>
          <Icon name={menu ? 'x' : 'menu'} />
        </button>
      </div>
    </header>
  );
}

function Footer({ isDemo }: { isDemo: boolean }) {
  return (
    <footer className="footer">
      <div className="container footer-in">
        <div className="footer-brand">
          <Logo />
          <p className="muted">Reserva tu hora en barberías, peluquerías, uñas, spa, salud y más, cerca de ti.</p>
        </div>
        <div>
          <p className="eyebrow">Para clientes</p>
          <Link href={href({ name: 'search', q: '', cat: '' })}>Buscar lugares</Link>
          <Link href={href({ name: 'mine' })}>Mis horas</Link>
          <Link href={href({ name: 'soon', what: 'app' })}>App para el celular</Link>
        </div>
        <div>
          <p className="eyebrow">Para negocios</p>
          <Link href={href({ name: 'pro' })}>Cómo funciona</Link>
          <Link href={href({ name: 'pricing' })}>Precios</Link>
          <Link href={href({ name: 'soon', what: 'negocios' })}>Entrar a mi agenda</Link>
        </div>
        <div>
          <p className="eyebrow">PidoHora</p>
          <Link href={href({ name: 'contact' })}>Contacto</Link>
          <Link href={href({ name: 'privacy' })}>Privacidad</Link>
          <Link href={href({ name: 'terms' })}>Términos</Link>
          <span className="muted">Santiago, Chile</span>
        </div>
      </div>
      <div className="container footer-legal muted small">© 2026 PidoHora · Versión de prueba.{isDemo && ' Los negocios son de ejemplo y sus reservas son de prueba.'}</div>
    </footer>
  );
}

/** Marco de todas las páginas: encabezado, contenido y pie. Recibe los negocios desde el servidor. */
export function Shell({ businesses, isDemo, children }: { businesses: Business[]; isDemo: boolean; children: ReactNode }) {
  const pathname = usePathname();
  useEffect(() => hydrateState(), []);
  useEffect(() => notePageView(), [pathname]);
  useMotion(pathname);
  return (
    <BusinessesProvider value={businesses}>
      <button type="button" className="skip" onClick={() => document.getElementById('contenido')?.focus()}>
        Saltar al contenido
      </button>
      <Header onHome={pathname === '/'} />
      <main id="contenido" tabIndex={-1}>
        {children}
      </main>
      <Footer isDemo={isDemo} />
    </BusinessesProvider>
  );
}
