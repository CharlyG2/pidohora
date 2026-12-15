-- Pruebas de la Etapa 2 (pedido del 14-12-2026, puntos E2-1 a E2-10).
-- Corre después de 10_pruebas.sql, sobre los mismos datos. Cada prueba dice qué criterio demuestra.

\set ON_ERROR_STOP on
\set QUIET on
set client_min_messages = notice;

-- ───────── Preparación (como administrador de la base) ─────────

-- Lunes de la semana subsiguiente (para no chocar con las reservas de 10_pruebas.sql).
create function tests.wk2(p_time time) returns timestamptz language sql stable as $$
  select tests.next_monday(p_time) + interval '7 days'
$$;

-- Actúa como una sesión anónima de Supabase (el token trae is_anonymous = true).
create function tests.act_as_guest(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p_user::text, true);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', p_user, 'is_anonymous', true)::text, true);
  execute 'set local role authenticated';
end $$;

-- Códigos de gestión que devuelve create_booking, para usarlos en otras transacciones.
create table tests.tokens (who text primary key, token text not null);
grant all on tests.tokens to anon, authenticated;

create function tests.biz() returns uuid language sql stable security definer set search_path = '' as $$
  select id from public.businesses where slug = 'barberia-prueba-a'
$$;
create function tests.staff(p_name text) returns uuid language sql stable security definer set search_path = '' as $$
  select id from public.staff where display_name = p_name
$$;
create function tests.service(p_name text) returns uuid language sql stable security definer set search_path = '' as $$
  select id from public.services where name = p_name and business_id = (select id from public.businesses where slug = 'barberia-prueba-a')
$$;
grant execute on all functions in schema tests to anon, authenticated;

-- Sesiones anónimas (invitados) y cuentas reales nuevas.
insert into auth.users (id, email, is_anonymous) values
  ('d0000000-0000-0000-0000-000000000001', null, true),
  ('d0000000-0000-0000-0000-000000000002', null, true),
  ('d0000000-0000-0000-0000-000000000003', null, true),
  ('d0000000-0000-0000-0000-000000000004', null, true),
  ('d0000000-0000-0000-0000-000000000005', null, true),
  ('d0000000-0000-0000-0000-000000000006', null, true),
  ('d0000000-0000-0000-0000-000000000007', null, true),
  ('d0000000-0000-0000-0000-000000000008', null, true);
insert into auth.users (id, email, email_confirmed_at) values
  ('e0000000-0000-0000-0000-000000000001', 'Repetida@Prueba.test', null),          -- aún sin verificar
  ('e0000000-0000-0000-0000-000000000002', 'otra.cuenta@prueba.test', now());

-- El plazo de cancelación vuelve a 2 horas (10_pruebas.sql lo dejó en 30 días).
update public.businesses set cancellation_window_minutes = 120 where slug = 'barberia-prueba-a';

\warn '— E2-1. Reserva de invitado con sesión anónima'

begin;
select tests.act_as_guest('d0000000-0000-0000-0000-000000000001');
select tests.expect_error($$select public.create_business('Negocio Fantasma', 'negocio-fantasma', 'barberia')$$,
  'PH001', 'E2-1 una sesión anónima no puede crear negocios');
select tests.expect_error($$select public.create_booking(tests.biz(), tests.staff('Beto'), array[tests.service('Corte')],
  tests.wk2('10:00'), 'Invitada', null, 'invitada@prueba.test', '', 'manual')$$,
  'PH001', 'E2-1 una sesión anónima no puede crear reservas manuales');
select tests.expect_error($$select public.create_booking(tests.biz(), tests.staff('Beto'), array[tests.service('Corte')],
  tests.wk2('10:00'), 'Invitada')$$,
  'PH002', 'E2-1 el invitado sin correo recibe PH002');
select tests.expect_error($$select public.create_booking(tests.biz(), tests.staff('Beto'), array[tests.service('Corte')],
  tests.wk2('10:00'), '  ', null, 'invitada@prueba.test')$$,
  'PH002', 'E2-1 el invitado sin nombre recibe PH002');
