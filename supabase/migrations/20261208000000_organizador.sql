-- Organizador del viaje: vuelos, reservaciones, checklist, actividades, costos y compras.
-- Las fechas y horas son locales del lugar (timestamp sin zona): un vuelo que sale a las 08:30 en MEX
-- se guarda y se muestra como 08:30, sin importar dónde esté quien lo consulta.

alter table public.trips add column currency text not null default 'USD' check (currency in ('USD', 'MXN', 'EUR'));

create table public.trip_flights (
  id             uuid primary key default gen_random_uuid(),
  trip_id        uuid not null references public.trips(id) on delete cascade,
  leg            text not null default 'ida' check (leg in ('ida', 'vuelta', 'interno')),
  airline        text check (char_length(airline) <= 60),
  flight_number  text check (char_length(flight_number) <= 12),
  from_iata      text not null check (from_iata ~ '^[A-Z]{3}$'),
  to_iata        text not null check (to_iata ~ '^[A-Z]{3}$'),
  depart_at      timestamp,
  arrive_at      timestamp,
  confirmation   text check (char_length(confirmation) <= 20),
  seat           text check (char_length(seat) <= 10),
  price          numeric(10,2) check (price >= 0),
  created_at     timestamptz not null default now()
);

create table public.trip_reservations (
  id            uuid primary key default gen_random_uuid(),
  trip_id       uuid not null references public.trips(id) on delete cascade,
  kind          text not null check (kind in ('hotel', 'restaurante', 'transporte', 'tour', 'evento', 'otro')),
  name          text not null check (char_length(name) between 1 and 120),
  place_id      text references public.places(id),
  starts_at     timestamp,
  ends_at       timestamp,
  address       text check (char_length(address) <= 200),
  confirmation  text check (char_length(confirmation) <= 40),
  price         numeric(10,2) check (price >= 0),
  notes         text check (char_length(notes) <= 500),
  created_at    timestamptz not null default now()
);

create table public.trip_checklist (
  id          uuid primary key default gen_random_uuid(),
  trip_id     uuid not null references public.trips(id) on delete cascade,
  label       text not null check (char_length(label) between 1 and 120),
  group_name  text not null default 'General' check (char_length(group_name) <= 40),
  done        boolean not null default false,
  created_at  timestamptz not null default now()
);

create table public.trip_activities (
  id          uuid primary key default gen_random_uuid(),
  trip_id     uuid not null references public.trips(id) on delete cascade,
  day         smallint not null check (day between 1 and 60),
  at_time     time,
  title       text not null check (char_length(title) between 1 and 120),
  notes       text check (char_length(notes) <= 500),
  created_at  timestamptz not null default now()
);

create table public.trip_expenses (
  id          uuid primary key default gen_random_uuid(),
  trip_id     uuid not null references public.trips(id) on delete cascade,
  category    text not null check (category in ('vuelo', 'hospedaje', 'comida', 'transporte', 'actividades', 'compras', 'otro')),
  concept     text not null check (char_length(concept) between 1 and 120),
  amount      numeric(10,2) not null check (amount >= 0),
  spent_on    date,
  created_at  timestamptz not null default now()
);

create table public.trip_purchases (
  id          uuid primary key default gen_random_uuid(),
  trip_id     uuid not null references public.trips(id) on delete cascade,
  item        text not null check (char_length(item) between 1 and 120),
  store       text check (char_length(store) <= 80),
  for_whom    text check (char_length(for_whom) <= 60),
  price       numeric(10,2) check (price >= 0),
  bought      boolean not null default false,
  created_at  timestamptz not null default now()
);

-- Misma regla para las seis tablas: solo el dueño del viaje, y solo con la verificación en dos pasos hecha.
do $$
declare t text;
begin
  foreach t in array array['trip_flights', 'trip_reservations', 'trip_checklist', 'trip_activities', 'trip_expenses', 'trip_purchases'] loop
    execute format('create index on public.%I (trip_id)', t);
    execute format('alter table public.%I enable row level security', t);
    execute format($p$create policy "partes de viajes propios" on public.%I for all to authenticated
      using (exists (select 1 from public.trips v where v.id = trip_id and v.user_id = (select auth.uid())))
      with check (exists (select 1 from public.trips v where v.id = trip_id and v.user_id = (select auth.uid())))$p$, t);
    execute format($p$create policy "requiere 2 pasos" on public.%I as restrictive for all to authenticated
      using ((select auth.jwt()->>'aal') = 'aal2') with check ((select auth.jwt()->>'aal') = 'aal2')$p$, t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;
