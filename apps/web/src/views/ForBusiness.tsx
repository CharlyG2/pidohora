'use client';

import Link from 'next/link';
import { href } from '../state';
import { Icon, type IconName } from '../icons';
import { ONLINE_DEPOSIT_FEE, formatCLPDecimal, formatPercent, pricePerMessage } from '@pidohora/core/pricing';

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
  ['Comparte tu link', 'pidohora.cl/tu-negocio en Instagram y WhatsApp, y empiezan a llegar reservas.'],
];

export default function ForBusiness() {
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

      {/* Beneficios: lista en dos columnas, sin tarjetas (distinta de los pasos y del cierre). */}
      <div className="container">
        <section className="section biz-benefits" aria-labelledby="beneficios">
          <h2 id="beneficios" className="h1">
            Todo lo que necesitas para tu agenda
          </h2>
          <ul className="benefit-list">
            {FEATURES.map(([icon, title, text]) => (
              <li key={title}>
                <span className="feature-icon" aria-hidden="true">
                  <Icon name={icon} size={22} />
                </span>
                <span>
                  <h3 className="h3">{title}</h3>
                  <p className="muted">{text}</p>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Pasos: franja blanca de lado a lado con una línea de tiempo. */}
      <section className="steps-band" aria-labelledby="pasos">
        <div className="container">
          <h2 id="pasos" className="h1 center">
            Empieza en 3 pasos
          </h2>
          <ol className="timeline">
            {STEPS.map(([t, d], i) => (
              <li key={t}>
                <span className="step-n big" aria-hidden="true">
                  {i + 1}
                </span>
                <h3 className="h3">{t}</h3>
                <p className="muted">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="container">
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