select tests.expect_error($$select public.create_booking(tests.biz(), tests.staff('Beto'), array[tests.service('Corte')],
  tests.wk2('10:00'), 'Invitada', null, 'esto-no-es-correo')$$,
  'PH002', 'E2-1 un correo mal escrito recibe PH002');
insert into tests.tokens
  select 'g1', manage_token from public.create_booking(tests.biz(), tests.staff('Beto'), array[tests.service('Corte')],
    tests.wk2('10:00'), 'Invitada', '9 8765 4321', 'Invitada@Prueba.test');
select tests.check((select count(*) from public.bookings) = 1, 'E2-1 el invitado completa su reserva sin crear cuenta y la ve');
select tests.check((select email from public.customers) = 'invitada@prueba.test', 'E2-1 el correo se guarda en minúsculas');
commit;

\warn '— E2-2. Teléfono en un solo formato, sin duplicados que rompan la reserva'

select tests.check(private.normalize_phone('9 1234 5678') = '+56912345678'
  and private.normalize_phone('+56 9 1234 5678') = '+56912345678'
  and private.normalize_phone('56912345678') = '+56912345678', 'E2-2 tres formas de escribir el mismo celular quedan iguales');
select tests.check(private.normalize_phone('hola') is null and private.normalize_phone('123') is null,
  'E2-2 un teléfono inválido no se acepta');
select tests.check((select phone from public.customers where full_name = 'Invitada') = '+56987654321',
  'E2-2 el teléfono del invitado se guarda como +569…');
select tests.check((select phone from public.customers where full_name = 'Cliente Legado') = '+56911112222',
  'E2-2 los teléfonos que ya existían pasan al formato nuevo');

begin;
select tests.act_as('a0000000-0000-0000-0000-000000000002'); -- recepción
select public.create_booking(tests.biz(), tests.staff('Ana'), array[tests.service('Corte')],
  tests.wk2('10:00'), 'Cliente Mostrador', '+56 9 5555 4444', null, '', 'manual');
commit;

begin;
select tests.act_as_guest('d0000000-0000-0000-0000-000000000002');
select public.create_booking(tests.biz(), tests.staff('Ana'), array[tests.service('Corte')],
  tests.wk2('11:00'), 'Invitado Dos', '955554444', 'g2@prueba.test');
select tests.check((select count(*) from public.bookings) = 1,
  'E2-2 un invitado reserva con un teléfono que el negocio ya tenía, sin error');
commit;

begin;
select tests.act_as('a0000000-0000-0000-0000-000000000002');
select public.create_booking(tests.biz(), tests.staff('Beto'), array[tests.service('Corte')],
  tests.wk2('11:00'), 'Otro nombre', '56955554444', null, '', 'manual');
select tests.check(
  (select c.full_name from public.bookings b join public.customers c on c.id = b.customer_id
   where b.starts_at = tests.wk2('11:00') and b.staff_id = tests.staff('Beto')) = 'Cliente Mostrador',
  'E2-2 la reserva manual de recepción encuentra la ficha existente por teléfono');
commit;

begin;
select tests.act_as('a0000000-0000-0000-0000-000000000001'); -- dueña
update public.businesses set require_customer_phone = true where slug = 'barberia-prueba-a';
commit;
begin;
select tests.act_as_guest('d0000000-0000-0000-0000-000000000008');
select tests.expect_error($$select public.create_booking(tests.biz(), tests.staff('Ana'), array[tests.service('Corte')],
  tests.wk2('18:00'), 'Sin Teléfono', null, 'sintel@prueba.test')$$,
  'PH002', 'E2-2 si el negocio pide teléfono, la reserva sin teléfono recibe PH002');
rollback;
begin;
select tests.act_as('a0000000-0000-0000-0000-000000000001');
update public.businesses set require_customer_phone = false where slug = 'barberia-prueba-a';
commit;
select tests.check((select require_customer_phone from public.businesses where slug = 'peluqueria-prueba-b') = false,
  'E2-2 "pedir teléfono obligatorio" viene apagado por defecto');

\warn '— E2-3. Link secreto para gestionar la reserva'

select tests.check((select count(*) from public.booking_access_tokens t join tests.tokens k on k.who = 'g1'
                    where t.token_hash = extensions.digest(k.token, 'sha256')) = 1,
  'E2-3 la base guarda el hash del código');
