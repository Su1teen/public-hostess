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

export type ReservedDrop = {
  dropId: string;
  code: string;
  reservedAt: number;
};

export type BookedEvent = {
  eventId: string;
  code: string;
  guests: number;
  bookedAt: number;
};

type UserState = {
  savedPromos: string[];
  favVenues: string[];
  subscriptions: string[];
  notifications: AppNotification[];
  invited: string[];
  onboarded: boolean;
  aiCollections: { id: string; title: string; promoIds: string[]; at: number }[];
  reservedDrops: ReservedDrop[];
  bookedEvents: BookedEvent[];
  claimedSlots: Record<string, string>;
  walletPassAdded: boolean;
};

export const userStore = createStore<UserState>("ph.user.v2", {
  savedPromos: ["panorama-sunset-set", "orangery-date"],
  favVenues: ["panorama-18", "khlebnaya"],
  subscriptions: ["khlebnaya", "panorama-18"],
  notifications: [
    {
      id: "drop-alert",
      title: "Хлебная лавка выложила 3 вечерних бокса",
      body: "Выпечка на 6 400 ₸ за 2 190 ₸ — самовывоз сегодня с 20:00 до 21:00.",
      venueId: "khlebnaya",
      at: Date.now() - 1000 * 60 * 12,
    },
    {
      id: "welcome",
      title: "Добро пожаловать в Hostess",
      body: "Подпишитесь на любимые места — пришлём, когда появятся вечерние дропы или новые скидки.",
      at: Date.now() - 1000 * 60 * 48,
    },
  ],
  invited: [],
  onboarded: false,
  aiCollections: [],
  reservedDrops: [],
  bookedEvents: [],
  claimedSlots: {},
  walletPassAdded: false,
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
  reserveDrop: (dropId: string) => {
    const code = `DRP-${dropId.slice(-4).toUpperCase()}-${Math.floor(10 + Math.random() * 89)}`;
    userStore.set((s) => {
      if (s.reservedDrops.some((d) => d.dropId === dropId)) return s;
      return {
        ...s,
        reservedDrops: [{ dropId, code, reservedAt: Date.now() }, ...s.reservedDrops],
      };
    });
    return code;
  },
  cancelDrop: (dropId: string) =>
    userStore.set((s) => ({
      ...s,
      reservedDrops: s.reservedDrops.filter((d) => d.dropId !== dropId),
    })),
  bookEvent: (eventId: string, guests = 2) => {
    const code = `EVT-${eventId.slice(-4).toUpperCase()}-${Math.floor(10 + Math.random() * 89)}`;
    userStore.set((s) => {
      if (s.bookedEvents.some((e) => e.eventId === eventId)) return s;
      return {
        ...s,
        bookedEvents: [{ eventId, code, guests, bookedAt: Date.now() }, ...s.bookedEvents],
      };
    });
    return code;
  },
  claimSlot: (offerId: string, time: string) =>
    userStore.set((s) => ({
      ...s,
      claimedSlots: { ...s.claimedSlots, [offerId]: time },
    })),
  setWalletPassAdded: () => userStore.set((s) => ({ ...s, walletPassAdded: true })),
  setOnboarded: () => userStore.set((s) => ({ ...s, onboarded: true })),
};
