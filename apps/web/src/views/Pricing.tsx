'use client';

// Página de precios. Todos los números salen de @pidohora/core/pricing (una sola configuración):
// si cambia la tarifa de Meta, esta página se actualiza sola.

import Link from 'next/link';
import { formatCLP } from '@pidohora/core/utils';
import {
  MESSAGE_PACKS,
  META_PRICE_CHANGE_NOTICE_DAYS,
  MIN_PACK,
  EXAMPLE_DEPOSIT_CLP,
  ONLINE_DEPOSIT_FEE,
  PAYMENT_PROCESSOR_FEE,
  depositFees,
  marketingPricePerMessage,
  marketingReceiptFor,
  PIDOHORA_MARGIN,
  PIDOHORA_MARGIN_ANNUAL,
  formatCLPDecimal,
  formatCount,
  formatPercent,
  packReceipt,
  pricePerMessage,
  receiptFor,
} from '@pidohora/core/pricing';
import { ButtonLink } from '../ds';
import { Icon, type IconName } from '../icons';
import { href } from '../state';

const PER_MESSAGE = formatCLPDecimal(pricePerMessage());
const MARGIN = formatPercent(PIDOHORA_MARGIN);
const MARGIN_ANNUAL = formatPercent(PIDOHORA_MARGIN_ANNUAL);
const DEPOSIT_FEE = formatPercent(ONLINE_DEPOSIT_FEE);
const PROCESSOR_FEE = PAYMENT_PROCESSOR_FEE == null ? 'por confirmar' : formatPercent(PAYMENT_PROCESSOR_FEE);
const DEPOSIT_EXAMPLE = depositFees(EXAMPLE_DEPOSIT_CLP);
const DEPOSIT_EXAMPLE_TEXT =
  `En un abono de ${formatCLP(EXAMPLE_DEPOSIT_CLP)} pagas ` +
  (DEPOSIT_EXAMPLE.processor == null ? 'la comisión del medio de pago (por confirmar)' : `${formatCLP(DEPOSIT_EXAMPLE.processor)} al medio de pago`) +
  ` y ${formatCLP(DEPOSIT_EXAMPLE.pidohora)} a PidoHora.`;
const MARKETING_PER_MESSAGE = formatCLP(marketingPricePerMessage());
const MARKETING_EXAMPLE_CLIENTS = 120;
const NOTICE = `te avisamos con ${META_PRICE_CHANGE_NOTICE_DAYS} días de anticipación`;

// Ejemplo de boleta: barbería de 2 profesionales que envía 300 recordatorios en el mes.
const EXAMPLE_MESSAGES = 300;
const EXAMPLE_BUSINESS = 'Barbería El Corte';

const FREE_VS_PAID: { icon: IconName; what: string; detail: string; price: string; free: boolean }[] = [
  { icon: 'calendar', what: 'Agenda online', detail: 'Reservas, horarios y equipo.', price: 'Gratis', free: true },
  { icon: 'store', what: 'Página de reservas de tu negocio', detail: 'Tu link para Instagram y WhatsApp.', price: 'Gratis', free: true },
  { icon: 'check', what: 'Avisos por correo', detail: 'Confirmación y recordatorio al cliente.', price: 'Gratis', free: true },
  { icon: 'clock', what: 'Aviso en el calendario del cliente', detail: 'La hora queda en su calendario.', price: 'Gratis', free: true },
  {
    icon: 'whatsapp',
    what: 'Recordatorios y avisos de reservas por WhatsApp',
    detail: `Confirmación, recordatorio y cambio de hora. Es opcional. Costo de Meta + ${MARGIN} de PidoHora.`,
    price: `${PER_MESSAGE} por mensaje`,
    free: false,
  },
  {
    icon: 'card',
    what: 'Abonos online: comisión del medio de pago',
    detail: 'Lo que cobra el procesador de pagos, a costo, sin margen de PidoHora.',
    price: PAYMENT_PROCESSOR_FEE == null ? 'A costo · % por confirmar' : `${PROCESSOR_FEE} a costo`,
    free: false,
  },
  { icon: 'card', what: 'Abonos online: PidoHora', detail: DEPOSIT_EXAMPLE_TEXT, price: `${DEPOSIT_FEE} por abono`, free: false },
  { icon: 'tag', what: 'Crear promociones y enviarlas por correo', detail: 'Publica ofertas en PidoHora y avísales a tus clientes.', price: 'Gratis', free: true },
  {
    icon: 'whatsapp',
    what: 'Promociones por WhatsApp (opcional)',
    detail: `Costo de Meta para mensajes de marketing + ${MARGIN} de PidoHora.`,
    price: `${MARKETING_PER_MESSAGE} por mensaje · por confirmar`,
    free: false,
  },
  { icon: 'pin', what: 'Aparecer en "Cerca de ti"', detail: 'Te encuentran clientes de tu zona.', price: 'Gratis', free: true },
];

