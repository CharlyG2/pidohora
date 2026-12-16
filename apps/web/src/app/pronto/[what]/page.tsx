import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ButtonLink } from '../../../ds';
import { Icon, type IconName } from '../../../icons';
import BackButton from './back-button';

// Pantallas "próximamente": a donde llevan los botones de lo que todavía no existe en la web
// (Modo Business, app para el celular, cuentas de clientes), en vez de mandar a la app antigua.
const PAGES = {
  negocios: {
    icon: 'store',
    kicker: 'PidoHora para negocios',
    title: 'El Modo Business llega pronto',
    text: 'Estamos construyendo la agenda para negocios: reservas, calendario por profesional, servicios, horarios y equipo. Llegará a esta misma web, sin descargar nada.',
  },
  // Texto provisional (lo define Charles). Se reemplaza por la pantalla de iniciar sesión en el PR de cuenta (M-2).
  cuenta: {
    icon: 'user',
    kicker: 'Tu cuenta en PidoHora',
    title: 'Iniciar sesión llega pronto',
    text: 'Muy pronto podrás entrar con tu correo para ver y repetir tus reservas. Mientras tanto, puedes reservar sin crear una cuenta.',
  },
  app: {
    icon: 'phone',
    kicker: 'App de PidoHora',
    title: 'La app llega pronto',
    text: 'Mientras tanto, puedes reservar desde esta web en tu celular o en tu computador: funciona igual que una app.',
  },
} satisfies Record<string, { icon: IconName; kicker: string; title: string; text: string }>;

type What = keyof typeof PAGES;
type Props = { params: Promise<{ what: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(PAGES).map((what) => ({ what }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = PAGES[(await params).what as What];
  return { title: page?.title ?? 'Muy pronto', robots: { index: false, follow: false } };
}

export default async function Page({ params }: Props) {
  const page = PAGES[(await params).what as What];
  if (!page) notFound();
  return (
    <div className="container page narrow">
      <section className="soon-page card">
        <span className="soon-icon" aria-hidden="true">
          <Icon name={page.icon} size={30} />
        </span>
        <p className="eyebrow">{page.kicker}</p>
        <h1 className="h1">{page.title}</h1>
        <p className="muted soon-text">{page.text}</p>
        <div className="row center">
          <BackButton />
          <ButtonLink variant="outline" href="/buscar/" icon="search">
            Buscar una hora
          </ButtonLink>
        </div>
      </section>
    </div>
  );
}
