'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { formatCLP, formatDateLong, formatDuration, formatTime, nextDays, sameDay } from '@pidohora/core/utils';
import { Icon } from '../icons';
import { bookingByToken, busyIntervals, createBooking, hasSession, LiveError, manageLink, sendConfirmationEmail, startGuestSession, type Busy, type EmailResult } from '../lib/live';
import { BOOKINGS_ENABLED } from '../site';
import { bookableDays, emailLooksOk, freeSlots, phoneLooksOk, windowText, type Slot } from '../slots';
import { href, notifyBookingsChanged, useBusiness } from '../state';
import { Turnstile } from '../turnstile';
import { getProfile, useAccount } from '../lib/account';
import { PREFILL_KEY } from './Login';
import { Empty, Photo, Rating } from '../ui';

const DAY_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTH_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

type Done = { token: string; slot: Slot; services: string[]; total: number };

export default function BookingPage({ id, service, pro, again }: { id: string; service?: string; pro?: string; again?: string }) {
  const b = useBusiness(id);
  // "servicio" puede traer varios separados por coma ("Volver a reservar" con Corte + Barba).
  const [selected, setSelected] = useState<string[]>(() => (service ?? '').split(',').filter((sid) => b?.services.some((s) => s.id === sid)));
  // "Volver a reservar" (M-7) llega con el profesional ya elegido, si sigue activo.
  const [proId, setProId] = useState<string>(() => (pro && b?.professionals.some((p) => p.id === pro) ? pro : 'any'));
  const missing = (again ?? '').split(',').filter(Boolean);
  const account = useAccount();
  const days = useMemo(() => (b ? nextDays(bookableDays(b)) : []), [b]);
  const [day, setDay] = useState<Date | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [tried, setTried] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const [busy, setBusy] = useState<Busy[] | null>(null);
  const [busyError, setBusyError] = useState('');
  // Sesión: si ya hay una en este navegador no se pide captcha. null = todavía revisando.
  const [session, setSession] = useState<boolean | null>(null);
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [captchaKey, setCaptchaKey] = useState(0);
  const [captchaFailed, setCaptchaFailed] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [privacy, setPrivacy] = useState(false);

  const loadBusy = useCallback(async () => {
    if (!b?.dbId || !BOOKINGS_ENABLED) return;
    setBusyError('');
    try {
      const from = new Date();
      setBusy(await busyIntervals(b.dbId, from, new Date(from.getTime() + 15 * 86_400_000)));
    } catch (e) {
      setBusyError(e instanceof LiveError ? e.message : 'No pudimos cargar las horas libres.');
    }
  }, [b?.dbId]);

  useEffect(() => {
    if (!BOOKINGS_ENABLED || !b?.dbId) return;
    void loadBusy();
    hasSession().then(setSession, () => setSession(false));
  }, [b?.dbId, loadBusy]);

  // Con cuenta, el formulario ya trae sus datos (M-6). Solo llena lo que la persona no ha escrito.
  const accountId = account.status === 'account' ? account.userId : null;
  const accountEmail = account.status === 'account' ? account.email : '';
  useEffect(() => {
    if (!accountId) return;
    setEmail((v) => v || accountEmail);
    getProfile(accountId).then(
      (p) => {
        setName((v) => v || p.fullName);
        setPhone((v) => v || p.phone);
      },
      () => undefined,
    );
  }, [accountId, accountEmail]);

  if (!b) {
    return (
      <div className="container page">
        <Empty title="No encontramos este negocio" text="Vuelve al inicio y búscalo de nuevo." action={<Link className="btn" href={href({ name: 'home' })}>Volver al inicio</Link>} />
      </div>
    );
  }

  // Sin conexión a la base de datos (por ejemplo, la versión con negocios de ejemplo) no se puede reservar.
  if (!BOOKINGS_ENABLED || !b.dbId) {
    return (
      <div className="container page narrow">
        <Empty
          title="Las reservas todavía no están activas aquí"
          text={`Esta versión de la web muestra negocios de ejemplo y no guarda reservas. Pronto podrás reservar en ${b.name} desde aquí.`}
          action={
            <Link className="btn" href={href({ name: 'business', id: b.id })}>
              Volver a {b.name}
            </Link>
          }
        />
      </div>
    );
  }

  const requirePhone = !!b.rules?.requirePhone;
  const cancelWindow = b.rules?.cancelWindowMin ?? 120;
  const services = b.services.filter((s) => selected.includes(s.id));
  const duration = services.reduce((t, s) => t + s.durationMin, 0);
  const total = services.reduce((t, s) => t + s.price, 0);
  const staffIds = proId === 'any' ? b.professionals.map((p) => p.id) : [proId];
  const daySlots = day && duration && busy ? freeSlots(b, staffIds, day, duration, busy) : [];
  const morning = daySlots.filter((s) => s.time.getHours() < 13);
  const afternoon = daySlots.filter((s) => s.time.getHours() >= 13);

  const nameOk = name.trim().length >= 2;
  const emailOk = emailLooksOk(email);
  const phoneOk = phoneLooksOk(phone) && (!requirePhone || phone.trim() !== '');
  const captchaOk = session === true || !!captcha;
  const ready = services.length > 0 && !!slot && nameOk && emailOk && phoneOk && privacy && captchaOk;

  const toggle = (sid: string) => {
    setSelected((cur) => (cur.includes(sid) ? cur.filter((x) => x !== sid) : [...cur, sid]));
    setSlot(null);
  };

  const confirm = async () => {
    setTried(true);
    setError('');
    if (!ready || !slot || sending) return;
    setSending(true);
    try {
      if (!(await hasSession())) {
        await startGuestSession(captcha!);
        setSession(true);
      }
      const { token } = await createBooking({
        businessDbId: b.dbId!,
        staffId: slot.proId,
        serviceIds: services.map((s) => s.id),
        start: slot.time,
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        acceptPrivacy: privacy,
      });
      notifyBookingsChanged();
      setDone({ token, slot, services: services.map((s) => s.name), total });
      window.scrollTo(0, 0);
    } catch (e) {
      const err = e instanceof LiveError ? e : new LiveError('Algo salió mal. Revisa tu conexión e intenta de nuevo.');
      setError(err.message);
      if (err.code === 'captcha') {
        // El código del captcha es de un solo uso: se pide uno nuevo.
        setCaptcha(null);
        setCaptchaKey((k) => k + 1);
      }
      if (err.code === 'PH004') {
        // Alguien tomó esa hora recién: se actualizan las horas libres.
        setSlot(null);
        void loadBusy();
      }
    } finally {
      setSending(false);
    }
  };

  if (done) return <BookingDone b={b} done={done} cancelWindow={cancelWindow} hasAccount={account.status === 'account'} email={email.trim()} />;

  return (
    <div className="container page">
      <Link className="link back" href={href({ name: 'business', id: b.id })}>
        <Icon name="back" size={18} /> Volver a {b.name}
      </Link>
      <h1 className="h1">Reserva tu hora</h1>
      {missing.length > 0 && (
        <p className="note" role="status">
          {missing.includes('servicio') && missing.includes('profesional')
            ? 'El servicio y el profesional de tu reserva anterior ya no están disponibles. Elige otros.'
            : missing.includes('servicio')
              ? 'El servicio de tu reserva anterior ya no está disponible. Elige otro.'
              : 'El profesional de tu reserva anterior ya no atiende aquí. Elige otro o el primero disponible.'}
        </p>
      )}

      <div className="book-layout">
        <div className="book-steps">
          <section className="card step">
            <h2 className="h3">
              <span className="step-n">1</span> Elige los servicios
            </h2>
            <p className="muted small">Puedes elegir más de uno y los hacemos seguidos.</p>
            <ul className="service-pick">
              {b.services.map((s) => (
                <li key={s.id}>
                  <label className={selected.includes(s.id) ? 'on' : ''}>
                    <input type="checkbox" checked={selected.includes(s.id)} onChange={() => toggle(s.id)} />
                    <span className="sp-name">{s.name}</span>
                    <span className="muted small">{formatDuration(s.durationMin)}</span>
                    <b>{formatCLP(s.price)}</b>
                  </label>
                </li>
              ))}
            </ul>
            {tried && services.length === 0 && <p className="help err">Elige al menos un servicio.</p>}
          </section>

          <section className={'card step' + (services.length ? '' : ' locked')}>
            <h2 className="h3">
              <span className="step-n">2</span> ¿Con quién?
            </h2>
            <div className="chips-wrap">
              <button type="button" className={'chip' + (proId === 'any' ? ' on' : '')} onClick={() => (setProId('any'), setSlot(null))}>
                <Icon name="users" size={16} /> Cualquiera
              </button>
              {b.professionals.map((p) => (
                <button type="button" key={p.id} className={'chip' + (proId === p.id ? ' on' : '')} onClick={() => (setProId(p.id), setSlot(null))}>
                  <span className="avatar xs" style={{ background: p.color }}>
                    {p.name[0]}
                  </span>
                  {p.name}
                </button>
              ))}
            </div>
          </section>

          <section className={'card step' + (services.length ? '' : ' locked')}>
            <h2 className="h3">
              <span className="step-n">3</span> Día y hora
            </h2>
            {!services.length ? (
              <p className="muted">Primero elige un servicio para ver las horas libres.</p>
            ) : (
              <>
                <DayPicker b={b} days={days} day={day} onPick={(d) => (setDay(d), setSlot(null))} />
                {busyError && (
                  <p className="note">
                    {busyError}{' '}
                    <button type="button" className="link" onClick={() => void loadBusy()}>
                      Reintentar
                    </button>
                  </p>
                )}
                {!day && <p className="muted">Elige un día.</p>}
                {day && !busy && !busyError && <p className="muted" aria-busy="true">Buscando horas libres…</p>}
                {day && busy && daySlots.length === 0 && <p className="note">No quedan horas libres este día. Prueba con otro día u otra persona del equipo.</p>}
                {day && busy && (
                  <SlotGroups groups={[['Mañana', morning], ['Tarde', afternoon]]} selected={slot} onPick={setSlot} />
                )}
                {tried && !slot && <p className="help err">Elige una hora.</p>}
              </>
            )}
          </section>

          <section className="card step">
            <h2 className="h3">
              <span className="step-n">4</span> Tus datos
            </h2>
            <p className="muted small">No necesitas crear una cuenta.</p>
            <div className="form-grid">
              <div className={'field' + (tried && !nameOk ? ' err' : '')}>
                <label htmlFor="bk-name">Nombre</label>
                <input id="bk-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Ej: Camila González" />
                {tried && !nameOk && <span className="help err">Escribe tu nombre.</span>}
              </div>
              <div className={'field' + (tried && !emailOk ? ' err' : '')}>
                <label htmlFor="bk-email">Correo</label>
                <input id="bk-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" placeholder="tu@correo.cl" />
                {tried && !emailOk ? <span className="help err">Revisa tu correo.</span> : <span className="help">Para tu confirmación y el link de tu reserva.</span>}
              </div>
              <div className={'field' + (tried && !phoneOk ? ' err' : '')}>
                <label htmlFor="bk-phone">Teléfono {requirePhone ? '' : <span className="muted">(opcional)</span>}</label>
                <input id="bk-phone" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" inputMode="tel" placeholder="9 1234 5678" />
                {tried && !phoneOk ? (
                  <span className="help err">{phone.trim() ? 'Revisa el número: 9 y 8 dígitos.' : 'Este negocio pide un teléfono.'}</span>
                ) : (
                  <span className="help">Sirve para que el negocio te ubique si algo cambia.</span>
                )}
              </div>
            </div>
            <div className={'field privacy-field' + (tried && !privacy ? ' err' : '')}>
              <label className="check privacy-check">
                <input type="checkbox" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} aria-describedby="bk-privacy-help" />
                <span>
                  {/* Texto decidido por Charles (15-12-2026). Los enlaces abren otra pestaña para no perder lo escrito. */}
                  Acepto los{' '}
                  <Link href={href({ name: 'terms' })} target="_blank" rel="noopener">
                    Términos
                  </Link>{' '}
                  y la{' '}
                  <Link href={href({ name: 'privacy' })} target="_blank" rel="noopener">
                    Política de Privacidad
                  </Link>
                  .
                </span>
              </label>
              {tried && !privacy && (
                <span id="bk-privacy-help" className="help err">
                  Para reservar, acepta los Términos y la Política de Privacidad.
                </span>
              )}
            </div>
            {session === false && (
              <div className={'captcha-wrap' + (tried && !captchaOk ? ' err' : '')}>
                <Turnstile key={captchaKey} onToken={setCaptcha} onError={() => setCaptchaFailed(true)} />
                {captchaFailed && !captcha && <span className="help err">No se pudo cargar la verificación. Revisa tu conexión y recarga la página.</span>}
                {tried && !captchaOk && !captchaFailed && <span className="help err">Marca la casilla para confirmar que no eres un robot.</span>}
              </div>
            )}
          </section>
        </div>

        <aside className="book-side">
          <div className="card sticky">
            <div className="sum-biz">
              <Photo b={b} className="sum-photo" />
              <div>
                <b>{b.name}</b>
                <Rating b={b} />
              </div>
            </div>
            {services.length === 0 ? (
              <p className="muted small">Aún no eliges servicios.</p>
            ) : (
              <ul className="sum-lines">
                {services.map((s) => (
                  <li key={s.id}>
                    <span>{s.name}</span>
                    <span>{formatCLP(s.price)}</span>
                  </li>
                ))}
              </ul>
            )}
            {slot && (
              <p className="sum-when">
                <Icon name="calendar" size={16} /> {formatDateLong(slot.time)}, {formatTime(slot.time)} · {formatDuration(duration)}
                <br />
                <Icon name="user" size={16} /> Con {b.professionals.find((p) => p.id === slot.proId)?.name}
              </p>
            )}
            <div className="sum-total">
              <span>Total</span>
              <b>{formatCLP(total)}</b>
            </div>
            <p className="muted small">Pagas en el local el día de tu hora.</p>
            <button type="button" className="btn full" onClick={() => void confirm()} disabled={sending} aria-busy={sending}>
              {sending ? 'Reservando…' : 'Confirmar reserva'}
            </button>
            {error && (
              <p className="help err center" role="alert">
                {error}
              </p>
            )}
            {tried && !ready && !error && <p className="help err center">Te falta completar lo que está marcado en rojo.</p>}
            <p className="muted small center">Puedes cancelar o cambiar tu hora hasta {windowText(cancelWindow)} antes.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

/** Fila de días para elegir (los días cerrados se ven pero no se pueden elegir). */
export function DayPicker({ b, days, day, onPick }: { b: { hours: Record<number, unknown> }; days: Date[]; day: Date | null; onPick: (d: Date) => void }) {
  return (
    <div className="days" role="listbox" aria-label="Día">
      {days.map((d) => {
        const closed = !b.hours[d.getDay()];
        const on = day && sameDay(d, day);
        return (
          <button
            type="button"
            role="option"
            aria-selected={!!on}
            key={d.toISOString()}
            className={'day' + (on ? ' on' : '') + (closed ? ' closed' : '')}
            disabled={closed}
            onClick={() => onPick(d)}
          >
            <span className="small">{DAY_SHORT[d.getDay()]}</span>
            <b>{d.getDate()}</b>
            <span className="small">{closed ? 'Cerrado' : MONTH_SHORT[d.getMonth()]}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Horas libres agrupadas en mañana y tarde. */
export function SlotGroups({ groups, selected, onPick }: { groups: [string, Slot[]][]; selected: Slot | null; onPick: (s: Slot) => void }) {
  return (
    <>
      {groups.map(([label, list]) =>
        list.length ? (
          <div key={label} className="slot-group">
            <p className="filter-title">{label}</p>
            <div className="slots">
              {list.map((s) => (
                <button type="button" key={s.time.getTime()} className={'slot' + (selected && selected.time.getTime() === s.time.getTime() ? ' on' : '')} onClick={() => onPick(s)}>
                  {formatTime(s.time)}
                </button>
              ))}
            </div>
          </div>
        ) : null,
      )}
    </>
  );
}

function BookingDone({
  b,
  done,
  cancelWindow,
  hasAccount,
  email: customerEmail,
}: {
  b: NonNullable<ReturnType<typeof useBusiness>>;
  done: Done;
  cancelWindow: number;
  hasAccount: boolean;
  email: string;
}) {
  const pro = b.professionals.find((p) => p.id === done.slot.proId);
  const link = manageLink(done.token);
  const [copied, setCopied] = useState(false);
  // C-1: la reserva llega al correo. Mientras se envía no se muestra nada para copiar; si el correo
  // no sale (por ejemplo, el envío aún no está configurado), se vuelve a mostrar el link.
  const [email, setEmail] = useState<EmailResult | null>(null);
  const [shortCode, setShortCode] = useState('');
  useEffect(() => {
    let alive = true;
    void sendConfirmationEmail(done.token).then((r) => alive && setEmail(r));
    bookingByToken(done.token).then(
      (bk) => alive && setShortCode(bk.shortCode),
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, [done.token]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="container page narrow">
      <div className="card done">
        <span className="done-icon">
          <Icon name="check" size={34} strokeWidth={3} />
        </span>
        <h1 className="h1">¡Listo, tu hora está reservada!</h1>
        <dl className="summary-list">
          <div>
            <dt>Lugar</dt>
            <dd>{b.name}</dd>
          </div>
          <div>
            <dt>Cuándo</dt>
            <dd>
              {formatDateLong(done.slot.time)}, {formatTime(done.slot.time)}
            </dd>
          </div>
          <div>
            <dt>Con</dt>
            <dd>{pro?.name}</dd>
          </div>
          <div>
            <dt>Servicios</dt>
            <dd>{done.services.join(' + ')}</dd>
          </div>
          <div>
            <dt>Total</dt>
            <dd>{formatCLP(done.total)} · Pagas en el local</dd>
          </div>
          {shortCode && (
            <div>
              <dt>ID de la reserva</dt>
              <dd>
                <b className="short-code">{shortCode}</b>
              </dd>
            </div>
          )}
        </dl>
        {email === null && (
          <p className="muted" aria-busy="true">
            Enviando la confirmación a tu correo…
          </p>
        )}
        {email?.sent && (
          <p className="note ok" role="status">
            <Icon name="check" size={16} />
            <span>
              Te enviamos la reserva a <b>{email.to}</b>. Desde ese correo puedes cambiarla o cancelarla (hasta {windowText(cancelWindow)} antes).
            </span>
          </p>
        )}
        {email && !email.sent && (
        <div className="manage-link">
          <p>
            <b>Guarda este link.</b> Con él puedes ver, cambiar o cancelar tu hora (hasta {windowText(cancelWindow)} antes), sin crear una cuenta.
          </p>
          <div className="manage-link-row">
            <input readOnly value={link} aria-label="Link de tu reserva" onFocus={(e) => e.currentTarget.select()} />
            <button type="button" className="btn sec sm" onClick={() => void copy()}>
              {copied ? 'Copiado' : 'Copiar'}
            </button>
          </div>
          <p className="muted small">No pudimos enviarte el correo de confirmación, así que este link es la forma de volver a tu reserva.</p>
        </div>
        )}
        {/* M-8: invitar al invitado a crear su cuenta, sin obligar. A quien ya tiene cuenta no se le muestra. */}
        {!hasAccount && (
          <div className="invite-account">
            <p>
              <b>¿Quieres ver todas tus horas en un solo lugar?</b> Crea tu cuenta con {customerEmail || 'tu correo'}: solo necesitas un código que te llega al correo, sin contraseña.
            </p>
            <Link
              className="btn sec sm"
              href={href({ name: 'login', back: '/mis-horas/' })}
              onClick={() => {
                try {
                  sessionStorage.setItem(PREFILL_KEY, customerEmail);
                } catch {
                  // sin sessionStorage: se escribe a mano
                }
              }}
            >
              Crear mi cuenta
            </Link>
          </div>
        )}
        <div className="row center">
          {/* M-4: "Mis horas" es solo con cuenta. */}
          {hasAccount && (
            <Link className="btn" href={href({ name: 'mine' })}>
              Ver mis horas
            </Link>
          )}
          <Link className={'btn' + (hasAccount ? ' white' : '')} href={href({ name: 'home' })}>
            Volver al inicio
          </Link>
        </div>
      </div>
    </div>
  );
}
