-- PidoHora · Etapa 2: solo se unen a una cuenta las fichas que creó la propia persona como invitada.
-- Decisión de Charles (15 dic 2026, hallazgo H1 del QA):
--   Antes, al verificar su correo, una persona recibía también las fichas que el negocio creó con ese
--   correo (recepción o reserva manual). Si recepción escribía mal un correo, un desconocido podía ver
--   esas horas y el teléfono. Ahora cada ficha guarda quién la creó, y solo se unen las de invitado.
-- También: se quita el permiso de ejecución público de rls_auto_enable() (hallazgo H4).

-- ───────────────────────── Quién creó la ficha ─────────────────────────
-- true = la creó la propia persona reservando con una sesión de invitado (anónima).
-- Nadie la puede escribir desde la web: no está en los permisos por columna de insert/update,
-- y un disparador la calcula siempre al crear la ficha.
alter table public.customers
  add column created_by_guest boolean not null default false;

create function private.customers_mark_origin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.created_by_guest := new.user_id is not null
    and new.user_id = auth.uid()
    and private.is_anonymous();
  return new;
end;
$$;
revoke all on function private.customers_mark_origin() from public;

create trigger customers_mark_origin before insert on public.customers
  for each row execute function private.customers_mark_origin();

-- Fichas que ya existen: son de invitado las que pertenecen a una sesión anónima.
update public.customers c
   set created_by_guest = true
  from auth.users u
 where u.id = c.user_id and u.is_anonymous;

-- ───────────────────────── Unir fichas al verificar el correo ─────────────────────────
-- Igual que antes, pero solo con fichas de invitado (created_by_guest) que todavía no son de una
-- cuenta real. Las fichas que creó el negocio nunca pasan a una cuenta por coincidir el correo.
create or replace function private.merge_guest_customers(p_user uuid, p_email text)
returns integer -- cuántas fichas se unieron
language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(trim(p_email));
  v_business uuid;
  v_target uuid;
  v_guest uuid;
  v_merged integer := 0;
begin
  if p_user is null or v_email is null or v_email = '' then
    return 0;
  end if;

  for v_business in
    select distinct c.business_id
    from public.customers c
    left join auth.users u on u.id = c.user_id
    where lower(c.email) = v_email
      and c.created_by_guest
      and c.user_id is distinct from p_user
      and (c.user_id is null or u.is_anonymous)
  loop
    -- Ficha de destino: la que la cuenta ya tiene en ese negocio; si no tiene, la ficha de invitado más antigua.
    v_target := null;
    select c.id into v_target from public.customers c
    where c.business_id = v_business and c.user_id = p_user;

    if v_target is null then
      select c.id into v_target
      from public.customers c left join auth.users u on u.id = c.user_id
      where c.business_id = v_business and lower(c.email) = v_email
        and c.created_by_guest
        and (c.user_id is null or u.is_anonymous)
      order by c.created_at, c.id
      limit 1;
      update public.customers set user_id = p_user where id = v_target;
      v_merged := v_merged + 1;
    end if;

    -- Las demás fichas de invitado pasan sus reservas, notas y avisos a la de destino y se eliminan,
    -- para que no queden dos fichas de la misma persona en un negocio.
    for v_guest in
      select c.id
      from public.customers c left join auth.users u on u.id = c.user_id
      where c.business_id = v_business and lower(c.email) = v_email and c.id <> v_target
        and c.created_by_guest
        and (c.user_id is null or u.is_anonymous)
    loop
      update public.bookings set customer_id = v_target where customer_id = v_guest;
      update public.customer_notes set customer_id = v_target where customer_id = v_guest;
      update public.notifications set customer_id = v_target where customer_id = v_guest;
      -- Conserva el consentimiento más antiguo de cada tipo.
      update public.customers t
         set privacy_accepted_at = least(t.privacy_accepted_at, g.privacy_accepted_at),
             whatsapp_opt_in_at = least(t.whatsapp_opt_in_at, g.whatsapp_opt_in_at),
             marketing_opt_in_at = least(t.marketing_opt_in_at, g.marketing_opt_in_at),
             phone = coalesce(t.phone, g.phone)
        from public.customers g
       where t.id = v_target and g.id = v_guest;
      delete from public.customers where id = v_guest;
      v_merged := v_merged + 1;
    end loop;
  end loop;

  return v_merged;
end;
$$;
revoke all on function private.merge_guest_customers(uuid, text) from public;

-- ───────────────────────── rls_auto_enable() ─────────────────────────
-- Función de Supabase (no nuestra) que el panel crea con la opción "activar RLS automáticamente":
-- es un disparador de eventos que enciende RLS en cada tabla nueva. Venía con permiso de ejecución
-- para cualquiera. Llamarla directo falla (solo corre como disparador), pero igual se quita el permiso:
-- el disparador sigue funcionando porque no depende de ese permiso. Solo existe en proyectos de Supabase.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end;
$$;
