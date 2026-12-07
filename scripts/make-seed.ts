// Turns the sample restaurants in src/data/restaurants.ts into SQL.
// Run: node --experimental-strip-types scripts/make-seed.ts > supabase/seed.sql
import { RESTAURANTS } from '../src/data/restaurants.ts';

const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const arr = (xs: string[] = []) => (xs.length ? `array[${xs.map(q).join(', ')}]::text[]` : `'{}'::text[]`);
const b = (x?: boolean) => (x ? 'true' : 'false');

const out: string[] = ['-- Sample restaurants and menus for Cravi. Safe to run more than once.', ''];
for (const r of RESTAURANTS) {
  out.push(
    `insert into public.restaurants (slug, name, tagline, kind, sections) values (${q(r.slug)}, ${q(r.name)}, ${q(r.tagline)}, ${q(r.kind)}, ${arr(r.sections)})`,
    `on conflict (slug) do update set name = excluded.name, tagline = excluded.tagline, kind = excluded.kind, sections = excluded.sections;`,
    '',
  );
  r.dishes.forEach((d, i) => {
    out.push(
      `insert into public.dishes (restaurant_id, key, section, name, price, description, cuisine, flavors, spice, vegan, vegetarian, gluten, dairy, nuts, shellfish, fish, ingredients, light, bold, popular, shareable, tint, sort)`,
      `select id, ${q(d.id)}, ${q(d.section)}, ${q(d.name)}, ${d.price}, ${q(d.description)}, ${q(d.cuisine)}, ${arr(d.flavors)}, ${d.spice}, ${b(d.vegan)}, ${b(d.vegetarian)}, ${b(d.gluten)}, ${b(d.dairy)}, ${b(d.nuts)}, ${b(d.shellfish)}, ${b(d.fish)}, ${arr(d.ingredients)}, ${b(d.light)}, ${b(d.bold)}, ${b(d.popular)}, ${b(d.shareable)}, ${q(d.tint)}, ${i}`,
      `from public.restaurants where slug = ${q(r.slug)}`,
      `on conflict (restaurant_id, key) do update set section = excluded.section, name = excluded.name, price = excluded.price, description = excluded.description, cuisine = excluded.cuisine, flavors = excluded.flavors, spice = excluded.spice, vegan = excluded.vegan, vegetarian = excluded.vegetarian, gluten = excluded.gluten, dairy = excluded.dairy, nuts = excluded.nuts, shellfish = excluded.shellfish, fish = excluded.fish, ingredients = excluded.ingredients, light = excluded.light, bold = excluded.bold, popular = excluded.popular, shareable = excluded.shareable, tint = excluded.tint, sort = excluded.sort;`,
      '',
    );
  });
}
console.log(out.join('\n'));
