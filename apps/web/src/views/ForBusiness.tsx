'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { href } from '../state';
import { ButtonLink } from '../ds';
import { Icon, type IconName } from '../icons';
import { formatCLP } from '@pidohora/core/utils';
import { MIN_PACK, ONLINE_DEPOSIT_FEE, PIDOHORA_MARGIN, formatCLPDecimal, formatPercent, packReceipt, pricePerMessage } from '@pidohora/core/pricing';

const PER_MESSAGE = formatCLPDecimal(pricePerMessage());
const DEPOSIT_FEE = formatPercent(ONLINE_DEPOSIT_FEE);

const FEATURES: [IconName, string, string][] = [
  ['calendar', 'Agenda online 24/7', 'Tus clientes reservan solos, de día o de noche. Cada profesional con su color y su horario.'],
  ['whatsapp', 'Recordatorios por WhatsApp', `Avisamos 24 horas antes y bajan las inasistencias. Pagas solo los que se envían: unos ${PER_MESSAGE} cada uno.`],
  ['check', 'Avisos por correo y calendario gratis', 'Cada cliente recibe la confirmación y el recordatorio por correo, y la hora queda en su calendario. Incluido, sin costo.'],
  ['card', 'Cobra un abono al reservar', `El pago llega a tu cuenta. Pagas la comisión del medio de pago a costo y un ${DEPOSIT_FEE} a PidoHora. También puedes cobrar en el local.`],
  ['pin', 'Clientes que están cerca', 'Apareces gratis en "Cerca de ti" para quienes viven o están en tu zona.'],
  ['tag', 'Promociones', 'Crea ofertas y envíalas por correo, gratis. Por WhatsApp son opcionales y se cobran aparte.'],
];

const STEPS = [
  ['Crea tu cuenta', 'Nombre, rubro y comuna. Toma 3 minutos.'],
  ['Agrega servicios y horario', 'Partimos con servicios típicos de tu rubro para que solo ajustes precios.'],
  ['Comparte tu link', 'Pon el link de tu página de reservas en Instagram y WhatsApp, y empiezan a llegar reservas.'],
];

export default function ForBusiness() {
  useEffect(() => {
    if (location.hash.includes('planes')) document.getElementById('planes')?.scrollIntoView();
  }, []);
  return (
    <>
      <section className="hero pro-hero">
        <div className="container pro-hero-in">
          <div>
            <p className="hero-kicker">
              <Icon name="store" size={16} /> PidoHora para negocios
            </p>
            <h1 className="hero-title">
              Llena tu agenda <span>sin contestar mensajes</span>.
            </h1>
            <p className="hero-sub">Reservas online, recordatorios por WhatsApp y pagos en un solo lugar. Para barberías, salones, centros de salud, spa y cualquier negocio con horas.</p>
            <div className="row">
              <Link className="btn mint" href={href({ name: 'soon', what: 'negocios' })}>
                Empieza gratis
              </Link>
              <Link className="btn ghost-light" href={href({ name: 'pricing' })}>
                Ver precios
              </Link>
            </div>
            <p className="hero-note">Sin mensualidad ni contrato.</p>
          </div>
          <div className="pro-mock" aria-hidden="true">
            <div className="pro-mock-head">
              <b>Hoy · martes 3</b>
              <span className="badge ok">8 reservas</span>
            </div>
            {[
              ['10:00', 'Felipe Muñoz', 'Corte de pelo', '#3B82F6'],
              ['10:30', 'Diego Rojas', 'Corte + barba', '#EC4899'],
              ['11:15', 'Tomás Vidal', 'Degradado', '#F97316'],
              ['12:00', 'Benjamín Soto', 'Barba', '#3B82F6'],
            ].map(([t, n, s, c]) => (
              <div key={t} className="pro-mock-row" style={{ borderLeftColor: c }}>
                <b>{t}</b>
                <span>
                  {n}
                  <br />
                  <span className="muted small">{s}</span>
                </span>
                <Icon name="check" size={18} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="container">
        <section className="section">
          <h2 className="h1 center">Todo lo que necesitas para tu agenda</h2>
          <div className="features">
            {FEATURES.map(([icon, title, text]) => (
              <div key={title} className="feature card">
                <span className="feature-icon">
                  <Icon name={icon} size={22} />
                </span>
                <h3 className="h3">{title}</h3>
                <p className="muted">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="section">
          <h2 className="h1 center">Empieza en 3 pasos</h2>
          <ol className="steps">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="card">
                <span className="step-n big">{i + 1}</span>
                <h3 className="h3">{t}</h3>
                <p className="muted">{d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="section" id="planes">
          <h2 className="h1 center">La agenda es gratis. Pagas solo los WhatsApp que se envían.</h2>
          <p className="muted center">Sin mensualidad. Los precios incluyen IVA.</p>
          <div className="plans three">
            <div className="plan card">
              <span className="badge ok">Gratis</span>
              <h3 className="h2">Agenda</h3>
              <ul>
                <li><Icon name="check" size={18} /> Agenda online y link para compartir</li>
                <li><Icon name="check" size={18} /> Tu página de reservas</li>
                <li><Icon name="check" size={18} /> Avisos por correo y al calendario</li>
              </ul>
            </div>
            <div className="plan card featured">
              <span className="badge info">Por uso</span>
              <h3 className="h2">WhatsApp</h3>
              <p className="plan-price">
                {PER_MESSAGE} <span className="muted">por mensaje</span>
              </p>
              <ul>
                <li><Icon name="check" size={18} /> Costo de Meta + {formatPercent(PIDOHORA_MARGIN)} de PidoHora, a la vista</li>
                <li><Icon name="check" size={18} /> Paquetes desde {formatCLP(packReceipt(MIN_PACK).total)} que no vencen</li>
              </ul>
            </div>
            <div className="plan card">
              <span className="badge info">Por abono</span>
              <h3 className="h2">Abonos online</h3>
              <p className="plan-price">
                {DEPOSIT_FEE} <span className="muted">por abono</span>
              </p>
              <ul>
                <li><Icon name="check" size={18} /> Tu cliente paga al reservar</li>
                <li><Icon name="check" size={18} /> Más la comisión del medio de pago, a costo</li>
              </ul>
            </div>
          </div>
          <div className="row center">
            <ButtonLink href={href({ name: 'pricing' })} icon="tag">
              Ver precios y paquetes
            </ButtonLink>
          </div>
        </section>

        <section className="promo-band">
          <div className="promo-band-text">
            <h2 className="h1">¿Listo para recibir reservas?</h2>
            <p>Crea tu cuenta y en minutos tienes tu agenda online.</p>
            <div className="row">
              <Link className="btn mint" href={href({ name: 'soon', what: 'negocios' })}>
                Crear mi cuenta de negocio
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
