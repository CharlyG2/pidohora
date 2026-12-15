-- PidoHora · Etapa 2 (3 de 3): cuentas y "Mis horas"
--   E2-4 pasar las reservas de invitado a la cuenta nueva
--   E2-8 "Mis horas" del Modo Cliente

-- ───────────────────────── E2-4. Unir fichas de invitado a la cuenta ─────────────────────────
-- Caso 1: el invitado crea su cuenta en el mismo navegador. Supabase convierte la sesión anónima en
-- cuenta y el usuario conserva su id, así que sus fichas y reservas siguen siendo suyas sin hacer nada.
-- Caso 2: al verificar su correo, se unen a la cuenta las fichas "de invitado" de cualquier negocio
-- con ese mismo correo (sin importar mayúsculas). Es ficha de invitado la que no tiene cuenta o la
-- de una sesión anónima. Nunca se toca una ficha que pertenece a otra cuenta real.

create function private.merge_guest_customers(p_user uuid, p_email text)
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
      and c.user_id is distinct from p_user
      and (c.user_id is null or u.is_anonymous)
  loop
    -- Ficha de destino: la que la cuenta ya tiene en ese negocio; si no tiene, la ficha de invitado más antigua.
    select c.id into v_target from public.customers c
    where c.business_id = v_business and c.user_id = p_user;

    if v_target is null then
      select c.id into v_target
      from public.customers c left join auth.users u on u.id = c.user_id
      where c.business_id = v_business and lower(c.email) = v_email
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

-- Se ejecuta sola cuando una cuenta real (no anónima) tiene su correo verificado.
-- Si algo falla no bloquea el registro: la persona igual puede llamar a claim_guest_bookings().
create function private.handle_email_verified() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email_confirmed_at is not null and not coalesce(new.is_anonymous, false) then
    begin
      perform private.merge_guest_customers(new.id, new.email);
    exception when others then
      raise warning 'No se pudieron unir las reservas de invitado de %: %', new.id, sqlerrm;
    end;
  end if;
  return new;
end;
$$;
revoke all on function private.handle_email_verified() from public;

create trigger on_auth_user_verified_insert
  after insert on auth.users
  for each row when (new.email_confirmed_at is not null)
  execute function private.handle_email_verified();

create trigger on_auth_user_verified_update
  after update of email_confirmed_at, email, is_anonymous on auth.users
  for each row when (
    new.email_confirmed_at is not null
    and (old.email_confirmed_at is null
         or old.email is distinct from new.email
         or old.is_anonymous is distinct from new.is_anonymous)
  )
  execute function private.handle_email_verified();

-- La misma unión, a pedido de la persona (por ejemplo, desde "Mis horas"). Sin correo verificado no une nada.
create function public.claim_guest_bookings()
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_email text;
begin
  if auth.uid() is null or private.is_anonymous() then
    raise exception 'Necesitas una cuenta con el correo verificado.' using errcode = 'PH001';
  end if;
  select u.email into v_email from auth.users u
  where u.id = auth.uid() and u.email_confirmed_at is not null and not coalesce(u.is_anonymous, false);
  if v_email is null then
    raise exception 'Primero verifica tu correo con el link que te enviamos.' using errcode = 'PH001';
  end if;
  return private.merge_guest_customers(auth.uid(), v_email);
end;
$$;
revoke all on function public.claim_guest_bookings() from public, anon;
grant execute on function public.claim_guest_bookings() to authenticated;

-- ───────────────────────── E2-8. "Mis horas" ─────────────────────────
-- Las reservas de la persona en todos los negocios, aunque el negocio se haya despublicado o
-- archivado después. Nada de otras personas ni notas internas.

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
  total_clp integer
)
language sql stable security definer set search_path = '' as $$
  select bk.id, biz.name, biz.slug, biz.timezone,
         array(select bs.name from public.booking_services bs where bs.booking_id = bk.id order by bs.position),
         st.display_name, bk.starts_at, bk.ends_at, bk.status, bk.total_clp
  from public.customers c
  join public.bookings bk on bk.customer_id = c.id
  join public.businesses biz on biz.id = bk.business_id
  join public.staff st on st.id = bk.staff_id
  where auth.uid() is not null and c.user_id = auth.uid()
  order by bk.starts_at desc;
$$;
revoke all on function public.my_bookings() from public, anon;
grant execute on function public.my_bookings() to authenticated;
