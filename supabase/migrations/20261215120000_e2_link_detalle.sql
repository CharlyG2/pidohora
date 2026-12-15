-- PidoHora · Etapa 2: datos que la web necesita para mover una hora desde el link (E2-3).
-- get_booking_by_token devuelve además el profesional (id) y cuántos minutos ocupa la reserva en la
-- agenda, para calcular las horas libres al elegir otra hora. Siguen sin salir datos del cliente
-- ni de otras reservas. Hay que borrarla y crearla de nuevo porque cambian sus columnas.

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
         st.id, st.display_name, bk.starts_at, bk.ends_at,
         (extract(epoch from (bk.blocked_until - bk.starts_at)) / 60)::integer, bk.status
  from public.bookings bk
  join public.businesses biz on biz.id = bk.business_id
  join public.staff st on st.id = bk.staff_id
  where bk.id = v_id;
end;
$$;

revoke all on function public.get_booking_by_token(text) from public;
grant execute on function public.get_booking_by_token(text) to anon, authenticated;
