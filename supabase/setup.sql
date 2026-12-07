-- Cravi: complete database setup. Paste all of this into Supabase > SQL Editor and press Run.
-- Safe to run more than once.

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

-- Sample restaurants and menus for Cravi. Safe to run more than once.

insert into public.restaurants (slug, name, tagline, kind, sections) values ('juniper-ash', 'Juniper & Ash', 'Modern global · Small plates & mains', 'casual', '["Small plates","Mains","Dessert"]'::jsonb)
on conflict (slug) do update set name = excluded.name, tagline = excluded.tagline, kind = excluded.kind, sections = excluded.sections;

insert into public.dishes (restaurant_id, code, section, name, price, description, cuisine, flavors, spice, vegan, vegetarian, gluten, dairy, nuts, shellfish, fish, ingredients, light, bold, popular, shareable, tint, sort)
select id, 'broc', 'Small plates', 'Charred Broccolini', 14, 'Lemon, chili crisp, toasted garlic', 'American', '["smoky","fresh"]'::jsonb, 1, true, true, false, false, false, false, false, '[]'::jsonb, true, false, false, true, '#DDE8D5', 0
from public.restaurants where slug = 'juniper-ash'
on conflict (restaurant_id, code) do update set section = excluded.section, name = excluded.name, price = excluded.price, description = excluded.description, cuisine = excluded.cuisine, flavors = excluded.flavors, spice = excluded.spice, vegan = excluded.vegan, vegetarian = excluded.vegetarian, gluten = excluded.gluten, dairy = excluded.dairy, nuts = excluded.nuts, shellfish = excluded.shellfish, fish = excluded.fish, ingredients = excluded.ingredients, light = excluded.light, bold = excluded.bold, popular = excluded.popular, shareable = excluded.shareable, tint = excluded.tint, sort = excluded.sort;

insert into public.dishes (restaurant_id, code, section, name, price, description, cuisine, flavors, spice, vegan, vegetarian, gluten, dairy, nuts, shellfish, fish, ingredients, light, bold, popular, shareable, tint, sort)
select id, 'dump', 'Small plates', 'Spicy Pork Dumplings', 13, 'Chili oil, black vinegar, scallion', 'Chinese', '["savory","tangy","spicy"]'::jsonb, 2, false, false, true, false, false, false, false, '["pork"]'::jsonb, false, false, true, true, '#F2DCCB', 1
from public.restaurants where slug = 'juniper-ash'
on conflict (restaurant_id, code) do update set section = excluded.section, name = excluded.name, price = excluded.price, description = excluded.description, cuisine = excluded.cuisine, flavors = excluded.flavors, spice = excluded.spice, vegan = excluded.vegan, vegetarian = excluded.vegetarian, gluten = excluded.gluten, dairy = excluded.dairy, nuts = excluded.nuts, shellfish = excluded.shellfish, fish = excluded.fish, ingredients = excluded.ingredients, light = excluded.light, bold = excluded.bold, popular = excluded.popular, shareable = excluded.shareable, tint = excluded.tint, sort = excluded.sort;

insert into public.dishes (restaurant_id, code, section, name, price, description, cuisine, flavors, spice, vegan, vegetarian, gluten, dairy, nuts, shellfish, fish, ingredients, light, bold, popular, shareable, tint, sort)
select id, 'burr', 'Small plates', 'Burrata & Stone Fruit', 16, 'Peach, basil, aged balsamic', 'Italian', '["fresh","sweet"]'::jsonb, 0, false, true, false, true, false, false, false, '[]'::jsonb, true, false, false, true, '#F4E6CF', 2
from public.restaurants where slug = 'juniper-ash'
on conflict (restaurant_id, code) do update set section = excluded.section, name = excluded.name, price = excluded.price, description = excluded.description, cuisine = excluded.cuisine, flavors = excluded.flavors, spice = excluded.spice, vegan = excluded.vegan, vegetarian = excluded.vegetarian, gluten = excluded.gluten, dairy = excluded.dairy, nuts = excluded.nuts, shellfish = excluded.shellfish, fish = excluded.fish, ingredients = excluded.ingredients, light = excluded.light, bold = excluded.bold, popular = excluded.popular, shareable = excluded.shareable, tint = excluded.tint, sort = excluded.sort;

