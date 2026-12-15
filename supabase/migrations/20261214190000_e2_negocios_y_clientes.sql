-- PidoHora · Etapa 2 (1 de 3): negocios y fichas de clientes
-- Pedido "página de contacto y base de datos de la Etapa 2" (14-12-2026), puntos:
--   E2-10 sin plan de $5.990 y negocios que se archivan en vez de borrarse
--   E2-2  teléfono en un solo formato, sin teléfono único por negocio, ajuste "pedir teléfono obligatorio"
--   E2-5  notas internas en una tabla aparte (customer_notes)
--   E2-6  consentimientos del cliente con fecha
-- Ver docs/base-de-datos.md.

-- ───────────────────────── E2-10. Sin plan pagado ─────────────────────────
-- El modelo de precios aprobado (01-12-2026) no tiene mensualidad: el plan "base" queda inactivo.
-- No se borra para no romper suscripciones que ya existan en desarrollo.
update public.plans set is_active = false where id = 'base';

-- ───────────────────────── E2-10. Archivar negocios ─────────────────────────

alter table public.businesses
  add column archived_at timestamptz,
  -- E2-2: si está encendido, el cliente debe dar su teléfono para reservar.
  add column require_customer_phone boolean not null default false;

-- Un negocio archivado no puede estar publicado: así desaparece del público sin tocar las políticas.
update public.businesses set is_published = false where archived_at is not null;
alter table public.businesses
  add constraint businesses_archived_not_published check (archived_at is null or not is_published);

-- Dueño y admin editan su negocio, pero solo estas columnas: archivar es una función aparte
-- (solo el dueño) y nadie puede cambiar quién lo creó.
revoke update on public.businesses from authenticated;
grant update (
  name, slug, category, description, phone, timezone, is_published,
  cancellation_window_minutes, min_advance_minutes, max_advance_days, require_customer_phone
) on public.businesses to authenticated;