select tests.check((select count(*) from public.booking_access_tokens t join tests.tokens k on k.who = 'g1'
                    where position(convert_to(k.token, 'UTF8') in t.token_hash) > 0 or encode(t.token_hash, 'hex') = k.token) = 0
  and (select token ~ '^[0-9a-f]{64}$' from tests.tokens where who = 'g1'),
  'E2-3 el código tiene 256 bits y nunca se guarda tal cual');

begin;
select tests.act_as(null); -- sin sesión
select tests.check((select staff_name = 'Beto' and staff_id = tests.staff('Beto') and blocked_minutes = 30 and services = array['Corte'] and status = 'confirmed' and business_name = 'Barbería Prueba A'
                    from public.get_booking_by_token((select token from tests.tokens where who = 'g1'))),
  'E2-3 con el link se ve la reserva sin iniciar sesión');
select tests.check((select count(*) from public.get_booking_by_token((select token from tests.tokens where who = 'g1'))) = 1,
  'E2-3 el link muestra solo esa reserva');
select tests.expect_error($$select * from public.get_booking_by_token('no-es-un-codigo')$$, 'PH006', 'E2-3 un código inválido responde PH006');
select tests.expect_error($$select * from public.get_booking_by_token(repeat('a', 64))$$, 'PH006', 'E2-3 un código que no existe responde igual, PH006');
select tests.expect_error($$select public.cancel_booking_by_token(repeat('b', 64))$$, 'PH006', 'E2-3 cancelar con un código falso responde PH006');
select tests.expect_error($$select count(*) from public.booking_access_tokens$$, '42501', 'E2-3 el público no puede leer los códigos');
select tests.expect_error($$select public.issue_booking_manage_token(gen_random_uuid())$$, '42501', 'E2-3 el público no puede crear códigos');
select public.reschedule_booking_by_token((select token from tests.tokens where who = 'g1'), tests.wk2('12:00'));
commit;

select tests.check((select starts_at from public.bookings b join public.customers c on c.id = b.customer_id where c.full_name = 'Invitada') = tests.wk2('12:00'),
  'E2-3 con el link se mueve la reserva sin iniciar sesión');
select tests.check((select count(*) from public.booking_events e join public.bookings b on b.id = e.booking_id join public.customers c on c.id = b.customer_id
                    where c.full_name = 'Invitada' and e.event = 'rescheduled' and e.details ->> 'by' = 'link') = 1,
  'E2-3 mover con el link queda en el historial');

begin;
select tests.act_as('c0000000-0000-0000-0000-000000000002');
select tests.expect_error($$select count(*) from public.booking_access_tokens$$, '42501', 'E2-3 un cliente con cuenta tampoco puede leer los códigos');
select tests.expect_error($$select public.issue_booking_manage_token(gen_random_uuid())$$, '42501', 'E2-3 solo el servidor puede crear códigos para correos');
rollback;

-- Con un plazo de cancelación de 30 días, el link no puede cancelar ni mover (igual que el cliente con cuenta).
update public.businesses set cancellation_window_minutes = 43200 where slug = 'barberia-prueba-a';
begin;
select tests.act_as(null);
select tests.expect_error($$select public.cancel_booking_by_token((select token from tests.tokens where who = 'g1'))$$,
  'PH005', 'E2-3 el link respeta el plazo de cancelación del negocio');
select tests.expect_error($$select public.reschedule_booking_by_token((select token from tests.tokens where who = 'g1'), tests.wk2('13:00'))$$,
  'PH005', 'E2-3 el link respeta el plazo para mover');
rollback;
update public.businesses set cancellation_window_minutes = 120 where slug = 'barberia-prueba-a';

begin;
select tests.act_as(null);
select tests.expect_error($$select public.reschedule_booking_by_token((select token from tests.tokens where who = 'g1'), now() + interval '10 minutes')$$,
  'PH005', 'E2-3 el link respeta la anticipación mínima al mover');
select public.cancel_booking_by_token((select token from tests.tokens where who = 'g1'), 'No alcanzo');
select tests.expect_error($$select public.cancel_booking_by_token((select token from tests.tokens where who = 'g1'))$$,
  'PH002', 'E2-3 una reserva cancelada no se cancela dos veces');
