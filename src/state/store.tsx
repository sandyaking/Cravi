import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useReducer, useRef, type ReactNode } from 'react';

import type { LoggedItem, Profile, Visit } from '@/data/types';
import { deleteMyData, loadProfile, loadVisits, saveProfile, uploadVisit } from '@/lib/api';
import { supabase } from '@/lib/supabase';

/**
 * App state. Guests keep everything on the device. Members (signed in) also
 * sync their profile and meals to Supabase, so they follow them to any device.
 */
type State = {
  hydrated: boolean;
  userId: string | null;
  email: string | null;
  profile: Profile | null;
  /** Ticked "I'm 18 or older" on the sign-in screen. Saved to the account once signed in. */
  confirmedAdult: boolean;
  /** Dish ids in "My order", per restaurant slug. */
  trays: Record<string, string[]>;
  /** Dishes the diner marked "Not for me", per restaurant slug. */
  hidden: Record<string, string[]>;
  visits: Visit[];
};

type Action =
  | { type: 'hydrate'; state: Partial<State> }
  | { type: 'setUser'; userId: string | null; email: string | null }
  | { type: 'setProfile'; profile: Profile | null }
  | { type: 'setConfirmedAdult'; value: boolean }
  | { type: 'toggleTray'; slug: string; dishId: string }
  | { type: 'clearTray'; slug: string }
  | { type: 'hide'; slug: string; dishId: string }
  | { type: 'addVisit'; visit: Visit }
  | { type: 'setVisits'; visits: Visit[] }
  | { type: 'markSynced'; id: string }
  | { type: 'reset' };

const INITIAL: State = {
  hydrated: false,
  userId: null,
  email: null,
  profile: null,
  confirmedAdult: false,
  trays: {},
  hidden: {},
  visits: [],
};
const STORAGE_KEY = 'cravi/state/v1';

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'hydrate':
      return { ...s, ...a.state, userId: s.userId, email: s.email, hydrated: true };
    case 'setUser':
      return { ...s, userId: a.userId, email: a.email };
    case 'setProfile':
      return { ...s, profile: a.profile };
    case 'setConfirmedAdult':
      return { ...s, confirmedAdult: a.value };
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
    case 'setVisits':
      return { ...s, visits: a.visits };
    case 'markSynced':
      return { ...s, visits: s.visits.map((v) => (v.id === a.id ? { ...v, synced: true } : v)) };
    case 'reset':
      return { ...INITIAL, hydrated: true, userId: s.userId, email: s.email };
  }
}

function isBlank(p: Profile | null): boolean {
  return !p || (!p.diet.length && !p.dislikes.length && !p.cuisines.length && !p.flavors.length && p.spice === null && p.adventure === null);
}

type Store = State & {
  setProfile: (p: Profile | null) => void;
  setConfirmedAdult: (v: boolean) => void;
  toggleTray: (slug: string, dishId: string) => void;
  clearTray: (slug: string) => void;
  hide: (slug: string, dishId: string) => void;
  addVisit: (v: Visit) => void;
  /** Deletes the diner's data on this device and, if signed in, in their account. */
  deleteAllData: () => Promise<void>;
  signOut: () => Promise<void>;
  /** Every dish the diner has logged anywhere, newest first. */
  history: LoggedItem[];
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, INITIAL);
  const stateRef = useRef(state);
  useLayoutEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Load what this device saved last time.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => dispatch({ type: 'hydrate', state: raw ? JSON.parse(raw) : {} }))
      .catch(() => dispatch({ type: 'hydrate', state: {} }));
  }, []);

  // Save on every change.
  useEffect(() => {
    if (!state.hydrated) return;
    const { hydrated: _h, userId: _u, email: _e, ...rest } = state;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(rest)).catch(() => {});
  }, [state]);

  // Follow sign-in and sign-out.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user;
      dispatch({ type: 'setUser', userId: u?.id ?? null, email: u?.email ?? null });
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user;
      dispatch({ type: 'setUser', userId: u?.id ?? null, email: u?.email ?? null });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // When someone signs in: merge this device's guest data into their account, then load the account.
  useEffect(() => {
    const uid = state.userId;
    if (!state.hydrated || !uid) return;
    let cancelled = false;
    (async () => {
      try {
        const local = stateRef.current;
        const remote = await loadProfile(uid);
        const keep = isBlank(remote) ? local.profile : remote;
        if (keep) {
          await saveProfile(uid, keep, local.confirmedAdult || undefined);
          if (!cancelled) dispatch({ type: 'setProfile', profile: keep });
        }
        const unsynced = local.visits.filter((v) => !v.synced);
        const stillLocal: Visit[] = [];
        for (const v of unsynced) {
          const ok = await uploadVisit(v).catch(() => false);
          if (!ok) stillLocal.push(v);
        }
        const remoteVisits = await loadVisits();
        if (!cancelled) {
          const merged = [...stillLocal, ...remoteVisits].sort((a, b) => b.date.localeCompare(a.date));
          dispatch({ type: 'setVisits', visits: merged });
        }
      } catch {
        // Offline or not set up yet: the app keeps working from this device's data.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [state.userId, state.hydrated]);

  const store = useMemo<Store>(
    () => ({
      ...state,
      history: state.visits.flatMap((v) => v.items),
      setProfile: (profile) => {
        dispatch({ type: 'setProfile', profile });
        const uid = stateRef.current.userId;
        if (uid && profile) saveProfile(uid, profile).catch(() => {});
      },
      setConfirmedAdult: (value) => dispatch({ type: 'setConfirmedAdult', value }),
      toggleTray: (slug, dishId) => dispatch({ type: 'toggleTray', slug, dishId }),
      clearTray: (slug) => dispatch({ type: 'clearTray', slug }),
      hide: (slug, dishId) => dispatch({ type: 'hide', slug, dishId }),
      addVisit: (visit) => {
        dispatch({ type: 'addVisit', visit });
        if (stateRef.current.userId) {
          uploadVisit(visit)
            .then((ok) => ok && dispatch({ type: 'markSynced', id: visit.id }))
            .catch(() => {});
        }
      },
      deleteAllData: async () => {
        const uid = stateRef.current.userId;
        if (uid) await deleteMyData(uid).catch(() => {});
        dispatch({ type: 'reset' });
      },
      signOut: async () => {
        await supabase.auth.signOut().catch(() => {});
        // Clear this device so the next person to use it starts fresh.
        dispatch({ type: 'reset' });
      },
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