// Solo preguntas cuya respuesta no está en otra sección de la página (brief C9).
const FAQ: [string, string][] = [
  ['¿Hay recarga automática?', 'Sí, y es opcional: cuando te quedan pocos mensajes, se compra de nuevo el paquete que elegiste. La activas o la apagas cuando quieras.'],
  ['¿Desde qué número le llega el WhatsApp a mi cliente?', 'Desde un número de PidoHora que comparten varios negocios. Por eso cada mensaje dice el nombre de tu negocio y trae un enlace para que el cliente te escriba directo a ti.'],
  ['¿La agenda gratis tiene algún límite?', 'Tiene uso justo: un límite alto, pensado para evitar abusos y no para cobrarle a un negocio que trabaja normalmente. Por ejemplo, una barbería de 2 profesionales que atiende todos los días usa la agenda sin preocuparse. El límite es para usos fuera de lo normal, como cargar reservas falsas de forma automática. El número exacto lo publicaremos aquí cuando esté definido.'],
  ['¿Por qué el WhatsApp se cobra por mensaje?', `Porque cada mensaje le cuesta dinero a PidoHora: Meta cobra por cada uno. Preferimos cobrarte solo lo que envías, con el costo y nuestro ${MARGIN} a la vista, en vez de esconderlo en una mensualidad.`],
];

function Price({ amount }: { amount: number }) {
  return <>{formatCLP(amount)}</>;
}

/** Mensaje de WhatsApp de ejemplo, tal como lo recibe el cliente. */
function WhatsAppPreview() {
  return (
    <figure className="wa-phone" aria-label="Ejemplo del recordatorio por WhatsApp que recibe el cliente">
      <div className="wa-head" aria-hidden="true">
        <span className="wa-avatar">
          <Icon name="clock" size={16} strokeWidth={2.6} />
        </span>
        <span>
          <b>PidoHora</b>
          <span className="small">Recordatorios de reservas</span>
        </span>
      </div>
      <div className="wa-chat">
        <div className="wa-bubble">
          <p>
            <b>{EXAMPLE_BUSINESS}</b>
          </p>
          <p>Hola Felipe 👋 Te recordamos tu hora de mañana:</p>
          <p>
            📅 Martes 3, a las 10:00
            <br />
            ✂️ Corte de pelo con Matías
          </p>
          <p>Si necesitas cambiar algo, escríbele directo a tu barbería:</p>
          <span className="wa-link">
            <Icon name="whatsapp" size={16} /> Escríbele a tu barbería
          </span>
          <p className="wa-foot">Enviado por PidoHora a nombre de {EXAMPLE_BUSINESS}.</p>
          <span className="wa-time">18:02</span>
        </div>
      </div>
      <figcaption className="small">Ejemplo del recordatorio que recibe tu cliente.</figcaption>
    </figure>
  );
}

/** Desglose de una boleta (costo de Meta, PidoHora e IVA). */
function ReceiptLines({ messages }: { messages: number }) {
  const r = receiptFor(messages);
  return (
    <dl className="receipt">
      <div>
        <dt>Costo de Meta ({formatCount(messages)} mensajes)</dt>
        <dd>
          <Price amount={r.meta} />
        </dd>
      </div>
      <div>
        <dt>PidoHora ({formatPercent(r.margin)})</dt>
        <dd>
          <Price amount={r.pidohora} />
        </dd>
      </div>
      <div>
        <dt>IVA (19 %)</dt>
        <dd>
          <Price amount={r.iva} />
        </dd>
      </div>
      <div className="receipt-total">
        <dt>Total</dt>
        <dd>
          <Price amount={r.total} />
        </dd>
      </div>
    </dl>
  );
}

