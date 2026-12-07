-- Cravi database setup: tables, access rules and sample-data loading.
-- Safe to run more than once.

-- ── Restaurants and menus (anyone can read; only admins edit, in the dashboard) ──
create table if not exists public.restaurants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  tagline text not null default '',
  kind text not null default 'casual' check (kind in ('coffee', 'casual', 'fine')),
  sections jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.dishes (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  code text not null,
  section text not null,
  name text not null,
  price numeric(8, 2) not null,
  description text not null default '',
  cuisine text not null default '',
  flavors jsonb not null default '[]'::jsonb,
  spice smallint not null default 0 check (spice between 0 and 3),
  vegan boolean not null default false,
  vegetarian boolean not null default false,
  gluten boolean not null default false,
  dairy boolean not null default false,
  nuts boolean not null default false,
  shellfish boolean not null default false,
  fish boolean not null default false,
  ingredients jsonb not null default '[]'::jsonb,
  light boolean not null default false,
  bold boolean not null default false,
  popular boolean not null default false,
  shareable boolean not null default false,
  tint text not null default '#E6DDCF',
  available boolean not null default true,
  -- A person must confirm the allergen flags before a dish is trusted.
  allergens_reviewed boolean not null default false,
  sort integer not null default 0,
  unique (restaurant_id, code)
);

-- ── Diner data (each person sees and changes only their own rows) ──
create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  diet jsonb not null default '[]'::jsonb,
  dislikes jsonb not null default '[]'::jsonb,
  spice smallint check (spice between 0 and 3),
  cuisines jsonb not null default '[]'::jsonb,
  flavors jsonb not null default '[]'::jsonb,
  adventure smallint check (adventure between 0 and 2),
  confirmed_adult boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.visits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  visited_at timestamptz not null default now(),
  -- The id the phone gave this visit, so the same meal is never uploaded twice.
  client_id text,
  unique (user_id, client_id)
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references public.visits (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  dish_id uuid not null references public.dishes (id) on delete cascade,
  recommended boolean not null default false,
  rank integer,
  stars smallint check (stars between 1 and 5),
  tags jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists dishes_restaurant_idx on public.dishes (restaurant_id);
create index if not exists visits_user_idx on public.visits (user_id, visited_at desc);
create index if not exists order_items_visit_idx on public.order_items (visit_id);

-- ── Row Level Security ──
alter table public.restaurants enable row level security;
alter table public.dishes enable row level security;
alter table public.profiles enable row level security;
alter table public.visits enable row level security;
alter table public.order_items enable row level security;

drop policy if exists "Menus are public" on public.restaurants;
create policy "Menus are public" on public.restaurants for select to anon, authenticated using (is_active);

drop policy if exists "Dishes are public" on public.dishes;
create policy "Dishes are public" on public.dishes for select to anon, authenticated using (true);

drop policy if exists "Own profile" on public.profiles;
create policy "Own profile" on public.profiles for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Own visits" on public.visits;
create policy "Own visits" on public.visits for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Own order items" on public.order_items;
create policy "Own order items" on public.order_items for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.visits v where v.id = visit_id and v.user_id = (select auth.uid()))
  );

-- ── What the app's keys may touch (RLS above still applies on top) ──
grant usage on schema public to anon, authenticated;
grant select on public.restaurants, public.dishes to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.visits, public.order_items to authenticated;
