'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { formatCLP, formatDateLong, formatTime } from '@pidohora/core/utils';
import { Icon } from '../icons';
import { cancelBooking, LiveError, myBookings, type MyBooking } from '../lib/live';
import { BOOKINGS_ENABLED } from '../site';
import { href, notifyBookingsChanged, useBusinesses } from '../state';
import { Empty, Modal, Photo } from '../ui';
import { againHref } from '../lib/again';

const STATUS: Record<MyBooking['status'], { text: string; tone: string }> = {
  pending: { text: 'Por confirmar', tone: 'warn' },
  confirmed: { text: 'Confirmada', tone: 'ok' },
  completed: { text: 'Atendida', tone: 'info' },
  cancelled: { text: 'Cancelada', tone: 'bad' },
  no_show: { text: 'No asististe', tone: 'bad' },
};

export default function MyBookings() {
  const businesses = useBusinesses();
  const [list, setList] = useState<MyBooking[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [cancel, setCancel] = useState<MyBooking | null>(null);
  const [cancelError, setCancelError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    setLoadError('');
    try {
      setList(await myBookings());
    } catch (e) {
      setLoadError(e instanceof LiveError ? e.message : 'No pudimos cargar tus horas.');
      setList([]);
    }
  }, []);

  useEffect(() => {
    if (BOOKINGS_ENABLED) void load();
    else setList([]);
  }, [load]);

  const now = Date.now();
  const active = (b: MyBooking) => b.status === 'confirmed' || b.status === 'pending';
  const upcoming = (list ?? []).filter((b) => b.start.getTime() > now && active(b)).sort((a, b) => a.start.getTime() - b.start.getTime());
  const past = (list ?? []).filter((b) => !(b.start.getTime() > now && active(b)));

  const doCancel = async () => {
    if (!cancel) return;
    setCancelling(true);
    setCancelError('');
    try {
      await cancelBooking(cancel.id);
      setCancel(null);
      notifyBookingsChanged();
      await load();
    } catch (e) {
      setCancelError(e instanceof LiveError ? e.message : 'No pudimos cancelar la hora. Intenta de nuevo.');
    } finally {
      setCancelling(false);
    }
  };

  const row = (bk: MyBooking, isPast: boolean) => {
    const biz = businesses.find((x) => x.id === bk.businessSlug);
    const st = STATUS[bk.status];
    return (
      <article key={bk.id} className={'card booking' + (isPast ? ' past' : '')}>
        {biz ? <Photo b={biz} className="booking-photo" /> : <div className="booking-photo" />}
        <div className="booking-body">
          <p className="booking-when">
            <Icon name="calendar" size={16} /> {formatDateLong(bk.start)}, {formatTime(bk.start)}
          </p>
          <h2 className="h3">{biz ? <Link href={href({ name: 'business', id: biz.id })}>{bk.businessName}</Link> : bk.businessName}</h2>
          <p className="muted small">
            {bk.services.join(' + ')} · con {bk.staffName}
            {biz?.address ? ` · ${biz.address}` : ''}
          </p>
          <span className={'badge ' + st.tone}>{st.text}</span> <span className="muted small">
            {formatCLP(bk.total)} · pagas en el local · ID <b className="short-code">{bk.shortCode}</b>
          </span>
        </div>
        <div className="booking-actions">
          {biz && (
            <Link className={'btn sm ' + (isPast ? 'sec' : 'white')} href={isPast ? againHref(biz, bk) : href({ name: 'book', id: biz.id })}>
              {isPast ? 'Volver a reservar' : 'Reservar otra'}
            </Link>
          )}
          {!isPast && (
            <button type="button" className="btn ghost sm danger" onClick={() => (setCancelError(''), setCancel(bk))}>
              Cancelar
            </button>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="container page narrow">
      <h1 className="h1">Mis horas</h1>
      {list === null ? (
        <p className="muted" aria-busy="true">
          Cargando tus horas…
        </p>
      ) : loadError ? (
        <Empty
          title="No pudimos cargar tus horas"
          text={loadError}
          action={
            <button type="button" className="btn" onClick={() => void load()}>
              Reintentar
            </button>
          }
        />
      ) : list.length === 0 ? (
        <Empty
          title="Aún no tienes horas reservadas"
          text={
            BOOKINGS_ENABLED
              ? 'Cuando reserves con el correo de tu cuenta, tus horas aparecen aquí, también las que hiciste sin cuenta.'
              : 'Las reservas todavía no están activas en esta versión de la web.'
          }
          action={
            <Link className="btn" href={href({ name: 'home' })}>
              Buscar un lugar
            </Link>
          }
        />
      ) : (
        <>
          <h2 className="h3 list-title">Próximas</h2>
          {upcoming.length ? upcoming.map((b) => row(b, false)) : <p className="muted">No tienes horas próximas.</p>}
          {past.length > 0 && (
            <>
              <h2 className="h3 list-title">Anteriores y canceladas</h2>
              {past.map((b) => row(b, true))}
            </>
          )}
        </>
      )}
      {cancel && (
        <Modal title="¿Cancelar esta hora?" onClose={() => !cancelling && setCancel(null)}>
          <p>
            {cancel.businessName}, {formatDateLong(cancel.start)} a las {formatTime(cancel.start)}. La hora queda libre para otra persona.
          </p>
          {cancelError && (
            <p className="help err" role="alert">
              {cancelError}
            </p>
          )}
          <div className="row end">
            <button type="button" className="btn white" onClick={() => setCancel(null)} disabled={cancelling}>
              No, mantener
            </button>
            <button type="button" className="btn danger-fill" onClick={() => void doCancel()} disabled={cancelling}>
              {cancelling ? 'Cancelando…' : 'Sí, cancelar'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
