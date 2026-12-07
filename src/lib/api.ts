import { RESTAURANTS } from '@/data/restaurants';
import type { Dish, Flavor, LoggedItem, Profile, Restaurant, Visit } from '@/data/types';

import { supabase } from './supabase';

type DishRow = {
  id: string;
  code: string;
  section: string;
  name: string;
  price: number | string;
  description: string;
  cuisine: string;
  flavors: string[];
  spice: number;
  vegan: boolean;
  vegetarian: boolean;
  gluten: boolean;
  dairy: boolean;
  nuts: boolean;
  shellfish: boolean;
  fish: boolean;
  ingredients: string[];
  light: boolean;
  bold: boolean;
  popular: boolean;
  shareable: boolean;
  tint: string;
  available: boolean;
  sort: number;
};

function toDish(r: DishRow): Dish {
  return {
    id: r.code,
    section: r.section,
    name: r.name,
    price: Number(r.price),
    description: r.description,
    cuisine: r.cuisine,
    flavors: r.flavors as Flavor[],
    spice: Math.max(0, Math.min(3, r.spice)) as Dish['spice'],
    vegan: r.vegan,
    vegetarian: r.vegetarian,
    gluten: r.gluten,
    dairy: r.dairy,
    nuts: r.nuts,
    shellfish: r.shellfish,
    fish: r.fish,
    ingredients: r.ingredients,
    light: r.light,
    bold: r.bold,
    popular: r.popular,
    shareable: r.shareable,
    tint: r.tint,
  };
}

/**
 * Load a restaurant and its menu from the database.
 * Falls back to the bundled sample data if the database is unreachable or not set up yet.
 */
export async function fetchRestaurant(slug: string): Promise<Restaurant | null> {
  const { data, error } = await supabase
    .from('restaurants')
    .select('slug, name, tagline, kind, sections, dishes(*)')
    .eq('slug', slug)
    .maybeSingle();
  if (error || !data) return RESTAURANTS.find((r) => r.slug === slug) ?? null;
  const rows = ((data.dishes ?? []) as DishRow[]).filter((d) => d.available).sort((a, b) => a.sort - b.sort);
  return {
    slug: data.slug,
    name: data.name,
    tagline: data.tagline,
    kind: data.kind as Restaurant['kind'],
    sections: data.sections,
    dishes: rows.map(toDish),
  };
}

export async function fetchRestaurantList(): Promise<Pick<Restaurant, 'slug' | 'name' | 'tagline'>[]> {
  const { data, error } = await supabase.from('restaurants').select('slug, name, tagline').order('name');
  if (error || !data?.length) return RESTAURANTS.map(({ slug, name, tagline }) => ({ slug, name, tagline }));
  return data;
}

// ── Profiles ──

export async function loadProfile(userId: string): Promise<Profile | null> {
  const { data } = await supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle();
  if (!data) return null;
  return {
    diet: data.diet,
    dislikes: data.dislikes,
    spice: data.spice,
    cuisines: data.cuisines,
    flavors: data.flavors,
    adventure: data.adventure,
  };
}

export async function saveProfile(userId: string, p: Profile, confirmedAdult?: boolean) {
  const row: Record<string, unknown> = { user_id: userId, ...p, updated_at: new Date().toISOString() };
  if (confirmedAdult !== undefined) row.confirmed_adult = confirmedAdult;
  const { error } = await supabase.from('profiles').upsert(row);
  if (error) throw error;
}

// ── Visits and ratings ──

/** Upload one meal. Returns false if the restaurant isn't in the database (e.g. sample data only). */
export async function uploadVisit(v: Visit): Promise<boolean> {
  const { data: rest } = await supabase.from('restaurants').select('id, dishes(id, code)').eq('slug', v.restaurantSlug).maybeSingle();
  if (!rest) return false;
  const dishIds = new Map(((rest.dishes ?? []) as { id: string; code: string }[]).map((d) => [d.code, d.id]));

  const { data: visit, error } = await supabase
    .from('visits')
    .upsert({ restaurant_id: rest.id, visited_at: v.date, client_id: v.id }, { onConflict: 'user_id,client_id' })
    .select('id')
    .single();
  if (error) throw error;

  // Replace the items so re-uploading the same meal never duplicates them.
  await supabase.from('order_items').delete().eq('visit_id', visit.id);
  const items = v.items
    .filter((i) => dishIds.has(i.dishId))
    .map((i) => ({
      visit_id: visit.id,
      dish_id: dishIds.get(i.dishId),
      recommended: i.recommended,
      rank: i.rank,
      stars: i.stars,
      tags: i.tags,
    }));
  if (items.length) {
    const { error: itemErr } = await supabase.from('order_items').insert(items);
    if (itemErr) throw itemErr;
  }
  return true;
}

type VisitRow = {
  client_id: string | null;
  id: string;
  visited_at: string;
  restaurants: { slug: string; name: string } | null;
  order_items: {
    recommended: boolean;
    rank: number | null;
    stars: number | null;
    tags: string[];
    dishes: { code: string; name: string; cuisine: string; flavors: string[]; price: number | string } | null;
  }[];
};

export async function loadVisits(): Promise<Visit[]> {
  const { data, error } = await supabase
    .from('visits')
    .select('id, client_id, visited_at, restaurants(slug, name), order_items(recommended, rank, stars, tags, dishes(code, name, cuisine, flavors, price))')
    .order('visited_at', { ascending: false })
    .limit(200);
  if (error || !data) return [];
  return (data as unknown as VisitRow[]).map((v) => ({
    id: v.client_id ?? v.id,
    restaurantSlug: v.restaurants?.slug ?? '',
    restaurantName: v.restaurants?.name ?? 'Restaurant',
    date: v.visited_at,
    synced: true,
    items: v.order_items
      .filter((i) => i.dishes)
      .map(
        (i): LoggedItem => ({
          dishId: i.dishes!.code,
          name: i.dishes!.name,
          cuisine: i.dishes!.cuisine,
          flavors: i.dishes!.flavors as Flavor[],
          price: Number(i.dishes!.price),
          recommended: i.recommended,
          rank: i.rank,
          stars: i.stars,
          tags: i.tags,
        }),
      ),
  }));
}

/** Deletes everything this user stored. (Removing the login itself needs a server function: next step.) */
export async function deleteMyData(userId: string) {
  await supabase.from('visits').delete().eq('user_id', userId);
  await supabase.from('profiles').delete().eq('user_id', userId);
}
