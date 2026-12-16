-- Pruebas del pedido del 16-12-2026, C-1: ID corto de la reserva.
-- Corre después de 20_etapa2.sql, sobre los mismos datos.

\set ON_ERROR_STOP on
\set QUIET on
set client_min_messages = notice;

\warn '— C-1. ID corto de la reserva'

select tests.check(not exists (select 1 from public.bookings where short_code is null),
  'C-1 todas las reservas tienen ID corto (también las que ya existían)');
select tests.check(not exists (select 1 from public.bookings where short_code !~ '^[2-9A-HJKMNP-Z]{6}$'),
  'C-1 el ID tiene 6 caracteres, sin 0, 1, I, L ni O');
select tests.check((select count(distinct short_code) = count(*) from public.bookings),
  'C-1 no hay dos reservas con el mismo ID');

-- Muchos códigos seguidos: ninguno usa caracteres confundibles.
select tests.check((select bool_and(c ~ '^[2-9A-HJKMNP-Z]{6}$') from (select private.new_booking_code() c from generate_series(1, 2000)) x),
  'C-1 2.000 códigos nuevos respetan el formato');

begin;
select tests.act_as_guest('d0000000-0000-0000-0000-000000000008');
insert into tests.tokens
  select 'c1', manage_token from public.create_booking(tests.biz(), tests.staff('Beto'), array[tests.service('Corte')],
    tests.wk2('11:00') + interval '7 days', 'Persona C1', null, 'c1@prueba.test', '', 'web', true);
commit;

begin;
select tests.act_as(null);
select tests.check((select short_code from public.get_booking_by_token((select token from tests.tokens where who = 'c1'))) ~ '^[2-9A-HJKMNP-Z]{6}$',
  'C-1 una reserva nueva recibe su ID y el link de gestión lo muestra');
select tests.expect_error($$select private.new_booking_code()$$, '42501', 'C-1 el público no puede generar códigos');
rollback;

-- El ID no cambia aunque se intente cambiar.
do $$
declare v_before text; v_after text; v_id uuid;
begin
  select b.id, b.short_code into v_id, v_before from public.bookings b join public.customers c on c.id = b.customer_id
   where c.email = 'c1@prueba.test';
  update public.bookings set short_code = 'AAAAAA' where id = v_id;
  select short_code into v_after from public.bookings where id = v_id;
  perform tests.check(v_after = v_before, 'C-1 el ID de una reserva no cambia después de creada');
end $$;

begin;
select tests.act_as('c0000000-0000-0000-0000-000000000002');
select tests.check((select bool_and(short_code is not null) from public.my_bookings()), 'C-1 Mis horas muestra el ID de cada reserva');
rollback;

\warn 'C-1: todas las pruebas pasaron.'