commit;

select tests.check((select b.status = 'cancelled' and e.details ->> 'by' = 'link'
                    from public.bookings b join public.customers c on c.id = b.customer_id
                    join public.booking_events e on e.booking_id = b.id and e.event = 'cancelled'
                    where c.full_name = 'Invitada'),
  'E2-3 cancelar con el link funciona y queda en el historial');

\warn '— E2-7. Avisos por correo de cada movimiento'

select tests.check((select count(*) from public.notifications n join public.customers c on c.id = n.customer_id
                    where c.full_name = 'Invitada' and n.template = 'booking_confirmed' and n.audience = 'customer'
                      and (n.payload ->> 'manage_link')::boolean) = 1,
  'E2-7 crear deja en cola la confirmación al cliente con el link de gestión');
select tests.check((select count(*) from public.notifications n join public.customers c on c.id = n.customer_id
                    where c.full_name = 'Invitada' and n.audience = 'business'
                      and n.template in ('business_booking_created', 'business_booking_rescheduled', 'business_booking_cancelled')) = 3,
  'E2-7 el negocio recibe un aviso al crear, mover y cancelar');
select tests.check((select count(*) from public.notifications n join public.customers c on c.id = n.customer_id
                    where c.full_name = 'Invitada' and n.audience = 'customer'
                      and n.template in ('booking_rescheduled', 'booking_cancelled')) = 2,
  'E2-7 el cliente recibe un correo al mover y al cancelar');
select tests.check((select count(*) from public.notifications n join public.customers c on c.id = n.customer_id
                    where c.full_name = 'Invitada' and n.template = 'booking_reminder') = 2
  and (select count(*) from public.notifications n join public.customers c on c.id = n.customer_id
       where c.full_name = 'Invitada' and n.template = 'booking_reminder' and n.status = 'queued') = 0,
  'E2-7 al mover se reprograma el recordatorio y al cancelar se anula');
select tests.check((select n.scheduled_for = b.starts_at - interval '1 day'
                    from public.notifications n join public.bookings b on b.id = n.booking_id
                    join public.customers c on c.id = b.customer_id
                    where c.full_name = 'Invitado Dos' and n.template = 'booking_reminder' and n.status = 'queued'),
  'E2-7 cada reserva confirmada deja un recordatorio para el día anterior');

\warn '— E2-6. Consentimientos del cliente'

select tests.check((select whatsapp_opt_in_at is null and marketing_opt_in_at is null from public.customers where full_name = 'Invitado Dos'),
  'E2-6 WhatsApp y promociones parten apagados');
select tests.check((select count(*) from public.notifications n join public.customers c on c.id = n.customer_id
                    where c.full_name = 'Invitado Dos' and n.template = 'booking_confirmed') = 1,
  'E2-6 la confirmación por correo se envía aunque no acepte promociones ni WhatsApp');

begin;
select tests.act_as_guest('d0000000-0000-0000-0000-000000000003');
select public.create_booking(tests.biz(), tests.staff('Ana'), array[tests.service('Corte')],
  tests.wk2('12:00'), 'Invitada Tres', null, 'g3@prueba.test', '', 'app', true, true, false);
select tests.check((select privacy_accepted_at is not null and whatsapp_opt_in_at is not null and marketing_opt_in_at is null
                    from public.customers),
  'E2-6 se guarda con fecha lo que la persona acepta, y solo eso');
commit;

begin;
select tests.act_as('a0000000-0000-0000-0000-000000000001');
select tests.expect_error($$update public.customers set whatsapp_opt_in_at = now() where full_name = 'Invitado Dos'$$,
  '42501', 'E2-6 el negocio no puede marcar consentimientos por el cliente');
select tests.expect_error($$insert into public.customers (business_id, user_id, full_name) values (tests.biz(), 'c0000000-0000-0000-0000-000000000001', 'Suplantado')$$,
  '42501', 'el negocio no puede asignar una ficha a la cuenta de otra persona');
rollback;

\warn '— E2-5. Notas internas fuera del alcance del cliente'

