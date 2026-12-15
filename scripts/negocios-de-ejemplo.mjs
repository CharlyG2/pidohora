// Genera supabase/demo/negocios-de-ejemplo.sql a partir de los negocios de ejemplo de @pidohora/core.
// Ese SQL carga los mismos negocios en el proyecto de desarrollo (Pidohora-dev) para probar reservas
// reales. NO es una migración: nunca se aplica en producción.
// Uso: node --experimental-strip-types scripts/negocios-de-ejemplo.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const { seedBusinesses } = await import(root + 'packages/core/src/data.ts');

const hhmm = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
const data = seedBusinesses.map((b) => ({
  slug: b.id, name: b.name, category: b.category, description: b.description, phone: b.phone ?? null,
  address: b.address, comuna: b.comuna, lat: b.lat ?? null, lng: b.lng ?? null,
  hours: Object.entries(b.hours).filter(([, h]) => h).map(([d, h]) => ({ d: Number(d), o: hhmm(h.open), c: hhmm(h.close) })),
  services: b.services.map((s) => ({ n: s.name, m: s.durationMin, p: s.price })),
  staff: b.professionals.map((p) => ({ n: p.name, r: p.role, c: p.color })),
}));
const json = JSON.stringify(data).replace(/'/g, "''");

const sql = `-- Negocios DE EJEMPLO para el proyecto de desarrollo (Pidohora-dev). NO es una migración.
-- Generado por scripts/negocios-de-ejemplo.mjs desde packages/core/src/data.ts. No editar a mano.
-- Se puede correr más de una vez: un negocio que ya existe (mismo link) no se vuelve a crear.
-- Cada profesional atiende en el horario del negocio y hace todos sus servicios.
do $$
declare
  b jsonb; x jsonb; i integer; v_biz uuid; v_branch uuid; v_staff uuid;
begin
  for b in select * from jsonb_array_elements('${json}'::jsonb) loop
    continue when exists (select 1 from public.businesses where slug = b->>'slug');
    insert into public.businesses (slug, name, category, description, phone, is_published)
    values (b->>'slug', b->>'name', b->>'category', b->>'description', b->>'phone', true) returning id into v_biz;
    insert into public.branches (business_id, address, comuna, lat, lng)
    values (v_biz, b->>'address', b->>'comuna', (b->>'lat')::float8, (b->>'lng')::float8) returning id into v_branch;
    for x in select * from jsonb_array_elements(b->'hours') loop
      insert into public.opening_hours (business_id, branch_id, weekday, opens, closes)
      values (v_biz, v_branch, (x->>'d')::smallint, (x->>'o')::time, (x->>'c')::time);
    end loop;
    i := 0;
    for x in select * from jsonb_array_elements(b->'services') loop
      insert into public.services (business_id, name, duration_minutes, price_clp, sort_order)
      values (v_biz, x->>'n', (x->>'m')::int, (x->>'p')::int, i);
      i := i + 1;
    end loop;
    i := 0;
    for x in select * from jsonb_array_elements(b->'staff') loop
      insert into public.staff (business_id, display_name, role_title, color, sort_order)
      values (v_biz, x->>'n', x->>'r', x->>'c', i) returning id into v_staff;
      insert into public.staff_services (business_id, staff_id, service_id)
      select v_biz, v_staff, s.id from public.services s where s.business_id = v_biz;
      insert into public.staff_schedules (business_id, staff_id, branch_id, weekday, starts, ends)
      select v_biz, v_staff, v_branch, o.weekday, o.opens, o.closes from public.opening_hours o where o.branch_id = v_branch;
      i := i + 1;
    end loop;
  end loop;
end $$;
`;
writeFileSync(root + 'supabase/demo/negocios-de-ejemplo.sql', sql);
console.log(`Listo: ${seedBusinesses.length} negocios en supabase/demo/negocios-de-ejemplo.sql`);
