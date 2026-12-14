import { useSyncExternalStore } from "react";
import type { Venue } from "@/data/types";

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

export type AppRole = "guest" | "business" | null;

export type AppNotification = {
  id: string;
  title: string;
  body: string;
  venueId?: string;
  promoId?: string;
  bookingId?: string;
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

export type BookingStatus = "whatsapp_sent" | "link_sent" | "confirmed" | "declined";

export type TableBooking = {
  id: string;
  venueId: string;
  day: string;
  time: string;
  guests: number;
  guestName: string;
  note?: string;
  prepaymentAmount: number;
  status: BookingStatus;
  createdAt: number;
  linkSentAt?: number;
  confirmedAt?: number;
};

export const INITIAL_SUBSCRIPTIONS = ["khlebnaya", "panorama-18"];

const WD_SHORT = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
const MON_SHORT = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
/** «Пт, 19 дек» через n дней */
export function dayLabel(offset: number) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  if (offset === 0) return "Сегодня";
  if (offset === 1) return "Завтра";
  return `${WD_SHORT[d.getDay()]}, ${d.getDate()} ${MON_SHORT[d.getMonth()]}`;
}

/** Постоянная подтверждённая демо-бронь в аккаунте гостя. */
const DEMO_CONFIRMED_BOOKING: TableBooking = {
  id: "bk-demo-panorama",
  venueId: "panorama-18",
  day: dayLabel(3),
  time: "19:30",
  guests: 2,
  guestName: "Айгерим",
  note: "Столик у панорамного окна",
  prepaymentAmount: 10000,
  status: "confirmed",
  createdAt: Date.now() - 1000 * 60 * 60 * 26,
  linkSentAt: Date.now() - 1000 * 60 * 60 * 25,
  confirmedAt: Date.now() - 1000 * 60 * 60 * 24,
};

type UserState = {
  role: AppRole;
  savedPromos: string[];
  favVenues: string[];
  subscriptions: string[];
  seenStories: string[];
  bookings: TableBooking[];
  notifications: AppNotification[];
  invited: string[];
  onboarded: boolean;
  aiCollections: { id: string; title: string; promoIds: string[]; at: number }[];
  reservedDrops: ReservedDrop[];
  bookedEvents: BookedEvent[];
  claimedSlots: Record<string, string>;
  walletPassAdded: boolean;
  /** Когда подписались на заведение (для «Новое от подписок» и сортировки списка подписок) */
  followedAt: Record<string, number>;
  /** Подписки без пуш-уведомлений (колокольчик выключен) */
  mutedVenues: string[];
  /** Когда лайкнули акцию */
  likedAt: Record<string, number>;
  /** Акции, о скором окончании которых уже напомнили */
  remindedPromos: string[];
  demoSeed: number;
};

export const userStore = createStore<UserState>("ph.user.v3", {
  role: null,
  savedPromos: ["panorama-sunset-set", "orangery-date"],
  favVenues: ["panorama-18", "khlebnaya"],
  subscriptions: [...INITIAL_SUBSCRIPTIONS],
  seenStories: [],
  bookings: [
    {
      id: "bk-pech7",
      venueId: "pech",
      day: "Сегодня",
      time: "20:00",
      guests: 4,
      guestName: "Айгерим",
      note: "Столик у окна на террасе",
      prepaymentAmount: 10000,
      status: "whatsapp_sent",
      createdAt: Date.now() - 1000 * 60 * 18,
    },
    DEMO_CONFIRMED_BOOKING,
  ],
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
      body: "Подпишитесь на любимые места — они будут появляться в ленте выше и чаще.",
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
  followedAt: {},
  mutedVenues: [],
  likedAt: {},
  remindedPromos: [],
  demoSeed: 0,
});

// Миграция для уже открывавших демо: добавляем подтверждённую бронь один раз
if (!userStore.get().demoSeed) {
  userStore.set((s) => ({
    ...s,
    demoSeed: 1,
    bookings: s.bookings.some((b) => b.id === DEMO_CONFIRMED_BOOKING.id) ? s.bookings : [...s.bookings, DEMO_CONFIRMED_BOOKING],
  }));
}