insert into public.dishes (restaurant_id, code, section, name, price, description, cuisine, flavors, spice, vegan, vegetarian, gluten, dairy, nuts, shellfish, fish, ingredients, light, bold, popular, shareable, tint, sort)
select id, 'taco', 'Small plates', 'Shrimp Tacos', 19, 'Lime crema, pickled onion, cilantro', 'Mexican', '["tangy","fresh"]'::jsonb, 1, false, false, false, true, false, true, false, '["cilantro","seafood"]'::jsonb, true, false, false, true, '#F6E0D2', 3
from public.restaurants where slug = 'juniper-ash'
on conflict (restaurant_id, code) do update set section = excluded.section, name = excluded.name, price = excluded.price, description = excluded.description, cuisine = excluded.cuisine, flavors = excluded.flavors, spice = excluded.spice, vegan = excluded.vegan, vegetarian = excluded.vegetarian, gluten = excluded.gluten, dairy = excluded.dairy, nuts = excluded.nuts, shellfish = excluded.shellfish, fish = excluded.fish, ingredients = excluded.ingredients, light = excluded.light, bold = excluded.bold, popular = excluded.popular, shareable = excluded.shareable, tint = excluded.tint, sort = excluded.sort;

insert into public.dishes (restaurant_id, code, section, name, price, description, cuisine, flavors, spice, vegan, vegetarian, gluten, dairy, nuts, shellfish, fish, ingredients, light, bold, popular, shareable, tint, sort)
select id, 'cod', 'Mains', 'Miso Black Cod', 34, 'Sweet miso glaze, bok choy, rice', 'Japanese', '["savory","rich","sweet"]'::jsonb, 0, false, false, false, false, false, false, true, '["seafood"]'::jsonb, false, true, false, false, '#E8E1D3', 4
from public.restaurants where slug = 'juniper-ash'
on conflict (restaurant_id, code) do update set section = excluded.section, name = excluded.name, price = excluded.price, description = excluded.description, cuisine = excluded.cuisine, flavors = excluded.flavors, spice = excluded.spice, vegan = excluded.vegan, vegetarian = excluded.vegetarian, gluten = excluded.gluten, dairy = excluded.dairy, nuts = excluded.nuts, shellfish = excluded.shellfish, fish = excluded.fish, ingredients = excluded.ingredients, light = excluded.light, bold = excluded.bold, popular = excluded.popular, shareable = excluded.shareable, tint = excluded.tint, sort = excluded.sort;

insert into public.dishes (restaurant_id, code, section, name, price, description, cuisine, flavors, spice, vegan, vegetarian, gluten, dairy, nuts, shellfish, fish, ingredients, light, bold, popular, shareable, tint, sort)
select id, 'chick', 'Mains', 'Gochujang Fried Chicken', 24, 'Sticky chili glaze, sesame, pickles', 'Korean', '["savory","spicy","sweet"]'::jsonb, 3, false, false, true, false, false, false, false, '[]'::jsonb, false, true, true, true, '#F1D3C4', 5
from public.restaurants where slug = 'juniper-ash'
on conflict (restaurant_id, code) do update set section = excluded.section, name = excluded.name, price = excluded.price, description = excluded.description, cuisine = excluded.cuisine, flavors = excluded.flavors, spice = excluded.spice, vegan = excluded.vegan, vegetarian = excluded.vegetarian, gluten = excluded.gluten, dairy = excluded.dairy, nuts = excluded.nuts, shellfish = excluded.shellfish, fish = excluded.fish, ingredients = excluded.ingredients, light = excluded.light, bold = excluded.bold, popular = excluded.popular, shareable = excluded.shareable, tint = excluded.tint, sort = excluded.sort;

insert into public.dishes (restaurant_id, code, section, name, price, description, cuisine, flavors, spice, vegan, vegetarian, gluten, dairy, nuts, shellfish, fish, ingredients, light, bold, popular, shareable, tint, sort)
select id, 'riso', 'Mains', 'Wild Mushroom Risotto', 26, 'Parmesan, thyme, brown butter', 'Italian', '["rich","savory"]'::jsonb, 0, false, true, false, true, false, false, false, '["mushrooms"]'::jsonb, false, false, false, false, '#E6DDCF', 6
from public.restaurants where slug = 'juniper-ash'
on conflict (restaurant_id, code) do update set section = excluded.section, name = excluded.name, price = excluded.price, description = excluded.description, cuisine = excluded.cuisine, flavors = excluded.flavors, spice = excluded.spice, vegan = excluded.vegan, vegetarian = excluded.vegetarian, gluten = excluded.gluten, dairy = excluded.dairy, nuts = excluded.nuts, shellfish = excluded.shellfish, fish = excluded.fish, ingredients = excluded.ingredients, light = excluded.light, bold = excluded.bold, popular = excluded.popular, shareable = excluded.shareable, tint = excluded.tint, sort = excluded.sort;

