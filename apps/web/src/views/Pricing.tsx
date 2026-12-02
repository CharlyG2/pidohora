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
const ANNUAL_TEXT = (n: number) => `${formatCount(n)} mensajes con ${MARGIN_ANNUAL} en vez de ${MARGIN}; no vencen.`;
const ANNUAL = MESSAGE_PACKS.find((p) => p.annual);

// Ejemplo de boleta: barbería de 2 profesionales que envía 300 recordatorios en el mes.
const EXAMPLE_MESSAGES = 300;
const EXAMPLE = receiptFor(EXAMPLE_MESSAGES);
const EXAMPLE_BUSINESS = 'Barbería El Corte';

const FREE_VS_PAID: { icon: IconName; what: string; detail: string; price: string; free: boolean }[] = [
  { icon: 'calendar', what: 'Agenda online', detail: 'Reservas, horarios y equipo.', price: 'Gratis', free: true },
  { icon: 'store', what: 'Página de reservas de tu negocio', detail: 'Tu link para Instagram y WhatsApp.', price: 'Gratis', free: true },
  { icon: 'check', what: 'Avisos por correo', detail: 'Confirmación y recordatorio al cliente.', price: 'Gratis', free: true },
  { icon: 'clock', what: 'Aviso en el calendario del cliente', detail: 'La hora queda en su calendario.', price: 'Gratis', free: true },
  {
    icon: 'whatsapp',
    what: 'Recordatorios y avisos de reservas por WhatsApp',
    detail: `Confirmación, recordatorio y cambio de hora. Costo de Meta + ${MARGIN} de PidoHora, con IVA.`,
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
    detail: `Costo de Meta para marketing + ${MARGIN}, con IVA. Se pagan con un saldo de marketing aparte.`,
    price: `${MARKETING_PER_MESSAGE} por mensaje · por confirmar`,
    free: false,
  },
  { icon: 'pin', what: 'Aparecer en "Cerca de ti"', detail: 'Te encuentran clientes de tu zona.', price: 'Gratis', free: true },
  { icon: 'tag', what: 'Mensualidad', detail: 'No pagas nada fijo cada mes ni firmas contrato.', price: 'No hay', free: true },
];

