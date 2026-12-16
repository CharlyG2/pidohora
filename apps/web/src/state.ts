// Estado de la página web: dónde está la persona (se guarda en este navegador) y la navegación.
// Las reservas ya no se guardan aquí: viven en Supabase (ver src/lib/live.ts).

'use client';

import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { type Business } from '@pidohora/core/data';
import { businessPoint, distanceKm, findComuna, nearestComuna, NEARBY_KM } from '@pidohora/core/location';
import { myBookings } from './lib/live';
import { BOOKINGS_ENABLED } from './site';

export type Place = { source: 'gps' | 'comuna'; label: string; lat: number; lng: number };

type State = { place: Place | null; upcoming: number };

const KEY = 'pidohora-web-v1';
const DEFAULT_PLACE: Place = (() => {
  const c = findComuna('Providencia')!;
  return { source: 'comuna', label: c.name, lat: c.lat, lng: c.lng };
})();

const EMPTY: State = { place: null, upcoming: 0 };

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      // Solo se guarda la ubicación. Versiones anteriores guardaban reservas, nombre y teléfono en el
      // navegador: se borran al leer, porque ahora las reservas viven en Supabase.
      const saved = JSON.parse(raw) as { place?: Place | null } & Record<string, unknown>;
      if ('bookings' in saved || 'name' in saved || 'phone' in saved) localStorage.setItem(KEY, JSON.stringify({ place: saved.place ?? null }));
      return { ...EMPTY, place: saved.place ?? null };
    }
  } catch {
    /* sin almacenamiento: seguimos con lo de fábrica */
  }
  return EMPTY;
}

// En el servidor (y en el primer dibujo del navegador) el estado es el vacío, para que el HTML
// generado coincida con lo que dibuja React al despertar. Lo guardado se lee justo después (hydrateState).
let state: State = EMPTY;
let hydrated = false;
const listeners = new Set<() => void>();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify({ place: state.place }));
  } catch {
    /* ignorar */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Lee lo guardado en este navegador. Se llama una vez, al cargar la página. */
export function hydrateState() {
  if (hydrated) return;
  hydrated = true;
  state = load();
  listeners.forEach((l) => l());
  notifyBookingsChanged();
}

/** Vuelve a contar las horas próximas de esta persona (para el número junto a "Mis horas"). */
export function notifyBookingsChanged() {
  if (!BOOKINGS_ENABLED) return;
  myBookings()
    .then((list) => {
      const now = Date.now();
      set({ upcoming: list.filter((b) => b.start.getTime() > now && (b.status === 'confirmed' || b.status === 'pending')).length });
    })
    .catch(() => {
      /* sin conexión: no se muestra el número */
    });
}

export function useAppState() {
  return useSyncExternalStore(subscribe, () => state, () => EMPTY);
}

export const actions = {
  setComuna(name: string) {
    const c = findComuna(name);
    if (c) set({ place: { source: 'comuna', label: c.name, lat: c.lat, lng: c.lng } });
  },
  /** Pide la ubicación al navegador. Devuelve un mensaje de error en español, o null si funcionó. */
  locate(): Promise<string | null> {
    return new Promise((resolve) => {
      if (!('geolocation' in navigator)) return resolve('Tu navegador no permite compartir la ubicación. Elige tu comuna.');
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude: lat, longitude: lng } = pos.coords;
          set({ place: { source: 'gps', label: nearestComuna(lat, lng).name, lat, lng } });
          resolve(null);
        },
        (err) =>
          resolve(
            err.code === err.PERMISSION_DENIED
              ? 'No nos diste permiso para ver tu ubicación. Puedes elegir tu comuna.'
              : 'No pudimos encontrar tu ubicación. Intenta de nuevo o elige tu comuna.',
          ),
        { timeout: 10000, maximumAge: 300000 },
      );
    });
  },
};

/** Lugar actual (o Providencia si la persona aún no elige). */
export function usePlace() {
  const { place } = useAppState();
  return { place: place ?? DEFAULT_PLACE, chosen: !!place };
}

export function useDistance() {
  const { place } = usePlace();
  return (b: Business) => {
    const p = businessPoint(b);
    return p ? distanceKm(place.lat, place.lng, p.lat, p.lng) : Infinity;
  };
}

export function isNear(km: number) {
  return km <= NEARBY_KM;
}

const BusinessesContext = createContext<Business[]>([]);
export const BusinessesProvider = BusinessesContext.Provider;