insert into public.dishes (restaurant_id, code, section, name, price, description, cuisine, flavors, spice, vegan, vegetarian, gluten, dairy, nuts, shellfish, fish, ingredients, light, bold, popular, shareable, tint, sort)
select id, 'curry', 'Mains', 'Green Curry with Tofu', 22, 'Coconut, Thai basil, jasmine rice', 'Thai', '["tangy","rich","fresh","spicy"]'::jsonb, 2, true, true, false, false, false, false, false, '[]'::jsonb, false, false, false, false, '#DCE6D2', 7
from public.restaurants where slug = 'juniper-ash'
on conflict (restaurant_id, code) do update set section = excluded.section, name = excluded.name, price = excluded.price, description = excluded.description, cuisine = excluded.cuisine, flavors = excluded.flavors, spice = excluded.spice, vegan = excluded.vegan, vegetarian = excluded.vegetarian, gluten = excluded.gluten, dairy = excluded.dairy, nuts = excluded.nuts, shellfish = excluded.shellfish, fish = excluded.fish, ingredients = excluded.ingredients, light = excluded.light, bold = excluded.bold, popular = excluded.popular, shareable = excluded.shareable, tint = excluded.tint, sort = excluded.sort;

insert into public.dishes (restaurant_id, code, section, name, price, description, cuisine, flavors, spice, vegan, vegetarian, gluten, dairy, nuts, shellfish, fish, ingredients, light, bold, popular, shareable, tint, sort)
select id, 'steak', 'Mains', 'Grilled Ribeye', 48, 'Chimichurri, crispy potatoes', 'American', '["smoky","savory","rich"]'::jsonb, 0, false, false, false, false, false, false, false, '["cilantro"]'::jsonb, false, false, true, false, '#E9D6CD', 8
from public.restaurants where slug = 'juniper-ash'
on conflict (restaurant_id, code) do update set section = excluded.section, name = excluded.name, price = excluded.price, description = excluded.description, cuisine = excluded.cuisine, flavors = excluded.flavors, spice = excluded.spice, vegan = excluded.vegan, vegetarian = excluded.vegetarian, gluten = excluded.gluten, dairy = excluded.dairy, nuts = excluded.nuts, shellfish = excluded.shellfish, fish = excluded.fish, ingredients = excluded.ingredients, light = excluded.light, bold = excluded.bold, popular = excluded.popular, shareable = excluded.shareable, tint = excluded.tint, sort = excluded.sort;

insert into public.dishes (restaurant_id, code, section, name, price, description, cuisine, flavors, spice, vegan, vegetarian, gluten, dairy, nuts, shellfish, fish, ingredients, light, bold, popular, shareable, tint, sort)
select id, 'tart', 'Dessert', 'Dark Chocolate Tart', 12, 'Hazelnut praline, sea salt', 'French', '["sweet","rich"]'::jsonb, 0, false, true, true, true, true, false, false, '[]'::jsonb, false, false, true, true, '#E3D7CE', 9
from public.restaurants where slug = 'juniper-ash'
on conflict (restaurant_id, code) do update set section = excluded.section, name = excluded.name, price = excluded.price, description = excluded.description, cuisine = excluded.cuisine, flavors = excluded.flavors, spice = excluded.spice, vegan = excluded.vegan, vegetarian = excluded.vegetarian, gluten = excluded.gluten, dairy = excluded.dairy, nuts = excluded.nuts, shellfish = excluded.shellfish, fish = excluded.fish, ingredients = excluded.ingredients, light = excluded.light, bold = excluded.bold, popular = excluded.popular, shareable = excluded.shareable, tint = excluded.tint, sort = excluded.sort;

insert into public.dishes (restaurant_id, code, section, name, price, description, cuisine, flavors, spice, vegan, vegetarian, gluten, dairy, nuts, shellfish, fish, ingredients, light, bold, popular, shareable, tint, sort)
select id, 'sorb', 'Dessert', 'Yuzu Sorbet', 9, 'Candied ginger, mint', 'Japanese', '["sweet","tangy","fresh"]'::jsonb, 0, true, true, false, false, false, false, false, '[]'::jsonb, true, true, false, true, '#F3EBC8', 10
from public.restaurants where slug = 'juniper-ash'
on conflict (restaurant_id, code) do update set section = excluded.section, name = excluded.name, price = excluded.price, description = excluded.description, cuisine = excluded.cuisine, flavors = excluded.flavors, spice = excluded.spice, vegan = excluded.vegan, vegetarian = excluded.vegetarian, gluten = excluded.gluten, dairy = excluded.dairy, nuts = excluded.nuts, shellfish = excluded.shellfish, fish = excluded.fish, ingredients = excluded.ingredients, light = excluded.light, bold = excluded.bold, popular = excluded.popular, shareable = excluded.shareable, tint = excluded.tint, sort = excluded.sort;

