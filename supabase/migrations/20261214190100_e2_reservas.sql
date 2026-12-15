-- PidoHora · Etapa 2 (2 de 3): reservas de invitado, link de gestión y avisos por correo
-- Puntos del pedido de la Etapa 2 (14-12-2026):
--   E2-1  reserva de invitado con sesión anónima de Supabase (el captcha se activa en Auth, ver docs)
--   E2-2  teléfono obligatorio si el negocio lo pide; recepción encuentra la ficha por teléfono
--   E2-3  link secreto para ver, cancelar o mover la reserva sin iniciar sesión
--   E2-6  consentimientos al reservar
--   E2-7  avisos por correo de cada movimiento y recordatorio el día anterior
--   E2-9  límite de 3 horas futuras contado también por correo y teléfono
--   E2-10 crear un negocio ya no crea una suscripción; un negocio archivado no recibe reservas
-- Errores: PH001 sin permiso · PH002 dato inválido · PH003 fuera de horario · PH004 hora ocupada
--          PH005 fuera de plazo · PH006 no encontrado

create extension if not exists pgcrypto with schema extensions;

-- ───────────────────────── Sesión anónima ─────────────────────────
-- Supabase marca las sesiones anónimas en el token (is_anonymous). Como respaldo se revisa también
-- el usuario en auth.users.

create function private.is_anonymous()
returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)
      or exists (select 1 from auth.users u where u.id = auth.uid() and u.is_anonymous);
$$;
revoke all on function private.is_anonymous() from public;
grant execute on function private.is_anonymous() to anon, authenticated;

-- ───────────────────────── E2-10. Crear negocio sin suscripción ─────────────────────────

create or replace function public.create_business(
  p_name text,
  p_slug text,
  p_category text,
  p_timezone text default 'America/Santiago'
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_business uuid;
begin
  if v_user is null or private.is_anonymous() then
    raise exception 'Necesitas una cuenta para crear un negocio.' using errcode = 'PH001';
  end if;
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = p_timezone) then
    raise exception 'Zona horaria desconocida: %', p_timezone using errcode = 'PH002';
  end if;
  -- Límite simple contra abuso: una persona no puede crear decenas de negocios.
  if (select count(*) from public.memberships m where m.user_id = v_user and m.role = 'owner') >= 5 then
    raise exception 'Llegaste al máximo de negocios por cuenta. Escríbenos si necesitas más.' using errcode = 'PH001';
  end if;

  insert into public.businesses (name, slug, category, timezone, created_by)
  values (trim(p_name), lower(trim(p_slug)), p_category, p_timezone, v_user)
  returning id into v_business;

  insert into public.memberships (business_id, user_id, role) values (v_business, v_user, 'owner');
  insert into public.branches (business_id) values (v_business);

  return v_business;
exception
  when unique_violation then
    raise exception 'Ese link ya está en uso. Prueba con otro nombre.' using errcode = 'PH002';
  when check_violation then
    raise exception 'Revisa el nombre, el link (solo minúsculas, números y guiones) y el rubro.' using errcode = 'PH002';
end;
$$;

-- ───────────────────────── E2-3. Códigos del link de gestión ─────────────────────────
-- Se guarda solo el hash SHA-256 del código, nunca el código. Una reserva puede tener más de uno:
-- el que ve la persona al reservar y el que viaja en cada correo (lo genera quien envía el correo).
-- Nadie lee esta tabla desde la web: solo las funciones de abajo.

create table public.booking_access_tokens (
  token_hash bytea primary key check (octet_length(token_hash) = 32),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index booking_access_tokens_booking_idx on public.booking_access_tokens (booking_id);
alter table public.booking_access_tokens enable row level security;
revoke all on public.booking_access_tokens from anon, authenticated;

create function private.issue_access_token(p_booking_id uuid)
returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_token text := encode(extensions.gen_random_bytes(32), 'hex'); -- 256 bits al azar
begin
  insert into public.booking_access_tokens (token_hash, booking_id)
  values (extensions.digest(v_token, 'sha256'), p_booking_id);
  return v_token;
end;
$$;

-- Devuelve la reserva del código o null. Un código mal escrito y uno que no existe se tratan igual.
create function private.booking_from_token(p_token text)
returns uuid
language sql stable security definer set search_path = '' as $$
  select t.booking_id from public.booking_access_tokens t
  where p_token ~ '^[0-9a-f]{64}$'
    and t.token_hash = extensions.digest(p_token, 'sha256');
$$;

-- Para quien envía los correos (Edge Function con la llave de servidor): un código nuevo para el link
-- del correo de confirmación. Ni el público ni las cuentas pueden llamarla.
create function public.issue_booking_manage_token(p_booking_id uuid)
returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.bookings b where b.id = p_booking_id) then
    raise exception 'No encontramos la reserva.' using errcode = 'PH006';
  end if;
  return private.issue_access_token(p_booking_id);