select tests.check((select body from public.customer_notes n join public.customers c on c.id = n.customer_id
                    where c.full_name = 'Cliente Legado') = 'Prefiere tijera, no máquina',
  'E2-5 las notas que existían se traspasan sin perderse');

begin;
select tests.act_as('a0000000-0000-0000-0000-000000000001');
insert into public.customer_notes (business_id, customer_id, author_id, body)
  select business_id, id, 'a0000000-0000-0000-0000-000000000001', 'Alérgico a un producto' from public.customers where full_name = 'Cliente Uno';
select tests.expect_error($$insert into public.customer_notes (business_id, customer_id, author_id, body)
  select business_id, id, 'a0000000-0000-0000-0000-000000000002', 'A nombre de otro' from public.customers where full_name = 'Cliente Uno'$$,
  '42501', 'E2-5 nadie escribe notas a nombre de otra persona');
commit;

begin;
select tests.act_as('a0000000-0000-0000-0000-000000000002');
select tests.check((select count(*) from public.customer_notes) = 1, 'E2-5 recepción ve las notas de su negocio');
rollback;

begin;
select tests.act_as('c0000000-0000-0000-0000-000000000001');
select tests.check((select count(*) from public.customers) = 1, 'E2-5 el cliente ve su ficha');
select tests.check((select count(*) from public.customer_notes) = 0, 'E2-5 el cliente no recibe ninguna nota interna');
select tests.expect_error($$select notes from public.customers$$, '42703', 'E2-5 la ficha ya no tiene notas');
rollback;

begin;
select tests.act_as('b0000000-0000-0000-0000-000000000001');
select tests.check((select count(*) from public.customer_notes) = 0, 'E2-5 otro negocio no ve las notas');
rollback;

begin;
select tests.act_as(null);
select tests.expect_error($$select count(*) from public.customer_notes$$, '42501', 'E2-5 el público no puede leer notas');
rollback;

\warn '— E2-9. Límite contra reservas falsas'

begin;
select tests.act_as_guest('d0000000-0000-0000-0000-000000000004');
select public.create_booking(tests.biz(), tests.staff('Beto'), array[tests.service('Corte')], tests.wk2('15:00'), 'Límite', '9 7777 6666', 'limite@prueba.test');
select public.create_booking(tests.biz(), tests.staff('Beto'), array[tests.service('Corte')], tests.wk2('16:00'), 'Límite', '9 7777 6666', 'limite@prueba.test');
select public.create_booking(tests.biz(), tests.staff('Beto'), array[tests.service('Corte')], tests.wk2('17:00'), 'Límite', '9 7777 6666', 'limite@prueba.test');
select tests.expect_error($$select public.create_booking(tests.biz(), tests.staff('Beto'), array[tests.service('Corte')], tests.wk2('18:00'), 'Límite', '9 7777 6666', 'limite@prueba.test')$$,
  'PH005', 'E2-9 la misma sesión no pasa de 3 horas futuras');
commit;

begin;
select tests.act_as_guest('d0000000-0000-0000-0000-000000000005');
select tests.expect_error($$select public.create_booking(tests.biz(), tests.staff('Beto'), array[tests.service('Corte')], tests.wk2('18:00'), 'Límite otra vez', null, 'LIMITE@prueba.test')$$,
  'PH005', 'E2-9 una sesión anónima nueva con el mismo correo no reinicia el límite');
rollback;

begin;
select tests.act_as_guest('d0000000-0000-0000-0000-000000000006');
select tests.expect_error($$select public.create_booking(tests.biz(), tests.staff('Beto'), array[tests.service('Corte')], tests.wk2('18:00'), 'Otro nombre', '+56977776666', 'otra.persona@prueba.test')$$,
  'PH005', 'E2-9 una sesión anónima nueva con el mismo teléfono no reinicia el límite');
rollback;

\warn '— E2-4. Pasar las reservas de invitado a la cuenta nueva'

