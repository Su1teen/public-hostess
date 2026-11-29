import { useSyncExternalStore } from "react";

/** Крошечный persistent-стор на localStorage + useSyncExternalStore. */
export function createStore<T>(key: string, initial: T) {
  let state: T = initial;
  try {
    const raw = localStorage.getItem(key);
    if (raw) state = { ...initial, ...JSON.parse(raw) };
  } catch {
    /* приватный режим и т.п. */
  }
  const listeners = new Set<() => void>();
  const get = () => state;
  const set = (next: T | ((s: T) => T)) => {
    state = typeof next === "function" ? (next as (s: T) => T)(state) : next;
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      /* квота */
    }
    listeners.forEach((l) => l());
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  };
  function use(): T;
  function use<S>(sel: (s: T) => S): S;
  function use<S>(sel?: (s: T) => S) {
    return useSyncExternalStore(subscribe, () => (sel ? sel(state) : state));
  }
  return { get, set, subscribe, use };
}

export type AppNotification = {
  id: string;
  title: string;
  body: string;
  venueId?: string;
  promoId?: string;
  at: number;
  read?: boolean;
};

type UserState = {
  savedPromos: string[];
  favVenues: string[];
  subscriptions: string[];
  notifications: AppNotification[];
  invited: string[];
  onboarded: boolean;
  aiCollections: { id: string; title: string; promoIds: string[]; at: number }[];
};

export const userStore = createStore<UserState>("ph.user.v1", {
  savedPromos: [],
  favVenues: [],
  subscriptions: [],
  notifications: [
    {
      id: "welcome",
      title: "Добро пожаловать в Hostess",
      body: "Подпишитесь на любимые места — пришлём, когда у них появится новая акция.",
      at: Date.now() - 1000 * 60 * 40,
    },
  ],
  invited: [],
  onboarded: false,
  aiCollections: [],
});

const toggleIn = (arr: string[], id: string) => (arr.includes(id) ? arr.filter((x) => x !== id) : [id, ...arr]);

export const actions = {
  toggleSave: (promoId: string) => userStore.set((s) => ({ ...s, savedPromos: toggleIn(s.savedPromos, promoId) })),
  toggleFav: (venueId: string) => userStore.set((s) => ({ ...s, favVenues: toggleIn(s.favVenues, venueId) })),
  toggleSub: (venueId: string) => userStore.set((s) => ({ ...s, subscriptions: toggleIn(s.subscriptions, venueId) })),
  pushNotification: (n: Omit<AppNotification, "id" | "at">) =>
    userStore.set((s) => ({
      ...s,
      notifications: [{ ...n, id: Math.random().toString(36).slice(2), at: Date.now() }, ...s.notifications].slice(0, 50),
    })),
  readAll: () => userStore.set((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
  invite: (name: string) => userStore.set((s) => ({ ...s, invited: [...s.invited, name] })),
  saveCollection: (title: string, promoIds: string[]) =>
    userStore.set((s) => ({
      ...s,
      aiCollections: [{ id: Math.random().toString(36).slice(2), title, promoIds, at: Date.now() }, ...s.aiCollections],
    })),
  setOnboarded: () => userStore.set((s) => ({ ...s, onboarded: true })),
};
