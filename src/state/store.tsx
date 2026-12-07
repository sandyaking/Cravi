import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';

import type { LoggedItem, Profile, Visit } from '@/data/types';

/**
 * App state, saved on the device. When accounts arrive (Supabase), the same
 * shape syncs to the server so a member's profile follows them across devices.
 */
type State = {
  hydrated: boolean;
  profile: Profile | null;
  /** Dish ids in "My order", per restaurant slug. */
  trays: Record<string, string[]>;
  /** Dishes the diner marked "Not for me", per restaurant slug. */
  hidden: Record<string, string[]>;
  visits: Visit[];
};

type Action =
  | { type: 'hydrate'; state: Partial<State> }
  | { type: 'setProfile'; profile: Profile | null }
  | { type: 'toggleTray'; slug: string; dishId: string }
  | { type: 'clearTray'; slug: string }
  | { type: 'hide'; slug: string; dishId: string }
  | { type: 'addVisit'; visit: Visit }
  | { type: 'reset' };

const INITIAL: State = { hydrated: false, profile: null, trays: {}, hidden: {}, visits: [] };
const STORAGE_KEY = 'cravi/state/v1';

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'hydrate':
      return { ...s, ...a.state, hydrated: true };
    case 'setProfile':
      return { ...s, profile: a.profile };
    case 'toggleTray': {
      const tray = s.trays[a.slug] ?? [];
      const next = tray.includes(a.dishId) ? tray.filter((x) => x !== a.dishId) : [...tray, a.dishId];
      return { ...s, trays: { ...s.trays, [a.slug]: next } };
    }
    case 'clearTray':
      return { ...s, trays: { ...s.trays, [a.slug]: [] } };
    case 'hide':
      return { ...s, hidden: { ...s.hidden, [a.slug]: [...(s.hidden[a.slug] ?? []), a.dishId] } };
    case 'addVisit':
      return { ...s, visits: [a.visit, ...s.visits] };
    case 'reset':
      return { ...INITIAL, hydrated: true };
  }
}

type Store = State & {
  setProfile: (p: Profile | null) => void;
  toggleTray: (slug: string, dishId: string) => void;
  clearTray: (slug: string) => void;
  hide: (slug: string, dishId: string) => void;
  addVisit: (v: Visit) => void;
  reset: () => void;
  /** Every dish the diner has logged anywhere, newest first. */
  history: LoggedItem[];
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, INITIAL);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => dispatch({ type: 'hydrate', state: raw ? JSON.parse(raw) : {} }))
      .catch(() => dispatch({ type: 'hydrate', state: {} }));
  }, []);

  useEffect(() => {
    if (!state.hydrated) return;
    const { hydrated: _h, ...rest } = state;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(rest)).catch(() => {});
  }, [state]);

  const store = useMemo<Store>(
    () => ({
      ...state,
      history: state.visits.flatMap((v) => v.items),
      setProfile: (profile) => dispatch({ type: 'setProfile', profile }),
      toggleTray: (slug, dishId) => dispatch({ type: 'toggleTray', slug, dishId }),
      clearTray: (slug) => dispatch({ type: 'clearTray', slug }),
      hide: (slug, dishId) => dispatch({ type: 'hide', slug, dishId }),
      addVisit: (visit) => dispatch({ type: 'addVisit', visit }),
      reset: () => dispatch({ type: 'reset' }),
    }),
    [state],
  );

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside <StoreProvider>');
  return s;
}