insert into public.restaurants (slug, name, tagline, kind, sections) values ('early-bird', 'Early Bird Coffee', 'Coffee bar · Pastries', 'coffee', '["Drinks","Bakery"]'::jsonb)
on conflict (slug) do update set name = excluded.name, tagline = excluded.tagline, kind = excluded.kind, sections = excluded.sections;

insert into public.dishes (restaurant_id, code, section, name, price, description, cuisine, flavors, spice, vegan, vegetarian, gluten, dairy, nuts, shellfish, fish, ingredients, light, bold, popular, shareable, tint, sort)
select id, 'oatlatte', 'Drinks', 'Oat Milk Latte', 6, 'Double shot, oat milk, hot or iced', 'Cafe', '["rich"]'::jsonb, 0, true, true, false, false, false, false, false, '[]'::jsonb, false, false, true, false, '#EADFCF', 0
from public.restaurants where slug = 'early-bird'
on conflict (restaurant_id, code) do update set section = excluded.section, name = excluded.name, price = excluded.price, description = excluded.description, cuisine = excluded.cuisine, flavors = excluded.flavors, spice = excluded.spice, vegan = excluded.vegan, vegetarian = excluded.vegetarian, gluten = excluded.gluten, dairy = excluded.dairy, nuts = excluded.nuts, shellfish = excluded.shellfish, fish = excluded.fish, ingredients = excluded.ingredients, light = excluded.light, bold = excluded.bold, popular = excluded.popular, shareable = excluded.shareable, tint = excluded.tint, sort = excluded.sort;

insert into public.dishes (restaurant_id, code, section, name, price, description, cuisine, flavors, spice, vegan, vegetarian, gluten, dairy, nuts, shellfish, fish, ingredients, light, bold, popular, shareable, tint, sort)
select id, 'cortado', 'Drinks', 'Cortado', 5, 'Equal parts espresso and steamed milk', 'Cafe', '["rich"]'::jsonb, 0, false, true, false, true, false, false, false, '[]'::jsonb, false, false, false, false, '#E2D3C0', 1
from public.restaurants where slug = 'early-bird'
on conflict (restaurant_id, code) do update set section = excluded.section, name = excluded.name, price = excluded.price, description = excluded.description, cuisine = excluded.cuisine, flavors = excluded.flavors, spice = excluded.spice, vegan = excluded.vegan, vegetarian = excluded.vegetarian, gluten = excluded.gluten, dairy = excluded.dairy, nuts = excluded.nuts, shellfish = excluded.shellfish, fish = excluded.fish, ingredients = excluded.ingredients, light = excluded.light, bold = excluded.bold, popular = excluded.popular, shareable = excluded.shareable, tint = excluded.tint, sort = excluded.sort;

insert into public.dishes (restaurant_id, code, section, name, price, description, cuisine, flavors, spice, vegan, vegetarian, gluten, dairy, nuts, shellfish, fish, ingredients, light, bold, popular, shareable, tint, sort)
select id, 'chai', 'Drinks', 'Spiced Chai', 5.5, 'House chai concentrate, cinnamon, ginger', 'Cafe', '["sweet","spicy"]'::jsonb, 1, false, true, false, true, false, false, false, '[]'::jsonb, false, false, false, false, '#EFD9C2', 2
from public.restaurants where slug = 'early-bird'
on conflict (restaurant_id, code) do update set section = excluded.section, name = excluded.name, price = excluded.price, description = excluded.description, cuisine = excluded.cuisine, flavors = excluded.flavors, spice = excluded.spice, vegan = excluded.vegan, vegetarian = excluded.vegetarian, gluten = excluded.gluten, dairy = excluded.dairy, nuts = excluded.nuts, shellfish = excluded.shellfish, fish = excluded.fish, ingredients = excluded.ingredients, light = excluded.light, bold = excluded.bold, popular = excluded.popular, shareable = excluded.shareable, tint = excluded.tint, sort = excluded.sort;