/** Актуальное число подписчиков заведения с учётом подписки текущего пользователя. */
export function liveFollowersCount(venue: Pick<Venue, "id" | "followers">, subscriptions: string[]): number {
  const wasInitial = INITIAL_SUBSCRIPTIONS.includes(venue.id);
  const isNow = subscriptions.includes(venue.id);
  if (isNow && !wasInitial) return venue.followers + 1;
  if (!isNow && wasInitial) return Math.max(0, venue.followers - 1);
  return venue.followers;
}

const toggleIn = (arr: string[], id: string) => (arr.includes(id) ? arr.filter((x) => x !== id) : [id, ...arr]);

export const actions = {
  setRole: (role: AppRole) => userStore.set((s) => ({ ...s, role })),
  /** Лайк = сохранение акции (сигнал для рекомендаций + напоминание до конца акции). */
  toggleSave: (promoId: string) =>
    userStore.set((s) => ({
      ...s,
      savedPromos: toggleIn(s.savedPromos, promoId),
      likedAt: s.savedPromos.includes(promoId) ? s.likedAt : { ...s.likedAt, [promoId]: Date.now() },
    })),
  toggleFav: (venueId: string) => userStore.set((s) => ({ ...s, favVenues: toggleIn(s.favVenues, venueId) })),
  toggleSub: (venueId: string) =>
    userStore.set((s) => {
      const on = s.subscriptions.includes(venueId);
      return {
        ...s,
        subscriptions: toggleIn(s.subscriptions, venueId),
        favVenues: on ? s.favVenues.filter((x) => x !== venueId) : s.favVenues,
        followedAt: on ? s.followedAt : { ...s.followedAt, [venueId]: Date.now() },
        mutedVenues: on ? s.mutedVenues.filter((x) => x !== venueId) : s.mutedVenues,
      };
    }),
  toggleMute: (venueId: string) => userStore.set((s) => ({ ...s, mutedVenues: toggleIn(s.mutedVenues, venueId) })),
  markReminded: (promoIds: string[]) =>
    userStore.set((s) => ({ ...s, remindedPromos: Array.from(new Set([...s.remindedPromos, ...promoIds])) })),
  markStorySeen: (venueId: string) =>
    userStore.set((s) =>
      s.seenStories.includes(venueId) ? s : { ...s, seenStories: [...s.seenStories, venueId] },
    ),
  resetStories: () => userStore.set((s) => ({ ...s, seenStories: [] })),
  createBooking: (input: {
    venueId: string;
    day: string;
    time: string;
    guests: number;
    guestName: string;
    note?: string;
    prepaymentAmount: number;
  }) => {
    const id = `bk-${Math.random().toString(36).slice(2, 8)}`;
    const booking: TableBooking = {
      id,
      ...input,
      status: "whatsapp_sent",
      createdAt: Date.now(),
    };
    userStore.set((s) => ({
      ...s,
      bookings: [booking, ...s.bookings],
    }));
    return booking;
  },
  sendBookingConfirmLink: (bookingId: string, venueName?: string) =>
    userStore.set((s) => {
      const target = s.bookings.find((b) => b.id === bookingId);
      if (!target) return s;
      const updated = s.bookings.map((b) =>
        b.id === bookingId ? { ...b, status: "link_sent" as const, linkSentAt: Date.now() } : b,
      );
      const notif: AppNotification = {
        id: `bk-link-${Date.now()}`,
        title: `${venueName ?? "Ресторан"}: подтвердите бронь`,
        body: `Предоплата получена. Нажмите, чтобы подтвердить столик на ${target.day.toLowerCase()}, ${target.time} (${target.guests} чел.).`,
        venueId: target.venueId,
        bookingId,
        at: Date.now(),
      };
      return {
        ...s,
        bookings: updated,
        notifications: [notif, ...s.notifications].slice(0, 50),
      };
    }),
  confirmBooking: (bookingId: string) =>
    userStore.set((s) => ({
      ...s,
      bookings: s.bookings.map((b) =>
        b.id === bookingId ? { ...b, status: "confirmed" as const, confirmedAt: Date.now() } : b,
      ),
    })),
  declineBooking: (bookingId: string) =>
    userStore.set((s) => ({
      ...s,
      bookings: s.bookings.map((b) =>
        b.id === bookingId ? { ...b, status: "declined" as const } : b,
      ),
    })),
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