const FAQ: [string, string][] = [
  ['¿Hay mensualidad?', 'No. La agenda, tu página de reservas y los avisos por correo y calendario son gratis. El WhatsApp es opcional: solo pagas los mensajes que se envían. Y si cobras abonos online, pagas la comisión del medio de pago a costo más un ' + DEPOSIT_FEE + ' a PidoHora.'],
  ['¿Los mensajes vencen?', `No. Ningún mensaje vence, tampoco los del paquete anual de ${formatCount(ANNUAL?.messages ?? 0)}.`],
  ['¿Hay recarga automática?', 'Sí, y es opcional: cuando te quedan pocos mensajes, se compra de nuevo el paquete que elegiste. La activas o la apagas cuando quieras.'],
  ['¿Qué pasa si se me acaba el saldo?', 'Tus clientes no se quedan sin aviso: el recordatorio se envía por correo, gratis, hasta que recargues.'],
  ['¿Y si Meta cambia su precio?', `El costo de cada WhatsApp lo fija Meta (la empresa dueña de WhatsApp). Si cambia, ${NOTICE} y el ${MARGIN} de PidoHora se mantiene a la vista.`],
  ['¿Cuál es la recarga mínima?', `El paquete de ${formatCount(MIN_PACK.messages)} mensajes (${formatCLP(packReceipt(MIN_PACK).total)} con IVA).`],
  ['¿Desde qué número le llega el WhatsApp a mi cliente?', 'Desde un número de PidoHora que comparten varios negocios. Por eso cada mensaje dice el nombre de tu negocio y trae un enlace para que el cliente te escriba directo a ti.'],
  ['¿La agenda gratis tiene algún límite?', 'Tiene uso justo: un límite alto, pensado para evitar abusos y no para cobrarle a un negocio que trabaja normalmente. Por ejemplo, una barbería de 2 profesionales que atiende todos los días usa la agenda sin preocuparse. El límite es para usos fuera de lo normal, como cargar reservas falsas de forma automática. El número exacto lo publicaremos aquí cuando esté definido.'],
  ['¿Cuánto cuesta cobrar abonos online?', `Son dos cobros separados: la comisión del medio de pago, que es lo que cobra el procesador y te la pasamos a costo (${PROCESSOR_FEE}), y un ${DEPOSIT_FEE} de PidoHora. ${DEPOSIT_EXAMPLE_TEXT}`],
  ['¿Promociones y aparecer en "Cerca de ti" tienen costo?', `Aparecer en "Cerca de ti" es gratis. Crear promociones y enviarlas por correo también. Solo si las envías por WhatsApp se cobran aparte, unos ${MARKETING_PER_MESSAGE} por mensaje con IVA (por confirmar), porque Meta cobra más caros los mensajes de promoción que los de recordatorio.`],
  ['¿Puedo usar mi saldo de recordatorios para enviar promociones?', 'No. El saldo de recordatorios es solo para avisos de reservas. Las promociones por WhatsApp se pagan con un saldo de marketing aparte, y antes de enviar ves cuánto va a costar.'],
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
      <figcaption className="small">Ejemplo. Sale desde un número compartido de PidoHora, con el nombre de tu negocio.</figcaption>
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

/** Pantallas del panel de negocio (solo vista previa, sin funcionar). */
function PanelPreviews() {
  const low = 18;
  return (
    <div className="panel-previews">
      <article className="panel-mock card">
        <p className="eyebrow">Saldo de recordatorios bajo</p>
        {/* Vista previa: los botones de estas pantallas no hacen nada todavía, por eso no son botones reales. */}
        <div className="panel-mock-body" aria-hidden="true">
          <div className="panel-balance">
            <b>{low}</b> recordatorios de WhatsApp
          </div>
          <div className="meter">
            <span style={{ width: '6%' }} />
          </div>
          <div className="alert-mock warn">
            <Icon name="alert" size={18} /> Te quedan pocos mensajes. Cuando se acaben, los recordatorios se enviarán por correo.
          </div>
          <div className="mock-row">
            <span>Recarga automática</span>
            <span className="mock-switch">Apagada</span>
          </div>
          <span className="btn full mock-btn">Recargar</span>
        </div>
      </article>

      <article className="panel-mock card">
        <p className="eyebrow">Saldo de recordatorios agotado</p>
        <div className="panel-mock-body" aria-hidden="true">
          <div className="panel-balance">
            <b>0</b> recordatorios de WhatsApp
          </div>
          <div className="meter">
            <span style={{ width: '0%' }} />
          </div>
          <div className="alert-mock bad">
            <Icon name="alert" size={18} /> Se acabó tu saldo. Tus clientes siguen recibiendo el recordatorio por correo, gratis.
          </div>
          <span className="btn full mock-btn">Recargar desde {formatCLP(packReceipt(MIN_PACK).total)}</span>
        </div>
      </article>

      <article className="panel-mock card">
        <p className="eyebrow">Boleta del mes</p>
        <div className="panel-mock-body" aria-hidden="true">
          <div className="mock-row">
            <b>Noviembre</b>
            <span className="badge ok">Pagada</span>
          </div>
          <ReceiptLines messages={EXAMPLE_MESSAGES} />
          <span className="btn white full mock-btn">Descargar boleta</span>
        </div>
      </article>

      <article className="panel-mock card">
        <p className="eyebrow">Recargar</p>
        <div className="panel-mock-body" aria-hidden="true">
          <ul className="mock-packs">
            {MESSAGE_PACKS.slice(0, 4).map((p) => {
              const r = packReceipt(p);
              return (
                <li key={p.id} className={p.recommended ? 'on' : undefined}>
                  <span className="mock-radio" />
                  <span>
                    <b>{formatCount(p.messages)} mensajes</b>
                    <span className="muted small"> · {formatCLPDecimal(r.perMessage)} c/u</span>
                  </span>
                  <b>
                    <Price amount={r.total} />
                  </b>
                </li>
              );
            })}
          </ul>
          <div className="mock-row">
            <span>Recargar solo cuando queden pocos</span>
            <span className="mock-switch">Opcional</span>
          </div>
          <span className="btn full mock-btn">
            Pagar <Price amount={EXAMPLE.total} />
          </span>
        </div>
      </article>
    </div>
  );
}

export default function Pricing() {
  return (
    <>
      <section className="hero pro-hero">
        <div className="container pro-hero-in">
          <div>
            <p className="hero-kicker">
              <Icon name="tag" size={16} /> Precios
            </p>
            <h1 className="hero-title">
              La agenda es gratis. <span>Pagas solo los WhatsApp que se envían.</span>
            </h1>
            <p className="hero-sub">
              Sin mensualidad. Cada recordatorio por WhatsApp cuesta unos {PER_MESSAGE} con IVA: lo que cobra Meta más un {MARGIN} de PidoHora, siempre a la vista.
            </p>
            <ul className="hero-included">
              <li>
                <Icon name="check" size={18} /> Avisos por correo y al calendario: gratis e incluidos.
              </li>
              <li>
                <Icon name="check" size={18} /> El WhatsApp es opcional. Lo activas solo si quieres.
              </li>
            </ul>
            <div className="row">
              <Link className="btn mint" href={href({ name: 'soon', what: 'negocios' })}>
                Empieza gratis
              </Link>
              <a className="btn ghost-light" href="#paquetes">
                Ver paquetes
              </a>
            </div>
            <p className="hero-note">Sin mensualidad ni contrato.</p>
          </div>
          <WhatsAppPreview />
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

        <section className="section" id="paquetes" aria-labelledby="paquetes-t">
          <h2 id="paquetes-t" className="h1 center">
            Recordatorios y avisos de reservas
          </h2>
          <p className="center">
            Confirmación, recordatorio y cambio de hora por WhatsApp: unos <b>{PER_MESSAGE}</b> por mensaje.
          </p>
          <p className="muted center">
            Compras mensajes por adelantado y no vencen. Este saldo es solo para avisos de reservas. La recarga mínima es el paquete de {formatCount(MIN_PACK.messages)}. Todos los precios incluyen IVA.
          </p>
          <ul className="packs">
            {MESSAGE_PACKS.map((p) => {
              const r = packReceipt(p);
              return (
                <li key={p.id} className={'pack card' + (p.recommended ? ' featured' : '')}>
                  {p.recommended && <span className="badge promo">Recomendado</span>}
                  {p.annual && <span className="badge new">Paquete anual</span>}
                  <h3 className="h3">{formatCount(p.messages)} mensajes</h3>
                  <p className="pack-price">
                    <Price amount={r.total} />
                  </p>
                  <p className="pack-per">
                    <b>{formatCLPDecimal(r.perMessage)}</b> por mensaje
                  </p>
                  <p className="muted small">
                    {p.annual ? ANNUAL_TEXT(p.messages) : p.recommended ? `Alcanza para un mes de un negocio con 2 profesionales.` : p.id === MIN_PACK.id ? 'Recarga mínima.' : `Costo de Meta + ${MARGIN}.`}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="section" id="marketing" aria-labelledby="marketing-t">
          <h2 id="marketing-t" className="h1 center">
            Marketing y promociones <span className="muted">(opcional)</span>
          </h2>
          <p className="muted center">Meta cobra más caros los mensajes de promoción que los de recordatorio.</p>
          <div className="mk-grid">
            <div className="card mk-card">
              <span className="badge ok">Gratis</span>
              <h3 className="h3">Crear promociones</h3>
              <p className="muted">Publica ofertas en PidoHora para atraer clientes nuevos.</p>
            </div>
            <div className="card mk-card">
              <span className="badge ok">Gratis</span>
              <h3 className="h3">Enviarlas por correo</h3>
              <p className="muted">Avísales a tus clientes sin costo.</p>
            </div>
            <div className="card mk-card">
              <span className="badge warn">Por confirmar</span>
              <h3 className="h3">Enviarlas por WhatsApp</h3>
              <p className="pack-price">{MARKETING_PER_MESSAGE}</p>
              <p className="muted small">
                Por mensaje, con IVA: precio de Meta para mensajes de marketing + {MARGIN} de PidoHora. Se pagan con un <b>saldo de marketing</b>, aparte del de recordatorios.
              </p>
            </div>
            <article className="card mk-card panel-mock">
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
          </div>
        </section>

        <section className="section" aria-labelledby="boleta">
          <h2 id="boleta" className="h1 center">
            Así se ve una boleta
          </h2>
          <div className="receipt-card card">
            <div>
              <p className="eyebrow">Ejemplo</p>
              <h3 className="h3">Barbería de 2 profesionales</h3>
              <p className="muted">
                Envió {formatCount(EXAMPLE_MESSAGES)} recordatorios por WhatsApp en el mes. La agenda, su página de reservas y los correos no se cobran.
              </p>
            </div>
            <ReceiptLines messages={EXAMPLE_MESSAGES} />
          </div>
        </section>

        <section className="section" aria-labelledby="panel">
          <h2 id="panel" className="h1 center">
            Tu saldo, siempre a la vista
          </h2>
          <p className="muted center">Vista previa del panel de tu negocio. Todavía no está disponible.</p>
          <PanelPreviews />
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

        <section className="promo-band">
          <div className="promo-band-text">
            <h2 className="h1">Empieza con la agenda gratis</h2>
            <p>Sin mensualidad. Activas el WhatsApp cuando quieras, desde {formatCount(MIN_PACK.messages)} mensajes.</p>
            <div className="row">
              <ButtonLink href={href({ name: 'soon', what: 'negocios' })}>Crear mi cuenta de negocio</ButtonLink>
              <Link className="btn ghost-light" href={href({ name: 'pro' })}>
                Cómo funciona
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