create function public.archive_business(p_business_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role(p_business_id, array['owner']::public.member_role[]) then
    raise exception 'Solo el dueño puede archivar el negocio.' using errcode = 'PH001';
  end if;
  update public.businesses
     set archived_at = coalesce(archived_at, now()), is_published = false
   where id = p_business_id;
end;
$$;
revoke all on function public.archive_business(uuid) from public, anon;
grant execute on function public.archive_business(uuid) to authenticated;

-- Nada borra negocios, reservas, su historial, pagos ni transacciones. Las funciones del servidor
-- cancelan o archivan; este freno protege incluso ante un error en una función o una consulta directa.
create function private.forbid_delete() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'Los registros de % no se borran: se archivan o se cancelan.', tg_table_name using errcode = 'PH001';
end;
$$;
create trigger businesses_no_delete before delete on public.businesses for each row execute function private.forbid_delete();
create trigger bookings_no_delete before delete on public.bookings for each row execute function private.forbid_delete();
create trigger booking_events_no_delete before delete on public.booking_events for each row execute function private.forbid_delete();
create trigger payments_no_delete before delete on public.payments for each row execute function private.forbid_delete();
create trigger transactions_no_delete before delete on public.transactions for each row execute function private.forbid_delete();
revoke all on function private.forbid_delete() from public;

-- ───────────────────────── E2-2. Teléfono en un solo formato ─────────────────────────
-- "9 1234 5678", "+56 9 1234 5678" y "56912345678" quedan como "+56912345678".
-- Números de otros países se aceptan si vienen con "+" y código de país. Devuelve null si no es válido.

create function private.normalize_phone(p_phone text)
returns text
language plpgsql immutable set search_path = '' as $$
declare
  v_digits text;
begin
  if p_phone is null or trim(p_phone) = '' then
    return null;
  end if;
  if p_phone !~ '^\s*\+?[0-9 ().-]+$' then
    return null;
  end if;
  v_digits := regexp_replace(p_phone, '[^0-9]', '', 'g');
  if char_length(v_digits) = 9 and left(p_phone, 1) <> '+' then
    return '+56' || v_digits;                       -- 9 1234 5678 · 2 2345 6789
  end if;
  if char_length(v_digits) = 11 and left(v_digits, 2) = '56' then
    return '+' || v_digits;                         -- 56912345678 · +56 9 1234 5678
  end if;
  if trim(p_phone) like '+%' and v_digits ~ '^[1-9][0-9]{7,14}$' then
    return '+' || v_digits;                         -- otros países, formato internacional
  end if;
  return null;
end;
$$;
revoke all on function private.normalize_phone(text) from public;
grant execute on function private.normalize_phone(text) to anon, authenticated;

-- Cada ficha guarda el teléfono normalizado y el correo en minúsculas, venga de donde venga.
create function private.customers_normalize() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.phone is not null and trim(new.phone) <> '' then
    new.phone := private.normalize_phone(new.phone);
    if new.phone is null then
      raise exception 'Revisa el teléfono: escríbelo como 9 1234 5678 o con el código de país.' using errcode = 'PH002';
    end if;
  else
    new.phone := null;
  end if;
  if new.email is not null then
    new.email := nullif(lower(trim(new.email)), '');
  end if;
  return new;
end;
$$;
revoke all on function private.customers_normalize() from public;

-- Los teléfonos que ya existen se pasan al formato nuevo (si alguno no se entiende, se deja como estaba).
update public.customers
   set phone = coalesce(private.normalize_phone(phone), phone), email = lower(trim(email))
 where phone is not null or email is not null;

create trigger customers_normalize before insert or update of phone, email on public.customers
  for each row execute function private.customers_normalize();

-- Ya no hay teléfono único por negocio: un invitado puede reservar con un teléfono que el negocio
-- ya tenía. La búsqueda por teléfono sigue siendo rápida con un índice normal.
drop index public.customers_business_phone_key;
create index customers_business_phone_idx on public.customers (business_id, phone) where phone is not null;
create index customers_email_idx on public.customers (lower(email)) where email is not null;

-- ───────────────────────── E2-6. Consentimientos ─────────────────────────
-- Cada uno con su fecha. WhatsApp y promociones parten apagados (null) y solo se encienden si la
-- persona los acepta al reservar. Los correos de confirmación, recordatorio y cancelación no
-- dependen de esto: son parte del servicio.

alter table public.customers
  add column privacy_accepted_at timestamptz,
  add column whatsapp_opt_in_at timestamptz,
  add column marketing_opt_in_at timestamptz;

-- El negocio puede crear y corregir fichas, pero no marcar consentimientos por el cliente ni
-- asignar una ficha a la cuenta de otra persona.
revoke insert, update on public.customers from authenticated;
grant insert (business_id, full_name, phone, email) on public.customers to authenticated;
grant update (full_name, phone, email) on public.customers to authenticated;

-- ───────────────────────── E2-5. Notas internas aparte ─────────────────────────
-- Lo que el negocio escribe sobre un cliente. El cliente nunca las ve: su ficha ya no tiene notas.

create table public.customer_notes (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  customer_id uuid not null,
  author_id uuid references auth.users (id) on delete set null,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (customer_id, business_id) references public.customers (id, business_id) on delete cascade
);
create index customer_notes_customer_idx on public.customer_notes (customer_id, created_at desc);
create index customer_notes_business_idx on public.customer_notes (business_id);
create trigger customer_notes_updated_at before update on public.customer_notes
  for each row execute function private.set_updated_at();

alter table public.customer_notes enable row level security;

create policy "el negocio ve las notas de sus clientes" on public.customer_notes
  for select to authenticated using (private.is_member(business_id));
create policy "el negocio escribe notas a su nombre" on public.customer_notes
  for insert to authenticated with check (private.is_member(business_id) and author_id = auth.uid());
create policy "el autor o dueño y admin editan notas" on public.customer_notes
  for update to authenticated
  using (private.is_member(business_id) and (author_id = auth.uid() or private.is_manager(business_id)))
  with check (private.is_member(business_id));
create policy "el autor o dueño y admin borran notas" on public.customer_notes
  for delete to authenticated
  using (private.is_member(business_id) and (author_id = auth.uid() or private.is_manager(business_id)));

revoke all on public.customer_notes from anon;
revoke truncate, references, trigger on public.customer_notes from authenticated;
revoke update on public.customer_notes from authenticated;
grant update (body) on public.customer_notes to authenticated;

-- Las notas que ya existen pasan a la tabla nueva sin perderse (autor desconocido, fecha de la ficha).
insert into public.customer_notes (business_id, customer_id, body, created_at, updated_at)
select c.business_id, c.id, c.notes, c.updated_at, c.updated_at
from public.customers c
where trim(c.notes) <> '';

alter table public.customers drop column notes;