/** Panel del negocio (solo vista previa, sin funcionar): un solo marco con los dos estados del saldo. */
function PanelPreview() {
  const low = 18;
  return (
    <div className="app-frame">
      <div className="app-frame-bar" aria-hidden="true">
        <span />
        <span />
        <span />
        <b>Panel de tu negocio · Saldo</b>
      </div>
      <div className="app-frame-body">
        <article className="saldo-state">
          <p className="eyebrow">Saldo bajo</p>
          <div className="panel-balance">
            <b>{low}</b> recordatorios de WhatsApp
          </div>
          <div className="meter" aria-hidden="true">
            <span style={{ width: '6%' }} />
          </div>
          <div className="alert-mock warn">
            <Icon name="alert" size={18} /> Te quedan pocos mensajes.
          </div>
          {/* Vista previa: los botones de estas pantallas no hacen nada todavía, por eso no son botones reales. */}
          <div className="mock-row" aria-hidden="true">
            <span>Recarga automática</span>
            <span className="mock-switch">Apagada</span>
          </div>
          <span className="btn full mock-btn" aria-hidden="true">Recargar</span>
        </article>
        <article className="saldo-state">
          <p className="eyebrow">Saldo agotado</p>
          <div className="panel-balance">
            <b>0</b> recordatorios de WhatsApp
          </div>
          <div className="meter" aria-hidden="true">
            <span style={{ width: '0%' }} />
          </div>
          <div className="alert-mock bad">
            <Icon name="alert" size={18} /> Se acabó tu saldo. Tus clientes siguen recibiendo el recordatorio por correo, gratis.
          </div>
          <span className="btn full mock-btn" aria-hidden="true">Recargar</span>
        </article>
      </div>
    </div>
  );
}

