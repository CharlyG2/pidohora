// De dónde salen los negocios que muestra la web. Solo se usa en el servidor (al generar las páginas).
//
// - Si están configuradas NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, se leen de
//   Supabase con la llave pública: la base solo entrega negocios publicados (RLS), nunca clientes ni reservas.
// - Si no, se usan los datos de ejemplo de @pidohora/core y la web lo avisa (isDemo).

import 'server-only';
import { cache } from 'react';
import { seedBusinesses, type Business } from '@pidohora/core/data';
import { PUBLIC_BUSINESS_SELECT, toBusiness, type DbBusiness } from './supabase-map';

export type Source = { businesses: Business[]; isDemo: boolean };

function supabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url: url.replace(/\/$/, ''), key } : null;
}

async function fromSupabase(url: string, key: string): Promise<Business[]> {
  const qs = new URLSearchParams({ select: PUBLIC_BUSINESS_SELECT, is_published: 'eq.true', order: 'name' });
  const res = await fetch(`${url}/rest/v1/businesses?${qs}`, {
    headers: { apikey: key, Accept: 'application/json' },
    // Las páginas se regeneran cada 5 minutos con lo nuevo de la base.
    next: { revalidate: 300 },
  });
  if (!res.ok) {
    // Sin detalles de la respuesta en el mensaje: puede traer información interna.
    throw new Error(`No se pudieron leer los negocios desde Supabase (HTTP ${res.status}).`);
  }
  const rows = (await res.json()) as DbBusiness[];
  return rows.map(toBusiness);
}

/** Todos los negocios publicados. Se calcula una vez por página generada. */
export const getSource = cache(async (): Promise<Source> => {
  const cfg = supabaseConfig();
  if (!cfg) return { businesses: seedBusinesses, isDemo: true };
  // En el proyecto de desarrollo los negocios cargados son de ejemplo (supabase/demo): la web lo sigue avisando.
  return { businesses: await fromSupabase(cfg.url, cfg.key), isDemo: process.env.NEXT_PUBLIC_SAMPLE_BUSINESSES === '1' };
});

export async function getBusiness(id: string): Promise<Business | undefined> {
  const { businesses } = await getSource();
  return businesses.find((b) => b.id === id);
}
