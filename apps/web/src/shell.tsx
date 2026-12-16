'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { Business } from '@pidohora/core/data';
import { ButtonLink } from './ds';
import { Icon } from './icons';
import { BusinessesProvider, href, hydrateState, notePageView, usePlace } from './state';
import { LocationPicker } from './ui';
import { useMotion } from './motion';
import { signOut, useAccount } from './lib/account';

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

/**
 * Menú superior (pedido del 16-12-2026, M-1, M-3 y M-9).
 * - Sin sesión (o con sesión de invitado): logo, "Iniciar sesión" y la acción destacada.
 * - Con cuenta: "Mis horas", "Mis datos" y "Cerrar sesión", y la acción destacada. La entrada a "Mis negocios"
 *   (para cuentas con membresía) se agrega cuando exista el Modo Business (Etapa 3).
 * La búsqueda y la comuna viven en el inicio; "Precios" está en la página para negocios y en el pie.
 * En las páginas para negocios la acción destacada lleva al mismo destino que su botón principal.
 */
function Header({ onHome, forOwners }: { onHome: boolean; forOwners: boolean }) {
  const [menu, setMenu] = useState(false);
  const account = useAccount();
  const router = useRouter();
  const close = () => setMenu(false);
  const logout = async () => {
    close();
    const done = signOut();
    router.push('/');
    await done;
  };
  return (
    <header className={'topbar' + (onHome ? ' on-home' : '')}>
      <div className="container topbar-in">
        <Logo />
        <div className="topbar-spacer" />
        <nav className={'topnav' + (menu ? ' open' : '')} aria-label="Principal">
          {account.status === 'account' ? (
            <>
              <Link href={href({ name: 'mine' })} onClick={close}>
                <Icon name="calendar" size={18} /> Mis horas
              </Link>
              <Link href={href({ name: 'myData' })} onClick={close}>
                <Icon name="user" size={18} /> Mis datos
              </Link>
              <button type="button" className="topnav-btn" onClick={() => void logout()}>
                <Icon name="x" size={18} /> Cerrar sesión
              </button>
            </>
          ) : (
            <Link href={href({ name: 'login' })} onClick={close}>
              <Icon name="user" size={18} /> Iniciar sesión
            </Link>
          )}
          {forOwners ? (
            // Texto provisional: lo define Charles (M-9).
            <ButtonLink size="sm" icon="store" href={href({ name: 'soon', what: 'negocios' })}>
              Empieza gratis
            </ButtonLink>
          ) : (
            <ButtonLink size="sm" icon="store" href={href({ name: 'pro' })}>
              Para negocios
            </ButtonLink>
          )}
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
      <Header onHome={pathname === '/'} forOwners={/^\/(negocios|precios)(\/|$)/.test(pathname)} />
      <main id="contenido" tabIndex={-1}>
        {children}
      </main>
      <Footer isDemo={isDemo} />
    </BusinessesProvider>
  );
}