insert into public.dishes (restaurant_id, code, section, name, price, description, cuisine, flavors, spice, vegan, vegetarian, gluten, dairy, nuts, shellfish, fish, ingredients, light, bold, popular, shareable, tint, sort)
select id, 'matcha', 'Drinks', 'Iced Yuzu Matcha', 6.5, 'Ceremonial matcha, yuzu, sparkling water', 'Japanese', '["fresh","tangy"]'::jsonb, 0, true, true, false, false, false, false, false, '[]'::jsonb, true, true, false, false, '#DCE8CF', 3
from public.restaurants where slug = 'early-bird'
on conflict (restaurant_id, code) do update set section = excluded.section, name = excluded.name, price = excluded.price, description = excluded.description, cuisine = excluded.cuisine, flavors = excluded.flavors, spice = excluded.spice, vegan = excluded.vegan, vegetarian = excluded.vegetarian, gluten = excluded.gluten, dairy = excluded.dairy, nuts = excluded.nuts, shellfish = excluded.shellfish, fish = excluded.fish, ingredients = excluded.ingredients, light = excluded.light, bold = excluded.bold, popular = excluded.popular, shareable = excluded.shareable, tint = excluded.tint, sort = excluded.sort;

insert into public.dishes (restaurant_id, code, section, name, price, description, cuisine, flavors, spice, vegan, vegetarian, gluten, dairy, nuts, shellfish, fish, ingredients, light, bold, popular, shareable, tint, sort)
select id, 'croissant', 'Bakery', 'Butter Croissant', 4.5, 'Laminated daily', 'French', '["rich"]'::jsonb, 0, false, true, true, true, false, false, false, '[]'::jsonb, false, false, true, false, '#F2E3C8', 4
from public.restaurants where slug = 'early-bird'
on conflict (restaurant_id, code) do update set section = excluded.section, name = excluded.name, price = excluded.price, description = excluded.description, cuisine = excluded.cuisine, flavors = excluded.flavors, spice = excluded.spice, vegan = excluded.vegan, vegetarian = excluded.vegetarian, gluten = excluded.gluten, dairy = excluded.dairy, nuts = excluded.nuts, shellfish = excluded.shellfish, fish = excluded.fish, ingredients = excluded.ingredients, light = excluded.light, bold = excluded.bold, popular = excluded.popular, shareable = excluded.shareable, tint = excluded.tint, sort = excluded.sort;

insert into public.dishes (restaurant_id, code, section, name, price, description, cuisine, flavors, spice, vegan, vegetarian, gluten, dairy, nuts, shellfish, fish, ingredients, light, bold, popular, shareable, tint, sort)
select id, 'banana', 'Bakery', 'Banana Walnut Loaf', 4, 'Brown sugar, toasted walnuts', 'American', '["sweet"]'::jsonb, 0, false, true, true, false, true, false, false, '[]'::jsonb, false, false, false, false, '#EAD9C4', 5
from public.restaurants where slug = 'early-bird'
on conflict (restaurant_id, code) do update set section = excluded.section, name = excluded.name, price = excluded.price, description = excluded.description, cuisine = excluded.cuisine, flavors = excluded.flavors, spice = excluded.spice, vegan = excluded.vegan, vegetarian = excluded.vegetarian, gluten = excluded.gluten, dairy = excluded.dairy, nuts = excluded.nuts, shellfish = excluded.shellfish, fish = excluded.fish, ingredients = excluded.ingredients, light = excluded.light, bold = excluded.bold, popular = excluded.popular, shareable = excluded.shareable, tint = excluded.tint, sort = excluded.sort;

insert into public.dishes (restaurant_id, code, section, name, price, description, cuisine, flavors, spice, vegan, vegetarian, gluten, dairy, nuts, shellfish, fish, ingredients, light, bold, popular, shareable, tint, sort)
select id, 'toast', 'Bakery', 'Avocado Toast', 11, 'Sourdough, chili flakes, lemon, herbs', 'American', '["fresh","savory"]'::jsonb, 1, true, true, true, false, false, false, false, '["cilantro"]'::jsonb, false, false, false, false, '#DDE6D0', 6
from public.restaurants where slug = 'early-bird'
on conflict (restaurant_id, code) do update set section = excluded.section, name = excluded.name, price = excluded.price, description = excluded.description, cuisine = excluded.cuisine, flavors = excluded.flavors, spice = excluded.spice, vegan = excluded.vegan, vegetarian = excluded.vegetarian, gluten = excluded.gluten, dairy = excluded.dairy, nuts = excluded.nuts, shellfish = excluded.shellfish, fish = excluded.fish, ingredients = excluded.ingredients, light = excluded.light, bold = excluded.bold, popular = excluded.popular, shareable = excluded.shareable, tint = excluded.tint, sort = excluded.sort;

