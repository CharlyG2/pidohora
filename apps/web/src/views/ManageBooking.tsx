'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { formatDateLong, formatTime, nextDays } from '@pidohora/core/utils';
import { Icon } from '../icons';
import { bookingByToken, busyIntervals, cancelByToken, LiveError, rescheduleByToken, type Busy, type LinkedBooking } from '../lib/live';
import { BOOKINGS_ENABLED } from '../site';
import { bookableDays, freeSlots, windowText, type Slot } from '../slots';
import { href, notifyBookingsChanged, useBusiness } from '../state';
import { Empty, Modal } from '../ui';
import { DayPicker, SlotGroups } from './Booking';

const STATUS: Record<LinkedBooking['status'], string> = {
  pending: 'Por confirmar',
  confirmed: 'Confirmada',
  completed: 'Atendida',
  cancelled: 'Cancelada',
  no_show: 'No asististe',
};

/** Ver, cambiar o cancelar una reserva con el link secreto, sin iniciar sesión (E2-3). */
export default function ManageBooking({ token, action = null }: { token: string; action?: 'editar' | 'cancelar' | null }) {
  const [bk, setBk] = useState<LinkedBooking | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setBk(await bookingByToken(token));
    } catch (e) {
      setError(e instanceof LiveError ? e.message : 'No pudimos cargar la reserva.');
    }
  }, [token]);

  useEffect(() => {
    if (!BOOKINGS_ENABLED) setError('Las reservas todavía no están activas en esta versión de la web.');
    else if (!token) setError('A este link le falta el código de la reserva. Ábrelo completo, tal como lo guardaste.');
    else void load();
  }, [token, load]);

  if (error) {
    return (
      <div className="container page narrow">
        <Empty
          title={error === 'No encontramos la reserva.' ? 'No encontramos la reserva' : 'No pudimos abrir tu reserva'}
          text={error === 'No encontramos la reserva.' ? 'Revisa que el link esté completo, tal como lo guardaste.' : error}
          action={
            <Link className="btn" href={href({ name: 'home' })}>
              Volver al inicio
            </Link>
          }
        />
      </div>
    );
  }
  if (!bk) {
    return (
      <div className="container page narrow">
        <p className="muted" aria-busy="true">
          Cargando tu reserva…
        </p>
      </div>
    );
  }
  return (
    <BookingCard
      bk={bk}
      token={token}
      action={notice ? null : action}
      notice={notice}
      onChanged={async (msg) => {
        setNotice(msg);
        notifyBookingsChanged();
        await load();
      }}
    />
  );
}

