-- PidoHora · Pedido del 16-12-2026, C-1: ID corto de la reserva.
-- Un código de 6 caracteres que se puede dictar por teléfono ("tu reserva es K7P-Q4M").
-- Usa 31 caracteres: números del 2 al 9 y letras sin I, L ni O (para no confundirlas con 1 y 0).
-- 31^6 ≈ 887 millones de códigos. El código solo identifica la reserva: no da acceso a nada
-- (para ver, mover o cancelar sigue haciendo falta el link secreto de gestión).
-- Es el único cambio de base de datos del pedido. get_booking_by_token y my_bookings se crean de
-- nuevo solo para devolver el código; no cambian sus permisos ni lo demás que devuelven.

create function private.new_booking_code()
returns text
language plpgsql volatile set search_path = '' as $$
declare
  c_alphabet constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; -- 31 caracteres
  v_code text;
  v_byte integer;
begin
  loop
    v_code := '';
    while length(v_code) < 6 loop
      v_byte := get_byte(extensions.gen_random_bytes(1), 0);
      -- 248 = 31 × 8: se descartan los bytes 248-255 para que todas las letras salgan igual de seguido.
      if v_byte < 248 then
        v_code := v_code || substr(c_alphabet, (v_byte % 31) + 1, 1);
      end if;
    end loop;
    exit when not exists (select 1 from public.bookings b where b.short_code = v_code);
  end loop;
  return v_code;
end;
$$;

alter table public.bookings add column short_code text;

-- Reservas que ya existían: también reciben su código.
update public.bookings set short_code = private.new_booking_code() where short_code is null;

alter table public.bookings
  alter column short_code set not null,
  add constraint bookings_short_code_format check (short_code ~ '^[2-9A-HJKMNP-Z]{6}$'),
  add constraint bookings_short_code_key unique (short_code);

-- Se pone solo al crear la reserva y después no cambia.
create function private.set_booking_code()
returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.short_code := private.new_booking_code();
  else
    new.short_code := old.short_code;
  end if;
  return new;
end;
$$;

create trigger bookings_short_code before insert or update of short_code on public.bookings
  for each row execute function private.set_booking_code();

revoke all on function private.new_booking_code() from public;
revoke all on function private.set_booking_code() from public;

-- ───────── Link de gestión: devuelve también el ID corto ─────────

drop function public.get_booking_by_token(text);

create function public.get_booking_by_token(p_token text)
returns table (
  business_name text,
  business_slug text,
  business_timezone text,
  services text[],
  staff_id uuid,
  staff_name text,
  starts_at timestamptz,
  ends_at timestamptz,
  blocked_minutes integer,
  status public.booking_status,
  short_code text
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
         st.id, st.display_name, bk.starts_at, bk.ends_at,
         (extract(epoch from (bk.blocked_until - bk.starts_at)) / 60)::integer, bk.status, bk.short_code
  from public.bookings bk
  join public.businesses biz on biz.id = bk.business_id
  join public.staff st on st.id = bk.staff_id
  where bk.id = v_id;
end;
$$;

revoke all on function public.get_booking_by_token(text) from public;
grant execute on function public.get_booking_by_token(text) to anon, authenticated;

-- ───────── Mis horas: devuelve también el ID corto ─────────

drop function public.my_bookings();

create function public.my_bookings()
returns table (
  booking_id uuid,
  business_name text,
  business_slug text,
  business_timezone text,
  services text[],
  staff_name text,
  starts_at timestamptz,
  ends_at timestamptz,
  status public.booking_status,
  total_clp integer,
  short_code text
)
language sql stable security definer set search_path = '' as $$
  select bk.id, biz.name, biz.slug, biz.timezone,
         array(select bs.name from public.booking_services bs where bs.booking_id = bk.id order by bs.position),
         st.display_name, bk.starts_at, bk.ends_at, bk.status, bk.total_clp, bk.short_code
  from public.customers c
  join public.bookings bk on bk.customer_id = c.id
  join public.businesses biz on biz.id = bk.business_id
  join public.staff st on st.id = bk.staff_id
  where auth.uid() is not null and c.user_id = auth.uid()
  order by bk.starts_at desc;
$$;
revoke all on function public.my_bookings() from public, anon;
grant execute on function public.my_bookings() to authenticated;