/** Negocios publicados. Vienen del servidor (Supabase o datos de ejemplo, ver src/lib/data.ts). */
export function useBusinesses() {
  return useContext(BusinessesContext);
}

export function useBusiness(id: string) {
  return useBusinesses().find((b) => b.id === id);
}

/** Ofertas de ejemplo (solo para los negocios de ejemplo sin base de datos). */
const promos: Record<string, { title: string; off: number; serviceId?: string }> = {
  'barberia-el-corte': { title: '20% en tu primer corte', off: 20 },
  'nails-studio': { title: 'Semipermanente + diseño a precio de semipermanente', off: 15 },
  'spa-zen': { title: 'Masaje en pareja 25% off de lunes a jueves', off: 25 },
  'peluqueria-canina': { title: 'Baño gratis en tu quinta visita', off: 10 },
  'box-fit': { title: 'Primera clase gratis', off: 100 },
};

/**
 * Oferta de un negocio. Las ofertas todavía no existen en la base de datos: a un negocio que viene de
 * Supabase no se le muestra ninguna, porque el precio que cobra la base no la incluiría.
 */
export function promoOf(b: Business) {
  return b.dbId ? undefined : promos[b.id];
}

// ---------- Direcciones de la web ----------

export type Route =
  | { name: 'home' }
  | { name: 'search'; q: string; cat: string }
  | { name: 'business'; id: string }
  | {
      name: 'book';
      id: string;
      service?: string;
      /** Profesional ya elegido (M-7, "Volver a reservar"). */
      pro?: string;
      /** "Volver a reservar": qué ya no está activo ("servicio", "profesional" o ambos, separados por coma). */
      again?: string;
    }
  | { name: 'mine' }
  | { name: 'myData' }
  | { name: 'login'; back?: string }
  | { name: 'pro' }
  | { name: 'pricing' }
  | { name: 'contact' }
  | { name: 'privacy' }
  | { name: 'terms' }
  | { name: 'soon'; what: 'negocios' | 'app' };

/** Dirección de cada página, sin el prefijo de publicación (next/link lo agrega solo). */
export function href(r: Route): string {
  switch (r.name) {
    case 'home':
      return '/';
    case 'search': {
      const qs = new URLSearchParams();
      if (r.q) qs.set('q', r.q);
      if (r.cat) qs.set('cat', r.cat);
      const s = qs.toString();
      return '/buscar' + (s ? '?' + s : '');
    }
    case 'business':
      return '/negocio/' + encodeURIComponent(r.id);
    case 'book': {
      const qs = new URLSearchParams();
      if (r.service) qs.set('servicio', r.service);
      if (r.pro) qs.set('profesional', r.pro);
      if (r.again) qs.set('repetir', r.again);
      const s = qs.toString();
      return '/reservar/' + encodeURIComponent(r.id) + (s ? '?' + s : '');
    }
    case 'mine':
      return '/mis-horas';
    case 'myData':
      return '/mis-datos';
    case 'login':
      return '/entrar' + (r.back ? '?volver=' + encodeURIComponent(r.back) : '');
    case 'pro':
      return '/negocios';
    case 'pricing':
      return '/precios';
    case 'contact':
      return '/contacto';
    case 'privacy':
      return '/privacidad';
    case 'terms':
      return '/terminos';
    case 'soon':
      return '/pronto/' + r.what;
  }
}

// Cuántas páginas se han visto en esta visita, para saber si "Volver" tiene a dónde volver.
let pagesSeen = 0;
export function notePageView() {
  pagesSeen += 1;
}
export function canGoBack() {
  if (pagesSeen > 1) return true;
  try {
    return !!document.referrer && new URL(document.referrer).origin === location.origin;
  } catch {
    return false;
  }
}

/** Navegar desde código (por ejemplo, al enviar el buscador). */
export function useGo() {
  const router = useRouter();
  return (r: Route) => router.push(href(r));
}

/** Si el ancho de la ventana es de celular. En el servidor se asume computador. */
export function useIsMobile() {
  const q = '(max-width: 760px)';
  const [m, setM] = useState(false);
  useEffect(() => {
    const mq = matchMedia(q);
    const on = () => setM(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return m;
}

/** Fecha de hoy solo en el navegador (null al generar la página), para no fijar "hoy" al compilar. */
export function useToday() {
  const [d, setD] = useState<Date | null>(null);
  useEffect(() => setD(new Date()), []);
  return d;
}