export default function Pricing() {
  return (
    <>
      {/* Hero claro y centrado: distinto del hero oscuro de Para negocios (brief C5). */}
      <section className="price-hero">
        <div className="container price-hero-in">
          <p className="price-kicker">
            <Icon name="tag" size={16} /> Precios
          </p>
          <h1 className="hero-title">La agenda es gratis. Pagas solo los WhatsApp que se envían.</h1>
          <p className="hero-sub">Sin mensualidad ni contrato. Todos los precios incluyen IVA.</p>
          <div className="row center">
            <Link className="btn" href={href({ name: 'soon', what: 'negocios' })}>
              Empieza gratis
            </Link>
            <a className="btn white" href="#paquetes">
              Ver paquetes
            </a>
          </div>
        </div>
      </section>

      <div className="container">
        <p className="note pricing-note">
          Precios de referencia: estamos confirmando la tarifa oficial de Meta para Chile. Si Meta cambia su precio, {NOTICE}.
        </p>

        <section className="section" aria-labelledby="gratis">
          <h2 id="gratis" className="h1 center">
            Qué es gratis y qué se paga
          </h2>
          <div className="card free-table-wrap">
            <table className="free-table">
              <caption className="sr-only">Qué es gratis y qué se paga en PidoHora</caption>
              <thead>
                <tr>
                  <th scope="col">Qué incluye</th>
                  <th scope="col">Precio</th>
                </tr>
              </thead>
              <tbody>
                {FREE_VS_PAID.map((row) => (
                  <tr key={row.what}>
                    <th scope="row">
                      <span className="free-ico" aria-hidden="true">
                        <Icon name={row.icon} size={18} />
                      </span>
                      <span>
                        <b>{row.what}</b>
                        <span className="muted small">{row.detail}</span>
                      </span>
                    </th>
                    <td>
                      <span className={'badge ' + (row.free ? 'ok' : 'info')}>{row.price}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Paquetes: lista de filas junto al ejemplo de WhatsApp (no una grilla de tarjetas). */}
        <section className="section packs-split" id="paquetes" aria-labelledby="paquetes-t">
          <div className="packs-side">
            <h2 id="paquetes-t" className="h1">
              Recordatorios y avisos de reservas
            </h2>
            <p className="muted">Compras mensajes por adelantado y no vencen. Este saldo es solo para avisos de reservas.</p>
            <ul className="pack-list">
              {MESSAGE_PACKS.map((p) => {
                const r = packReceipt(p);
                const note = p.annual
                  ? `Con ${MARGIN_ANNUAL} en vez de ${MARGIN}.`
                  : p.recommended
                    ? 'Alcanza para un mes de un negocio con 2 profesionales.'
                    : p.id === MIN_PACK.id
                      ? 'Recarga mínima.'
                      : null;
                return (
                  <li key={p.id} className={p.recommended ? 'featured' : undefined}>
                    <span className="pack-list-name">
                      <b>{formatCount(p.messages)} mensajes</b>
                      {p.recommended && <span className="badge promo">Recomendado</span>}
                      {p.annual && <span className="badge new">Paquete anual</span>}
                      {note && <span className="muted small">{note}</span>}
                    </span>
                    <span className="pack-list-price">
                      <b>
                        <Price amount={r.total} />
                      </b>
                      <span className="pack-per small">{formatCLPDecimal(r.perMessage)} por mensaje</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
          <WhatsAppPreview />
        </section>

        {/* Marketing: texto a un lado y la vista previa al otro (los precios ya están en la tabla). */}
        <section className="section mk-split" id="marketing" aria-labelledby="marketing-t">
          <div className="mk-text">
            <h2 id="marketing-t" className="h1">
              Marketing y promociones <span className="muted">(opcional)</span>
            </h2>
            <p className="muted">
              Meta cobra más caros los mensajes de promoción que los de recordatorio. Por eso las promociones por WhatsApp se pagan con un <b>saldo de marketing</b>, aparte del de recordatorios, y antes de enviar ves cuánto va a costar.
            </p>
          </div>
          <article className="card panel-mock mk-mock">
            <p className="eyebrow">Vista previa · Enviar promoción</p>
            <div className="panel-mock-body" aria-hidden="true">
              <b>-20 % en corte + barba</b>
              <div className="alert-mock warn">
                <Icon name="whatsapp" size={18} /> Vas a enviar a {MARKETING_EXAMPLE_CLIENTS} clientes: {formatCLP(marketingReceiptFor(MARKETING_EXAMPLE_CLIENTS).total)}
              </div>
              <div className="mock-row">
                <span>Se descuenta de</span>
                <span className="mock-switch">Saldo de marketing</span>
              </div>
              <span className="btn full mock-btn">Enviar por WhatsApp</span>
              <span className="btn white full mock-btn">Enviar gratis por correo</span>
            </div>
          </article>
        </section>

        <section className="section" aria-labelledby="boleta">
          <h2 id="boleta" className="h1 center">
            Así se ve una boleta
          </h2>
          <div className="receipt-card card">
            <div>
              <p className="eyebrow">Ejemplo</p>
              <h3 className="h3">Barbería de 2 profesionales</h3>
              <p className="muted">Envió {formatCount(EXAMPLE_MESSAGES)} recordatorios por WhatsApp en el mes.</p>
            </div>
            <ReceiptLines messages={EXAMPLE_MESSAGES} />
          </div>
        </section>

        <section className="section" aria-labelledby="panel">
          <h2 id="panel" className="h1 center">
            Tu saldo, siempre a la vista
          </h2>
          <p className="muted center">Vista previa del panel de tu negocio. Todavía no está disponible.</p>
          <PanelPreview />
        </section>

        <section className="section" aria-labelledby="faq">
          <h2 id="faq" className="h1 center">
            Preguntas frecuentes
          </h2>
          <div className="faq">
            {FAQ.map(([q, a]) => (
              <details key={q} className="card">
                <summary>
                  {q}
                  <Icon name="down" size={18} />
                </summary>
                <p className="muted">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Cierre claro, en línea: distinto de la banda oscura de Para negocios (brief C5). */}
        <section className="price-close">
          <div>
            <h2 className="h2">Empieza con la agenda gratis</h2>
            <p className="muted">Activas el WhatsApp cuando quieras.</p>
          </div>
          <div className="row">
            <ButtonLink href={href({ name: 'soon', what: 'negocios' })}>Crear mi cuenta de negocio</ButtonLink>
            <Link className="btn white" href={href({ name: 'pro' })}>
              Cómo funciona
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