end;
$$;

-- ───────────────────────── E2-7. Avisos en cola ─────────────────────────
-- Cada aviso va al cliente o al negocio. Quien los envía (Edge Function) busca el correo del
-- destinatario al enviarlo; aquí solo queda qué enviar y cuándo.

alter table public.notifications
  add column audience text not null default 'customer' check (audience in ('customer', 'business'));

create function private.queue_booking_notices(p_booking_id uuid, p_event text, p_by text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_b public.bookings;
  v_email text;
  v_payload jsonb;
begin
  select * into v_b from public.bookings b where b.id = p_booking_id;
  select c.email into v_email from public.customers c where c.id = v_b.customer_id;
  v_payload := jsonb_build_object('booking_id', v_b.id, 'starts_at', v_b.starts_at, 'by', p_by);

  -- Al cancelar o mover, el recordatorio pendiente se anula (si se movió, se programa otro).
  if p_event in ('cancelled', 'rescheduled') then
    update public.notifications
       set status = 'cancelled'
     where booking_id = p_booking_id and template = 'booking_reminder' and status = 'queued';
  end if;

  -- Correo al cliente (si dejó correo). Se envía siempre: es parte del servicio, no publicidad.
  if v_email is not null then
    insert into public.notifications (business_id, booking_id, customer_id, channel, audience, template, payload)
    values (v_b.business_id, v_b.id, v_b.customer_id, 'email', 'customer',
            case p_event when 'created' then 'booking_confirmed'
                         when 'cancelled' then 'booking_cancelled'
                         else 'booking_rescheduled' end,
            -- La confirmación (y el aviso de cambio) llevan el link de gestión de E2-3.
            v_payload || jsonb_build_object('manage_link', p_event in ('created', 'rescheduled')));

    if v_b.status = 'confirmed' and p_event in ('created', 'rescheduled')
       and v_b.starts_at - interval '1 day' > now() then
      insert into public.notifications (business_id, booking_id, customer_id, channel, audience, template, payload, scheduled_for)
      values (v_b.business_id, v_b.id, v_b.customer_id, 'email', 'customer', 'booking_reminder',
              v_payload || jsonb_build_object('manage_link', true), v_b.starts_at - interval '1 day');
    end if;
  end if;

  -- Aviso al negocio.
  insert into public.notifications (business_id, booking_id, customer_id, channel, audience, template, payload)
  values (v_b.business_id, v_b.id, v_b.customer_id, 'email', 'business',
          case p_event when 'created' then 'business_booking_created'
                       when 'cancelled' then 'business_booking_cancelled'
                       else 'business_booking_rescheduled' end,
          v_payload);
end;
$$;

-- ───────────────────────── Crear una reserva ─────────────────────────
-- Devuelve el id de la reserva y el código del link de gestión (se muestra una sola vez).

drop function public.create_booking(uuid, uuid, uuid[], timestamptz, text, text, text, text, public.booking_source);

create function public.create_booking(
  p_business_id uuid,
  p_staff_id uuid,
  p_service_ids uuid[],
  p_starts_at timestamptz,
  p_customer_name text default null,
  p_customer_phone text default null,
  p_customer_email text default null,
  p_notes text default '',
  p_source public.booking_source default 'app',
  p_accept_privacy boolean default false,
  p_whatsapp_opt_in boolean default false,
  p_marketing_opt_in boolean default false
) returns table (booking_id uuid, manage_token text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_user uuid := auth.uid();
  v_anon boolean := private.is_anonymous();
  v_biz public.businesses;
  v_is_desk boolean;
  v_customer uuid;
  v_branch uuid;
  v_duration integer;
  v_buffer integer;
  v_total integer;
  v_count integer;
  v_booking uuid;
  v_name text := nullif(trim(p_customer_name), '');
  v_email text := nullif(lower(trim(p_customer_email)), '');
  v_phone text;
begin
  if v_user is null then
    raise exception 'Necesitas iniciar sesión para reservar.' using errcode = 'PH001';
  end if;

  select * into v_biz from public.businesses b where b.id = p_business_id;
  if v_biz.id is null or v_biz.archived_at is not null then
    raise exception 'No encontramos el negocio.' using errcode = 'PH006';
  end if;

  v_is_desk := not v_anon and private.is_member(p_business_id);
  if not v_biz.is_published and not v_is_desk then
    raise exception 'No encontramos el negocio.' using errcode = 'PH006';
  end if;
  if p_source = 'manual' and not v_is_desk then
    raise exception 'Solo el negocio puede crear reservas manuales.' using errcode = 'PH001';
  end if;

  -- Datos de contacto: correo con formato válido y teléfono en formato único.
  if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Revisa el correo: parece que está mal escrito.' using errcode = 'PH002';
  end if;
  if nullif(trim(p_customer_phone), '') is not null then
    v_phone := private.normalize_phone(p_customer_phone);
    if v_phone is null then
      raise exception 'Revisa el teléfono: escríbelo como 9 1234 5678 o con el código de país.' using errcode = 'PH002';
    end if;
  end if;
  if p_source <> 'manual' then
    if v_anon and (v_name is null or v_email is null) then
      raise exception 'Para reservar sin cuenta escribe tu nombre y tu correo.' using errcode = 'PH002';
    end if;
    if v_biz.require_customer_phone and v_phone is null then
      raise exception 'Este negocio pide un teléfono para reservar.' using errcode = 'PH002';
    end if;
    -- Una cuenta real ya tiene correo: se usa si la persona no escribió otro.
    if not v_anon and v_email is null then
      select lower(u.email) into v_email from auth.users u where u.id = v_user;
    end if;
  end if;

  if p_service_ids is null or cardinality(p_service_ids) = 0 or cardinality(p_service_ids) > 10 then
    raise exception 'Elige entre 1 y 10 servicios.' using errcode = 'PH002';
  end if;

  if not exists (
    select 1 from public.staff st where st.id = p_staff_id and st.business_id = p_business_id and st.is_active
  ) then
    raise exception 'Ese profesional no está disponible.' using errcode = 'PH006';
  end if;

  -- Duración y precio vienen de la base de datos, con el precio o duración propios del profesional si existen.
  select count(*),
         sum(coalesce(ss.duration_minutes, s.duration_minutes)),
         coalesce(max(s.buffer_minutes), 0),
         sum(coalesce(ss.price_clp, s.price_clp))
    into v_count, v_duration, v_buffer, v_total
  from unnest(p_service_ids) with ordinality as req(service_id, pos)
  join public.services s on s.id = req.service_id and s.business_id = p_business_id and s.is_active
  join public.staff_services ss on ss.service_id = s.id and ss.staff_id = p_staff_id;

  if v_count <> cardinality(p_service_ids) then
    raise exception 'Alguno de los servicios no existe o no lo hace este profesional.' using errcode = 'PH002';
  end if;

  -- Plazos: el negocio puede saltarse la anticipación mínima en reservas manuales, pero no reservar en el pasado.
  if p_starts_at < now() then
    raise exception 'Esa hora ya pasó.' using errcode = 'PH005';
  end if;
  if not v_is_desk and p_starts_at < now() + make_interval(mins => v_biz.min_advance_minutes) then
    raise exception 'Hay que reservar con al menos % minutos de anticipación.', v_biz.min_advance_minutes using errcode = 'PH005';
  end if;
  if p_starts_at > now() + make_interval(days => v_biz.max_advance_days) then
    raise exception 'Solo se puede reservar hasta % días adelante.', v_biz.max_advance_days using errcode = 'PH005';
  end if;

  v_branch := private.assert_slot_open(
    p_business_id, p_staff_id, p_starts_at,
    p_starts_at + make_interval(mins => v_duration + v_buffer)
  );

  -- Ficha del cliente dentro del negocio.
  if v_is_desk and p_source = 'manual' then
    if v_name is null then
      raise exception 'Escribe el nombre del cliente.' using errcode = 'PH002';
    end if;
    -- Recepción encuentra la ficha que ya existe por teléfono (ahora puede haber más de una: la más antigua).
    if v_phone is not null then
      select c.id into v_customer from public.customers c
      where c.business_id = p_business_id and c.phone = v_phone
      order by c.created_at, c.id
      limit 1;
    end if;
    if v_customer is null then
      insert into public.customers (business_id, full_name, phone, email)
      values (p_business_id, v_name, v_phone, v_email)
      returning id into v_customer;
    end if;
  else
    -- E2-9. Límite contra reservas falsas: máximo 3 horas futuras activas por persona en un negocio,
    -- contadas por cuenta, por correo y por teléfono. Abrir otra sesión anónima no lo reinicia.
    select count(*) into v_count
    from public.bookings bk join public.customers c on c.id = bk.customer_id
    where bk.business_id = p_business_id
      and bk.status in ('pending', 'confirmed') and bk.starts_at > now()
      and (c.user_id = v_user
           or (v_email is not null and lower(c.email) = v_email)
           or (v_phone is not null and c.phone = v_phone));
    if v_count >= 3 then
      raise exception 'Ya tienes 3 horas reservadas en este negocio. Cancela una para tomar otra.' using errcode = 'PH005';
    end if;

    select c.id into v_customer from public.customers c
    where c.business_id = p_business_id and c.user_id = v_user;
    if v_customer is null then
      if v_name is null then
        raise exception 'Escribe tu nombre para reservar.' using errcode = 'PH002';
      end if;
      insert into public.customers (business_id, user_id, full_name, phone, email)
      values (p_business_id, v_user, v_name, v_phone, v_email)
      returning id into v_customer;
    else
      -- Si antes no dejó teléfono o correo, se completan (nunca se borran los que había).
      update public.customers c
         set phone = coalesce(c.phone, v_phone), email = coalesce(c.email, v_email)
       where c.id = v_customer and (c.phone is null or c.email is null);
    end if;

    -- E2-6. Consentimientos: solo se encienden si la persona los acepta, con la fecha en que lo hizo.
    update public.customers c
       set privacy_accepted_at = case when p_accept_privacy then coalesce(c.privacy_accepted_at, now()) else c.privacy_accepted_at end,
           whatsapp_opt_in_at = case when p_whatsapp_opt_in then coalesce(c.whatsapp_opt_in_at, now()) else c.whatsapp_opt_in_at end,
           marketing_opt_in_at = case when p_marketing_opt_in then coalesce(c.marketing_opt_in_at, now()) else c.marketing_opt_in_at end
     where c.id = v_customer and (p_accept_privacy or p_whatsapp_opt_in or p_marketing_opt_in);
  end if;

  insert into public.bookings (
    business_id, branch_id, staff_id, customer_id, starts_at, ends_at, blocked_until,
    status, source, total_clp, notes, created_by
  ) values (
    p_business_id, v_branch, p_staff_id, v_customer, p_starts_at,
    p_starts_at + make_interval(mins => v_duration),
    p_starts_at + make_interval(mins => v_duration + v_buffer),
    'confirmed', p_source, v_total, left(coalesce(p_notes, ''), 500), v_user
  ) returning id into v_booking;

  insert into public.booking_services (booking_id, position, service_id, name, duration_minutes, buffer_minutes, price_clp)
  select v_booking, (req.pos - 1)::smallint, s.id, s.name,
         coalesce(ss.duration_minutes, s.duration_minutes), s.buffer_minutes, coalesce(ss.price_clp, s.price_clp)
  from unnest(p_service_ids) with ordinality as req(service_id, pos)
  join public.services s on s.id = req.service_id
  join public.staff_services ss on ss.service_id = s.id and ss.staff_id = p_staff_id;

  insert into public.booking_events (booking_id, business_id, event, actor_id, details)
  values (v_booking, p_business_id, 'created', v_user,
          jsonb_build_object('source', p_source, 'total_clp', v_total, 'guest', v_anon));

  perform private.queue_booking_notices(v_booking, 'created', case when v_is_desk then 'desk' else 'customer' end);

  booking_id := v_booking;
  manage_token := private.issue_access_token(v_booking);
  return next;
exception
  when exclusion_violation then
    raise exception 'Esa hora ya no está disponible. Elige otra.' using errcode = 'PH004';
end;
$$;

-- ───────────────────────── Cancelar y mover (una sola lógica) ─────────────────────────
-- p_by: 'desk' (recepción, admin, dueño) · 'staff' (el profesional de la cita) ·
--       'customer' (cliente con sesión) · 'link' (link secreto del correo).
-- Cliente y link respetan los mismos plazos del negocio. La reserva ya viene bloqueada (for update).

create function private.apply_cancel(p_booking public.bookings, p_by text, p_reason text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_window integer;
begin
  if p_booking.status not in ('pending', 'confirmed') then
    raise exception 'Esta reserva ya no se puede cancelar.' using errcode = 'PH002';
  end if;
  if p_by in ('customer', 'link') then
    select b.cancellation_window_minutes into v_window from public.businesses b where b.id = p_booking.business_id;
    if p_booking.starts_at < now() + make_interval(mins => v_window) then
      raise exception 'Ya no puedes cancelar: el negocio permite cancelar hasta % minutos antes. Escríbele directamente.', v_window
        using errcode = 'PH005';
    end if;
  end if;

  update public.bookings
     set status = 'cancelled', cancelled_at = now(), cancelled_by = auth.uid(),
         cancel_reason = left(p_reason, 300)
   where id = p_booking.id;

  insert into public.booking_events (booking_id, business_id, event, actor_id, details)
  values (p_booking.id, p_booking.business_id, 'cancelled', auth.uid(),
          jsonb_build_object('by', p_by, 'reason', left(p_reason, 300)));

  perform private.queue_booking_notices(p_booking.id, 'cancelled', p_by);
end;
$$;

create function private.apply_reschedule(p_booking public.bookings, p_by text, p_new_starts_at timestamptz)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_biz public.businesses;
  v_duration integer;
  v_buffer integer;
  v_branch uuid;
begin
  if p_booking.status not in ('pending', 'confirmed') then
    raise exception 'Esta reserva ya no se puede mover.' using errcode = 'PH002';
  end if;

  select * into v_biz from public.businesses b where b.id = p_booking.business_id;
  if v_biz.archived_at is not null then
    raise exception 'Este negocio ya no recibe reservas.' using errcode = 'PH006';
  end if;

  if p_new_starts_at is null or p_new_starts_at < now() then
    raise exception 'Esa hora ya pasó.' using errcode = 'PH005';
  end if;
  if p_by in ('customer', 'link') then
    if p_booking.starts_at < now() + make_interval(mins => v_biz.cancellation_window_minutes) then
      raise exception 'Ya no puedes mover esta hora: el negocio permite cambios hasta % minutos antes.', v_biz.cancellation_window_minutes
        using errcode = 'PH005';
    end if;
    if p_new_starts_at < now() + make_interval(mins => v_biz.min_advance_minutes) then
      raise exception 'Hay que reservar con al menos % minutos de anticipación.', v_biz.min_advance_minutes using errcode = 'PH005';
    end if;
    if p_new_starts_at > now() + make_interval(days => v_biz.max_advance_days) then
      raise exception 'Solo se puede reservar hasta % días adelante.', v_biz.max_advance_days using errcode = 'PH005';
    end if;
  end if;

  select sum(bs.duration_minutes), coalesce(max(bs.buffer_minutes), 0)
    into v_duration, v_buffer
  from public.booking_services bs where bs.booking_id = p_booking.id;

  v_branch := private.assert_slot_open(
    p_booking.business_id, p_booking.staff_id, p_new_starts_at,
    p_new_starts_at + make_interval(mins => v_duration + v_buffer)
  );

  update public.bookings
     set starts_at = p_new_starts_at,
         ends_at = p_new_starts_at + make_interval(mins => v_duration),
         blocked_until = p_new_starts_at + make_interval(mins => v_duration + v_buffer),
         branch_id = v_branch
   where id = p_booking.id;

  insert into public.booking_events (booking_id, business_id, event, actor_id, details)
  values (p_booking.id, p_booking.business_id, 'rescheduled', auth.uid(),
          jsonb_build_object('by', p_by, 'from', p_booking.starts_at, 'to', p_new_starts_at));

  perform private.queue_booking_notices(p_booking.id, 'rescheduled', p_by);
exception
  when exclusion_violation then
    raise exception 'Esa hora ya no está disponible. Elige otra.' using errcode = 'PH004';
end;
$$;

create or replace function public.cancel_booking(p_booking_id uuid, p_reason text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_booking public.bookings;
  v_actor text;
begin
  select * into v_booking from public.bookings b where b.id = p_booking_id for update;
  v_actor := case when v_booking.id is null then null else private.booking_actor(v_booking) end;
  if v_actor is null then
    raise exception 'No encontramos la reserva.' using errcode = 'PH006';
  end if;
  perform private.apply_cancel(v_booking, v_actor, p_reason);
end;
$$;

create or replace function public.reschedule_booking(p_booking_id uuid, p_new_starts_at timestamptz)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_booking public.bookings;
  v_actor text;
begin
  select * into v_booking from public.bookings b where b.id = p_booking_id for update;
  v_actor := case when v_booking.id is null then null else private.booking_actor(v_booking) end;
  if v_actor is null then
    raise exception 'No encontramos la reserva.' using errcode = 'PH006';
  end if;
  perform private.apply_reschedule(v_booking, v_actor, p_new_starts_at);
end;
$$;

-- ───────────────────────── E2-3. Gestionar con el link (sin sesión) ─────────────────────────

-- Solo esa reserva: negocio, servicios, profesional, fecha, hora y estado. Nada de la ficha interna.
create function public.get_booking_by_token(p_token text)
returns table (
  business_name text,
  business_slug text,
  business_timezone text,
  services text[],
  staff_name text,
  starts_at timestamptz,
  ends_at timestamptz,
  status public.booking_status
)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_id uuid := private.booking_from_token(p_token);
begin
  if v_id is null then
    raise exception 'No encontramos la reserva.' using errcode = 'PH006';
  end if;
  return query
  select biz.name, biz.slug, biz.timezone,
         array(select bs.name from public.booking_services bs where bs.booking_id = bk.id order by bs.position),
         st.display_name, bk.starts_at, bk.ends_at, bk.status
  from public.bookings bk
  join public.businesses biz on biz.id = bk.business_id
  join public.staff st on st.id = bk.staff_id
  where bk.id = v_id;
end;
$$;

create function public.cancel_booking_by_token(p_token text, p_reason text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_booking public.bookings;
begin
  select * into v_booking from public.bookings b where b.id = private.booking_from_token(p_token) for update;
  if v_booking.id is null then
    raise exception 'No encontramos la reserva.' using errcode = 'PH006';
  end if;
  perform private.apply_cancel(v_booking, 'link', p_reason);
end;
$$;

create function public.reschedule_booking_by_token(p_token text, p_new_starts_at timestamptz)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_booking public.bookings;
begin
  select * into v_booking from public.bookings b where b.id = private.booking_from_token(p_token) for update;
  if v_booking.id is null then
    raise exception 'No encontramos la reserva.' using errcode = 'PH006';
  end if;
  perform private.apply_reschedule(v_booking, 'link', p_new_starts_at);
end;
$$;

-- ───────────────────────── Quién puede llamar a cada función ─────────────────────────

revoke all on function public.create_booking(uuid, uuid, uuid[], timestamptz, text, text, text, text, public.booking_source, boolean, boolean, boolean) from public, anon;
grant execute on function public.create_booking(uuid, uuid, uuid[], timestamptz, text, text, text, text, public.booking_source, boolean, boolean, boolean) to authenticated;

revoke all on function public.get_booking_by_token(text) from public;
revoke all on function public.cancel_booking_by_token(text, text) from public;
revoke all on function public.reschedule_booking_by_token(text, timestamptz) from public;
grant execute on function public.get_booking_by_token(text) to anon, authenticated;
grant execute on function public.cancel_booking_by_token(text, text) to anon, authenticated;
grant execute on function public.reschedule_booking_by_token(text, timestamptz) to anon, authenticated;

-- Solo la llave de servidor (Edge Function que envía correos).
revoke all on function public.issue_booking_manage_token(uuid) from public, anon, authenticated;
grant execute on function public.issue_booking_manage_token(uuid) to service_role;

revoke all on function private.issue_access_token(uuid) from public;
revoke all on function private.booking_from_token(text) from public;
revoke all on function private.queue_booking_notices(uuid, text, text) from public;
revoke all on function private.apply_cancel(public.bookings, text, text) from public;
revoke all on function private.apply_reschedule(public.bookings, text, timestamptz) from public;
