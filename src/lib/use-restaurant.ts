import { useEffect, useState } from 'react';

import { getRestaurant } from '@/data/restaurants';
import type { Restaurant } from '@/data/types';

import { fetchRestaurant } from './api';

const cache = new Map<string, Restaurant | null>();
const inflight = new Map<string, Promise<Restaurant | null>>();

function load(slug: string) {
  let p = inflight.get(slug);
  if (!p) {
    p = fetchRestaurant(slug).then((r) => {
      cache.set(slug, r);
      return r;
    });
    inflight.set(slug, p);
  }
  return p;
}

/**
 * A restaurant and its menu from the database. Shows bundled sample data
 * instantly when there is some, then swaps in the live menu.
 */
export function useRestaurant(slug: string | undefined): { restaurant: Restaurant | null; loading: boolean } {
  const initial = slug ? (cache.has(slug) ? cache.get(slug)! : (getRestaurant(slug) ?? null)) : null;
  const [restaurant, setRestaurant] = useState<Restaurant | null>(initial);
  const [loading, setLoading] = useState(!!slug && !cache.has(slug));

  useEffect(() => {
    if (!slug) return;
    let alive = true;
    load(slug).then((r) => {
      if (!alive) return;
      setRestaurant(r);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [slug]);

  return { restaurant, loading: loading && !restaurant };
}
