-- Travesía · esquema inicial
-- Catálogo (destinos, barrios, lugares) de lectura pública.
-- Datos de cada persona (perfil, viajes) solo para su dueño y con verificación en dos pasos (aal2).

create extension if not exists pgcrypto;

-- ───────────── Catálogo ─────────────
create table public.continents (
  code        text primary key,
  name        text not null,
  center_lon  double precision not null,
  center_lat  double precision not null,
  zoom        double precision not null default 2
);

create table public.cities (
  id              text primary key,
  continent_code  text not null references public.continents(code),
  name            text not null,
  country         text not null,
  lon             double precision not null,
  lat             double precision not null,
  iata            text,
  flight_from     numeric(10,2),       -- precio de ejemplo ida y vuelta desde el origen por defecto
  hotel_min       numeric(10,2),
  hotel_max       numeric(10,2),
  tag             text,
  has_detail      boolean not null default false
);
create index on public.cities (continent_code);

create table public.barrios (
  id          text primary key,
  city_id     text not null references public.cities(id) on delete cascade,
  name        text not null,
  vibe        text,
  hotel_from  numeric(10,2),
  shape       text not null,             -- path SVG en coordenadas del mapa de la ciudad (1000×620)
  bbox        double precision[] not null check (array_length(bbox, 1) = 4),
  label_x     double precision not null,
  label_y     double precision not null
);
create index on public.barrios (city_id);

create type public.place_category as enum ('hotel', 'comer', 'bar', 'museo', 'lugar');

create table public.places (
  id           text primary key,
  barrio_id    text not null references public.barrios(id) on delete cascade,
  category     public.place_category not null,
  name         text not null,
  kind         text,
  stars        smallint check (stars between 0 and 5),
  price_label  text,
  price        numeric(10,2) not null default 0,   -- hotel: por noche; resto: por persona
  map_x        double precision not null,
  map_y        double precision not null,
  description  text
);
create index on public.places (barrio_id);

-- ───────────── Datos de cada persona ─────────────
create table public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  full_name     text,
  home_airport  text not null default 'MEX',
  currency      text not null default 'USD',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create type public.trip_status as enum ('idea', 'plan', 'booked', 'past');
create type public.flight_option as enum ('directo', 'una_escala', 'dos_escalas');

create table public.trips (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users(id) on delete cascade,
  city_id        text not null references public.cities(id),
  status         public.trip_status not null default 'plan',
  start_date     date,
  end_date       date,
  travelers      smallint not null default 2 check (travelers between 1 and 9),
  flight_option  public.flight_option,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date)
);
create index on public.trips (user_id, updated_at desc);

create table public.trip_items (
  id          uuid primary key default gen_random_uuid(),
  trip_id     uuid not null references public.trips(id) on delete cascade,
  place_id    text not null references public.places(id),
  day         smallint check (day between 1 and 60),
  created_at  timestamptz not null default now(),
  unique (trip_id, place_id)
);
create index on public.trip_items (trip_id);

-- updated_at automático
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
create trigger trips_touch before update on public.trips
  for each row execute function public.touch_updated_at();

-- Perfil automático al registrarse (correo, Google o Apple)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────── Seguridad (RLS) ─────────────
alter table public.continents enable row level security;
alter table public.cities     enable row level security;
alter table public.barrios    enable row level security;
alter table public.places     enable row level security;
alter table public.profiles   enable row level security;
alter table public.trips      enable row level security;
alter table public.trip_items enable row level security;

-- Catálogo: cualquiera puede leer, nadie escribe desde la app (se carga con migraciones o desde el panel).
create policy "catálogo legible" on public.continents for select to anon, authenticated using (true);
create policy "catálogo legible" on public.cities     for select to anon, authenticated using (true);
create policy "catálogo legible" on public.barrios    for select to anon, authenticated using (true);
create policy "catálogo legible" on public.places     for select to anon, authenticated using (true);

-- Perfil: solo el dueño.
create policy "perfil propio: leer" on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy "perfil propio: editar" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Viajes: solo el dueño.
create policy "viajes propios" on public.trips for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "partes de viajes propios" on public.trip_items for all to authenticated
  using (exists (select 1 from public.trips t where t.id = trip_id and t.user_id = (select auth.uid())))
  with check (exists (select 1 from public.trips t where t.id = trip_id and t.user_id = (select auth.uid())));

-- Doble autenticación obligatoria: sin verificar el segundo paso (aal2) no se ve ni se cambia nada personal.
create policy "requiere 2 pasos" on public.profiles   as restrictive for all to authenticated
  using ((select auth.jwt()->>'aal') = 'aal2') with check ((select auth.jwt()->>'aal') = 'aal2');
create policy "requiere 2 pasos" on public.trips      as restrictive for all to authenticated
  using ((select auth.jwt()->>'aal') = 'aal2') with check ((select auth.jwt()->>'aal') = 'aal2');
create policy "requiere 2 pasos" on public.trip_items as restrictive for all to authenticated
  using ((select auth.jwt()->>'aal') = 'aal2') with check ((select auth.jwt()->>'aal') = 'aal2');

grant select on public.continents, public.cities, public.barrios, public.places to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.trips, public.trip_items to authenticated;
