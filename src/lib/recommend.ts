import type { Dish, LoggedItem, Profile, Restaurant } from '@/data/types';

export const MOODS = ['Light', 'Hearty', 'Popular here', 'Under $20', 'Surprise me'] as const;
export type Mood = (typeof MOODS)[number];

export type Ranked = {
  dish: Dish;
  score: number;
  /** 60–98, shown as "% match" */
  match: number;
  reason: string;
};

/**
 * Safety first: a hard dietary conflict. This is plain rules, never AI,
 * so a dish that conflicts can never be recommended.
 */
export function hardConflict(d: Dish, diet: string[]): string | null {
  if (diet.includes('Vegan') && !d.vegan) return 'Not vegan';
  if (diet.includes('Vegetarian') && !d.vegetarian) return 'Not vegetarian';
  if (diet.includes('Gluten-free') && d.gluten) return 'Contains gluten';
  if (diet.includes('Dairy-free') && d.dairy) return 'Contains dairy';
  if (diet.includes('Nut allergy') && d.nuts) return 'Contains nuts';
  if (diet.includes('Shellfish allergy') && d.shellfish) return 'Contains shellfish';
  return null;
}

const DISLIKE_TO_INGREDIENT: Record<string, string> = {
  Mushrooms: 'mushrooms',
  Cilantro: 'cilantro',
  Seafood: 'seafood',
  Pork: 'pork',
};

export function dislikeHit(d: Dish, dislikes: string[]): string | null {
  for (const x of dislikes) {
    if ((d.ingredients ?? []).includes(DISLIKE_TO_INGREDIENT[x])) return x;
  }
  return null;
}

/** Traits learned from ratings: +ve for things rated 4–5 stars, -ve for 1–2 stars. */
export type Learned = { flavors: Record<string, number>; cuisines: Record<string, number>; loved: LoggedItem[] };

export function learnFromHistory(items: LoggedItem[]): Learned {
  const learned: Learned = { flavors: {}, cuisines: {}, loved: [] };
  for (const it of items) {
    if (!it.stars) continue;
    const w = it.stars - 3; // 5★ → +2, 1★ → -2
    for (const f of it.flavors) learned.flavors[f] = (learned.flavors[f] ?? 0) + w;
    learned.cuisines[it.cuisine] = (learned.cuisines[it.cuisine] ?? 0) + w;
    if (it.stars >= 4) learned.loved.push(it);
  }
  return learned;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function scoreDish(d: Dish, p: Profile, learned: Learned, mood: Mood | null, personalised: boolean) {
  let s = 62;
  let reason: string | null = null;
  const tol = p.spice ?? 1;
  const adv = p.adventure ?? 1;
  const liked = p.flavors.map((x) => x.toLowerCase());

  // Something similar the diner already loved beats everything else as a reason.
  const twin = learned.loved.find(
    (it) => it.dishId !== d.id && (it.cuisine === d.cuisine || it.flavors.filter((f) => d.flavors.includes(f)).length >= 2),
  );
  if (twin) {
    s += 10;
    reason = `Like the ${twin.name} you rated ${twin.stars} stars`;
  }
  for (const f of d.flavors) s += Math.max(-6, Math.min(6, (learned.flavors[f] ?? 0) * 2));
  s += Math.max(-8, Math.min(8, (learned.cuisines[d.cuisine] ?? 0) * 3));

  if (p.cuisines.includes(d.cuisine)) {
    s += 14;
    reason ??= `You love ${d.cuisine} food`;
  }
  const fl = d.flavors.filter((f) => liked.includes(f));
  s += fl.length * 7;
  if (fl.length) reason ??= fl.length > 1 ? `${cap(fl[0])} and ${fl[1]}, the way you like it` : `${cap(fl[0])}, the way you like it`;

  if (d.spice > tol) s -= 18 * (d.spice - tol);
  if (tol >= 2 && d.spice >= 2) {
    s += 10;
    reason ??= 'Brings the heat you asked for';
  }
  if (d.bold) s += adv === 2 ? 12 : adv === 0 ? -8 : 0;
  if (d.bold && adv === 2) reason ??= 'Something new for you to try';
  if (d.popular) {
    s += personalised ? 5 : 14;
    reason ??= 'One of the most ordered dishes here';
  }

  if (mood === 'Light') s += d.light ? 18 : -12;
  if (mood === 'Hearty') s += d.light ? -12 : 14;
  if (mood === 'Popular here') {
    s += d.popular ? 20 : -6;
    if (d.popular) reason = 'One of the most ordered dishes here';
  }
  if (mood === 'Under $20') s += d.price < 20 ? 18 : -30;
  if (mood === 'Surprise me') {
    s += d.bold ? 22 : -4;
    if (d.bold) reason = 'A bold one, since you asked';
  }

  reason ??= d.light ? 'Light and easy, a safe bet' : 'A solid match for your taste';
  return { score: s, reason };
}

/**
 * Rank a restaurant's dishes for one diner.
 * 1. Filter out hard conflicts and disliked ingredients (rules).
 * 2. Score what's left against the profile, learned ratings and mood.
 * Later the scoring step can be swapped for (or blended with) an AI ranking call.
 */
export function rankDishes(
  r: Restaurant,
  profile: Profile | null,
  history: LoggedItem[],
  opts: { mood?: Mood | null; hidden?: string[] } = {},
): Ranked[] {
  const p = profile ?? { diet: [], dislikes: [], spice: null, cuisines: [], flavors: [], adventure: null };
  const learned = learnFromHistory(history);
  const hidden = opts.hidden ?? [];
  return r.dishes
    .filter((d) => !hardConflict(d, p.diet) && !dislikeHit(d, p.dislikes) && !hidden.includes(d.id))
    .map((d) => {
      const { score, reason } = scoreDish(d, p, learned, opts.mood ?? null, !!profile);
      return { dish: d, score, reason, match: Math.max(60, Math.min(98, Math.round(score))) };
    })
    .sort((a, b) => b.score - a.score);
}

export function dietTags(d: Dish): string {
  const t: string[] = [];
  if (d.vegan) t.push('Vegan');
  else if (d.vegetarian) t.push('Vegetarian');
  if (!d.gluten) t.push('Gluten-free');
  if (d.spice >= 2) t.push('Spicy');
  return t.join(' · ');
}

export function allergenText(d: Dish): string {
  const a: string[] = [];
  if (d.gluten) a.push('gluten');
  if (d.dairy) a.push('dairy');
  if (d.nuts) a.push('tree nuts');
  if (d.shellfish) a.push('shellfish');
  if (d.fish) a.push('fish');
  return a.length ? cap(a.join(', ')) : 'None of the major allergens listed';
}

export function money(n: number): string {
  return Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`;
}