-- Otra cuenta real reserva usando el mismo correo: su ficha nunca debe moverse.
begin;
select tests.act_as('e0000000-0000-0000-0000-000000000002');
select public.create_booking(tests.biz(), tests.staff('Ana'), array[tests.service('Corte')], tests.wk2('15:00'), 'Otra Cuenta', null, 'repetida@prueba.test');
commit;
-- La cuenta nueva (sin verificar) reserva: ya tiene ficha propia en el negocio.
begin;
select tests.act_as('e0000000-0000-0000-0000-000000000001');
select public.create_booking(tests.biz(), tests.staff('Ana'), array[tests.service('Corte')], tests.wk2('16:00'), 'Cuenta Repetida');
commit;
-- Antes, como invitada, había reservado con el mismo correo en mayúsculas.
begin;
select tests.act_as_guest('d0000000-0000-0000-0000-000000000007');
select public.create_booking(tests.biz(), tests.staff('Ana'), array[tests.service('Corte')], tests.wk2('17:00'), 'Invitada Repetida', null, 'REPETIDA@prueba.test');
commit;

begin;
select tests.act_as('e0000000-0000-0000-0000-000000000001');
select tests.expect_error($$select public.claim_guest_bookings()$$, 'PH001', 'E2-4 sin correo verificado no se une nada');
select tests.check((select count(*) from public.my_bookings()) = 1, 'E2-4 antes de verificar, la cuenta ve solo su reserva');
rollback;

-- La persona verifica su correo: se unen sus fichas de invitado.
update auth.users set email_confirmed_at = now() where id = 'e0000000-0000-0000-0000-000000000001';

select tests.check((select count(*) from public.customers where user_id = 'e0000000-0000-0000-0000-000000000001') = 1
  and (select count(*) from public.customers where full_name = 'Invitada Repetida') = 0,
  'E2-4 al verificar no quedan dos fichas de la misma cuenta en un negocio');
select tests.check((select count(*) from public.customers where user_id = 'e0000000-0000-0000-0000-000000000002' and full_name = 'Otra Cuenta') = 1,
  'E2-4 nunca se une una ficha que pertenece a otra cuenta real');

begin;
select tests.act_as('e0000000-0000-0000-0000-000000000001');
select tests.check((select count(*) from public.my_bookings()) = 2, 'E2-4 la reserva de invitado pasó a la ficha que ya tenía la cuenta');
rollback;

-- H1 (15 dic): recepción anotó a alguien con el correo X, y aparte una persona invitada reservó con
-- ese mismo correo. Quien verifica X recibe solo la ficha que creó como invitada, nunca la de recepción.
begin;
select tests.act_as('a0000000-0000-0000-0000-000000000002');
select public.create_booking(tests.biz(), tests.staff('Ana'), array[tests.service('Corte')], tests.wk2('18:00'), 'Cliente Sin Cuenta', null, 'SinCuenta@prueba.test', '', 'manual');
commit;
begin;
select tests.act_as_guest('d0000000-0000-0000-0000-000000000008');
select public.create_booking(tests.biz(), tests.staff('Beto'), array[tests.service('Corte')], tests.wk2('18:00'), 'Invitada Con Correo X', null, 'sincuenta@prueba.test');
commit;
select tests.check((select not created_by_guest from public.customers where full_name = 'Cliente Sin Cuenta')
               and (select created_by_guest from public.customers where full_name = 'Invitada Con Correo X'),
  'H1 cada ficha recuerda si la creó el negocio o la persona como invitada');
begin;
select tests.act_as('a0000000-0000-0000-0000-000000000002');
select tests.expect_error($$insert into public.customers (business_id, full_name, email, created_by_guest) values (tests.biz(), 'Falsa', 'x@prueba.test', true)$$,
  '42501', 'H1 el negocio no puede marcar una ficha como creada por un invitado');
rollback;
insert into auth.users (id, email, email_confirmed_at) values ('e0000000-0000-0000-0000-000000000003', 'sincuenta@PRUEBA.test', now());
select tests.check((select user_id from public.customers where full_name = 'Cliente Sin Cuenta') is null,
  'H1 al verificar el correo X, la ficha que creó recepción con X no pasa a la cuenta');
select tests.check((select user_id from public.customers where full_name = 'Invitada Con Correo X') = 'e0000000-0000-0000-0000-000000000003',
  'H1 al verificar el correo X, la ficha que la persona creó como invitada sí pasa a la cuenta (sin importar mayúsculas)');