function BookingCard({
  bk,
  token,
  action,
  notice,
  onChanged,
}: {
  bk: LinkedBooking;
  token: string;
  action: 'editar' | 'cancelar' | null;
  notice: string;
  onChanged: (msg: string) => Promise<void>;
}) {
  const b = useBusiness(bk.businessSlug);
  const [mode, setMode] = useState<'view' | 'move' | 'cancel'>('view');
  const [actionError, setActionError] = useState('');
  const [working, setWorking] = useState(false);
  const active = bk.status === 'confirmed' || bk.status === 'pending';
  const windowMin = b?.rules?.cancelWindowMin ?? 120;
  const canChange = active && bk.start.getTime() - Date.now() > windowMin * 60_000;

  // Al llegar desde el botón "Editar" o "Cancelar" del correo, se abre ese paso una sola vez.
  // Cancelar igual pide confirmar con "Sí, cancelar": abrir el link no cancela nada.
  const [actionUsed, setActionUsed] = useState(false);
  useEffect(() => {
    if (actionUsed || !action || !canChange) return;
    if (action === 'cancelar') {
      setMode('cancel');
      setActionUsed(true);
    } else if (b?.dbId) {
      setMode('move');
      setActionUsed(true);
    }
  }, [action, actionUsed, canChange, b?.dbId]);

  const run = async (fn: () => Promise<void>, msg: string) => {
    setWorking(true);
    setActionError('');
    try {
      await fn();
      setMode('view');
      await onChanged(msg);
    } catch (e) {
      setActionError(e instanceof LiveError ? e.message : 'Algo salió mal. Intenta de nuevo.');
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="container page narrow">
      <h1 className="h1">Tu reserva</h1>
      {notice && (
        <p className="note ok" role="status">
          <Icon name="check" size={16} /> {notice}
        </p>
      )}
      <div className="card">
        <dl className="summary-list">
          <div>
            <dt>Lugar</dt>
            <dd>{b ? <Link href={href({ name: 'business', id: b.id })}>{bk.businessName}</Link> : bk.businessName}</dd>
          </div>
          <div>
            <dt>Cuándo</dt>
            <dd>
              {formatDateLong(bk.start)}, {formatTime(bk.start)}
            </dd>
          </div>
          <div>
            <dt>Con</dt>
            <dd>{bk.staffName}</dd>
          </div>
          <div>
            <dt>Servicios</dt>
            <dd>{bk.services.join(' + ')}</dd>
          </div>
          <div>
            <dt>ID de la reserva</dt>
            <dd>
              <b className="short-code">{bk.shortCode}</b>
            </dd>
          </div>
          <div>
            <dt>Estado</dt>
            <dd>
              <span className={'badge ' + (active ? 'ok' : 'bad')}>{STATUS[bk.status]}</span>
            </dd>
          </div>
        </dl>
        {active && mode === 'view' && (
          <>
            {canChange ? (
              <div className="row manage-actions">
                {b?.dbId && (
                  <button type="button" className="btn" onClick={() => (setActionError(''), setMode('move'))}>
                    <Icon name="calendar" size={18} /> Cambiar hora
                  </button>
                )}
                <button type="button" className="btn white danger" onClick={() => (setActionError(''), setMode('cancel'))}>
                  Cancelar hora
                </button>
              </div>
            ) : (
              <p className="note">
                Ya no puedes cambiar ni cancelar desde aquí: el negocio permite hacerlo hasta {windowText(windowMin)} antes. Escríbele directamente.
              </p>
            )}
            <p className="muted small">Puedes cambiar o cancelar hasta {windowText(windowMin)} antes.</p>
          </>
        )}
      </div>

      {mode === 'move' && b && <MovePicker b={b} bk={bk} working={working} error={actionError} onCancel={() => setMode('view')} onPick={(s) => run(() => rescheduleByToken(token, s.time), 'Listo, cambiamos tu hora.')} />}

      {mode === 'cancel' && (
        <Modal title="¿Cancelar esta hora?" onClose={() => !working && setMode('view')}>
          <p>La hora queda libre para otra persona. Esto no se puede deshacer.</p>
          {actionError && (
            <p className="help err" role="alert">
              {actionError}
            </p>
          )}
          <div className="row end">
            <button type="button" className="btn white" onClick={() => setMode('view')} disabled={working}>
              No, mantener
            </button>
            <button type="button" className="btn danger-fill" disabled={working} onClick={() => void run(() => cancelByToken(token), 'Tu hora quedó cancelada.')}>
              {working ? 'Cancelando…' : 'Sí, cancelar'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function MovePicker({
  b,
  bk,
  working,
  error,
  onCancel,
  onPick,
}: {
  b: NonNullable<ReturnType<typeof useBusiness>>;
  bk: LinkedBooking;
  working: boolean;
  error: string;
  onCancel: () => void;
  onPick: (s: Slot) => void;
}) {
  const days = useMemo(() => nextDays(bookableDays(b)), [b]);
  const [day, setDay] = useState<Date | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [busy, setBusy] = useState<Busy[] | null>(null);
  const [busyError, setBusyError] = useState('');

  useEffect(() => {
    const from = new Date();
    busyIntervals(b.dbId!, from, new Date(from.getTime() + 15 * 86_400_000)).then(setBusy, (e) =>
      setBusyError(e instanceof LiveError ? e.message : 'No pudimos cargar las horas libres.'),
    );
  }, [b.dbId]);

  // Mismo profesional y misma duración; la reserva actual no cuenta como ocupada.
  const slots = day && busy ? freeSlots(b, [bk.staffId], day, bk.blockedMin, busy, { staffId: bk.staffId, start: bk.start }) : [];
  return (
    <section className="card step">
      <h2 className="h3">Elige la nueva hora con {bk.staffName}</h2>
      <DayPicker b={b} days={days} day={day} onPick={(d) => (setDay(d), setSlot(null))} />
      {busyError && <p className="note">{busyError}</p>}
      {!day && <p className="muted">Elige un día.</p>}
      {day && busy && slots.length === 0 && <p className="note">No quedan horas libres este día. Prueba con otro.</p>}
      {day && busy && (
        <SlotGroups
          groups={[
            ['Mañana', slots.filter((s) => s.time.getHours() < 13)],
            ['Tarde', slots.filter((s) => s.time.getHours() >= 13)],
          ]}
          selected={slot}
          onPick={setSlot}
        />
      )}
      {error && (
        <p className="help err" role="alert">
          {error}
        </p>
      )}
      <div className="row end">
        <button type="button" className="btn white" onClick={onCancel} disabled={working}>
          Volver
        </button>
        <button type="button" className="btn" disabled={!slot || working} onClick={() => slot && onPick(slot)}>
          {working ? 'Guardando…' : slot ? `Cambiar a las ${formatTime(slot.time)}` : 'Elige una hora'}
        </button>
      </div>
    </section>
  );
}
