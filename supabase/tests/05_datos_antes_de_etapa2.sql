-- SOLO PARA PRUEBAS. Datos "antiguos" que se cargan ANTES de las migraciones de la Etapa 2,
-- para comprobar que esas migraciones traspasan lo que ya existía sin perderlo:
-- una nota interna (E2-5) y un teléfono escrito a la antigua (E2-2).

insert into auth.users (id, email) values ('f0000000-0000-0000-0000-000000000001', 'legado@prueba.test');
insert into public.businesses (id, slug, name, category, created_by)
values ('f0000000-0000-0000-0000-0000000000b1', 'negocio-legado', 'Negocio Legado', 'barberia', 'f0000000-0000-0000-0000-000000000001');
insert into public.memberships (business_id, user_id, role)
values ('f0000000-0000-0000-0000-0000000000b1', 'f0000000-0000-0000-0000-000000000001', 'owner');
insert into public.customers (business_id, full_name, phone, notes)
values ('f0000000-0000-0000-0000-0000000000b1', 'Cliente Legado', '9 1111 2222', 'Prefiere tijera, no máquina');