begin;
select tests.act_as('e0000000-0000-0000-0000-000000000003');
select tests.check((select count(*) from public.my_bookings()) = 1 and (select count(*) from public.customers) = 1
               and (select bool_and(full_name = 'Invitada Con Correo X') from public.customers),
  'H1 la cuenta ve solo su reserva de invitado, no la que anotó recepción');
select tests.check(public.claim_guest_bookings() = 0,
  'H1 llamar a claim_guest_bookings() no encuentra nada más que unir (la ficha de recepción no cuenta)');
commit;
select tests.check((select user_id from public.customers where full_name = 'Cliente Sin Cuenta') is null,
  'H1 la ficha de recepción sigue sin cuenta después de claim_guest_bookings()');

-- El invitado crea su cuenta en el mismo navegador: la sesión anónima se convierte (mismo usuario).
update auth.users set is_anonymous = false, email = 'invitada@prueba.test', email_confirmed_at = now()
 where id = 'd0000000-0000-0000-0000-000000000001';
begin;
select tests.act_as('d0000000-0000-0000-0000-000000000001');
select tests.check((select count(*) from public.my_bookings()) = 1, 'E2-4 al convertir la sesión anónima en cuenta, sus reservas siguen visibles');
rollback;

\warn '— E2-8. "Mis horas"'

begin;
select tests.act_as('c0000000-0000-0000-0000-000000000002');
select tests.check((select count(*) from public.my_bookings()) = 2, 'E2-8 devuelve las reservas de la persona y de nadie más');
select tests.check((select bool_and(business_name = 'Barbería Prueba A' and staff_name is not null and cardinality(services) > 0 and total_clp > 0)
                    from public.my_bookings()),
  'E2-8 cada reserva trae negocio, servicios, profesional, fecha, estado y total');
rollback;

begin;
select tests.act_as(null);
select tests.expect_error($$select * from public.my_bookings()$$, '42501', 'E2-8 sin sesión no hay "Mis horas"');
rollback;

\warn '— E2-10. Negocios que se archivan, no se borran'

begin;
select tests.act_as('a0000000-0000-0000-0000-000000000002');
select tests.expect_error($$select public.archive_business(tests.biz())$$, 'PH001', 'E2-10 recepción no puede archivar el negocio');
rollback;

begin;
select tests.act_as('a0000000-0000-0000-0000-000000000001');
select tests.expect_error($$update public.businesses set archived_at = now()$$, '42501', 'E2-10 nadie archiva saltándose la función');
select tests.expect_error($$delete from public.businesses where slug = 'barberia-prueba-a'$$, '42501', 'E2-10 la dueña no puede borrar el negocio');
select public.archive_business(tests.biz());
select tests.expect_error($$update public.businesses set is_published = true where slug = 'barberia-prueba-a'$$,
  '23514', 'E2-10 un negocio archivado no se puede volver a publicar');
select tests.expect_error($$select public.create_booking(tests.biz(), tests.staff('Ana'), array[tests.service('Corte')], tests.wk2('18:30'), 'Cliente', null, null, '', 'manual')$$,
  'PH006', 'E2-10 un negocio archivado no recibe reservas (ni manuales)');
select tests.act_as(null);
select tests.check((select count(*) from public.businesses) = 0, 'E2-10 un negocio archivado no aparece al público');
select tests.act_as('c0000000-0000-0000-0000-000000000002');
select tests.check((select count(*) from public.my_bookings()) = 2, 'E2-8 "Mis horas" funciona aunque el negocio ya no esté publicado');
rollback;

-- Ni siquiera el administrador de la base borra el historial por error.
select tests.expect_error($$delete from public.bookings$$, 'PH001', 'E2-10 las reservas no se borran');
select tests.expect_error($$delete from public.booking_events$$, 'PH001', 'E2-10 el historial de reservas no se borra');
select tests.expect_error($$delete from public.businesses$$, 'PH001', 'E2-10 los negocios no se borran');
select tests.expect_error($$insert into public.payments (business_id, provider, amount_clp) values (tests.biz(), 'mercadopago', 1000); delete from public.payments$$,
  'PH001', 'E2-10 los pagos no se borran');

\warn 'Etapa 2: todas las pruebas pasaron.'
