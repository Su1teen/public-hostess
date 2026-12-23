import { useMemo } from "react";
import { createStore, userStore } from "./store";
import type { CreativeSpec } from "@/data/creatives";
import { photo } from "@/data/images";
import type { Venue } from "@/data/types";

export type DurationHours = 6 | 12 | 24 | 72 | 168;

export const DURATION_OPTIONS: { hours: DurationHours; label: string; short: string; hint: string }[] = [
  { hours: 6, label: "6 часов", short: "6 ч", hint: "Вечерний слот" },
  { hours: 12, label: "12 часов", short: "12 ч", hint: "До конца дня" },
  { hours: 24, label: "24 часа", short: "24 ч", hint: "Сутки в ленте" },
  { hours: 72, label: "3 дня", short: "3 дн.", hint: "Уикенд-акция" },
  { hours: 168, label: "7 дней", short: "7 дн.", hint: "Неделя" },
];

export function formatDuration(hours: DurationHours): string {
  return DURATION_OPTIONS.find((d) => d.hours === hours)?.label ?? `${hours} ч`;
}

/**
 * Этапы публикации (как в Meta Business Suite / Instagram):
 * Черновик → Проверка (модерация Hostess) → В очереди → В ленте → Завершён. Пауза — из «В ленте».
 */
export type PostStatus = "draft" | "review" | "scheduled" | "live" | "paused" | "ended";

export const POST_STAGES: { id: PostStatus; label: string; short: string }[] = [
  { id: "draft", label: "Черновики", short: "Черновик" },
  { id: "review", label: "Проверка", short: "На проверке" },
  { id: "scheduled", label: "В очереди", short: "В очереди" },
  { id: "live", label: "В ленте", short: "В ленте" },
  { id: "paused", label: "Пауза", short: "Пауза" },
  { id: "ended", label: "Завершены", short: "Завершён" },
];

/** Метки поста: помогают ленте и фильтрам гостя (и бизнесу — не путаться в очереди). */
export const POST_TAGS = ["Акция дня", "Новинка", "Сет", "Бранч", "Ивент", "Хит", "Только в Hostess", "Последний шанс"] as const;

/** Сколько длится модерация в демо, мс. */
export const REVIEW_MS = 4000;

/** Публикация: карточка-пост в ленте или вертикальная сторис. */
export type PostKind = "post" | "story";

export type ScheduledPost = {
  id: string;
  /** Нет поля — обычный пост */
  kind?: PostKind;
  venueId: string;
  spec: CreativeSpec;
  price?: number;
  durationHours: DurationHours;
  /** Дата публикации YYYY-MM-DD */
  dateIso: string;
  /** Время старта HH:MM */
  startTime: string;
  status: PostStatus;
  caption: string;
  createdAt: number;
  tags?: string[];
  /** После проверки сразу в ленту (а не по расписанию) */
  publishNow?: boolean;
  reviewAt?: number;
};

export type VenueProfilePatch = {
  name?: string;
  cuisine?: string;
  about?: string;
  why?: string;
  hours?: string;
  address?: string;
  coverPhoto?: string;
};

type BusinessState = {
  activeVenueId: string;
  scheduledPosts: ScheduledPost[];
  overrides: Record<string, VenueProfilePatch>;
  hiddenPromoIds: Record<string, string[]>;
};

export function isoDateOffset(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function seedQueue(): ScheduledPost[] {
  return [
    {
      id: "qp-pech-1",
      venueId: "pech",
      spec: {
        template: "happy",
        format: "4:5",
        palette: "forest",
        photo: photo("pizza"),
        brand: "Pech",
        headline: "Вторая пицца в подарок",
        sub: "Дровяная печь, терраса у Есиля",
        badge: "1+1",
        meta: "Пн–Чт · 12:00–17:00",
      },
      price: 3600,
      durationHours: 24,
      dateIso: isoDateOffset(0),
      startTime: "12:00",
      status: "live",
      tags: ["Хит", "Акция дня"],
      caption: "Вторая пицца из дровяной печи в подарок — в зале и на террасе.",
      createdAt: Date.now() - 1000 * 60 * 90,
    },
    {
      id: "qp-pech-2",
      venueId: "pech",
      spec: {
        template: "editorial",
        format: "4:5",
        palette: "noir",
        photo: photo("pasta"),
        brand: "Pech",
        headline: "Тихий вечер −25% на пасту",
        sub: "Только по брони в Hostess",
        badge: "−25%",
        meta: "Завтра · 16:00–19:00",
      },
      price: 3375,
      durationHours: 12,
      dateIso: isoDateOffset(1),
      startTime: "16:00",
      status: "scheduled",
      tags: ["Только в Hostess"],
      caption: "Закрываем тихие часы вторника скидкой на домашнюю пасту.",
      createdAt: Date.now() - 1000 * 60 * 40,
    },
    {
      id: "qp-pech-3",
      venueId: "pech",
      spec: {
        template: "cover",
        format: "9:16",
        palette: "cream",
        photo: photo("terraceHall"),
        brand: "Pech",
        headline: "Семейный бранч на набережной",
        sub: "Детский мастер-класс и фокачча",
        badge: "4 000 ₸",
        meta: "Сб · 11:00–15:00",
      },
      price: 4000,
      durationHours: 72,
      dateIso: isoDateOffset(2),
      startTime: "11:00",
      status: "review",
      reviewAt: Date.now(),
      tags: ["Бранч", "Ивент"],
      caption: "Мастер-класс по пицце для детей 5–12 лет в субботу.",
      createdAt: Date.now() - 1000 * 60 * 25,
    },
    {
      id: "qp-pech-4",
      venueId: "pech",
      spec: {
        template: "swiss",
        format: "4:5",
        palette: "cobalt",
        photo: photo("wineToast"),
        brand: "Pech",
        headline: "Апероль + Буррата на двоих",
        sub: "Вечерний сет с видом на воду",
        badge: "−20%",
        meta: "Пт · 18:00–22:00",
      },
      price: 6800,
      durationHours: 168,
      dateIso: isoDateOffset(4),
      startTime: "18:00",
      status: "draft",
      tags: ["Сет"],
      caption: "Вечерний сет выходного дня.",
      createdAt: Date.now() - 1000 * 60 * 10,
    },
    {
      id: "qp-pech-0",
      venueId: "pech",
      spec: {
        template: "happy",
        format: "4:5",
        palette: "cream",
        photo: photo("pizzaTop"),
        brand: "Pech",
        headline: "Бизнес-ланч с пиццей −30%",
        sub: "Будни до 16:00",
        badge: "−30%",
        meta: "Пн–Пт · 12:00–16:00",
      },
      price: 3900,
      durationHours: 72,
      dateIso: isoDateOffset(-4),
      startTime: "12:00",
      status: "ended",
      tags: ["Акция дня"],
      caption: "Ланч-неделя завершена: 214 переходов, 38 броней.",
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 5,
    },
  ];
}

export const businessStore = createStore<BusinessState>("ph.biz.v2", {
  activeVenueId: "pech",
  scheduledPosts: seedQueue(),
  overrides: {},
  hiddenPromoIds: {},
});

const uid = () => Math.random().toString(36).slice(2, 9);

export const bizActions = {
  setActiveVenue: (venueId: string) => businessStore.set((s) => ({ ...s, activeVenueId: venueId })),
  addScheduledPost: (post: Omit<ScheduledPost, "id" | "createdAt">) => {
    const item: ScheduledPost = { ...post, id: `qp-${uid()}`, createdAt: Date.now() };
    businessStore.set((s) => ({ ...s, scheduledPosts: [item, ...s.scheduledPosts] }));
    return item;
  },
  setPostStatus: (postId: string, status: PostStatus) =>
    businessStore.set((s) => ({
      ...s,
      scheduledPosts: s.scheduledPosts.map((p) =>
        p.id === postId ? { ...p, status, reviewAt: status === "review" ? Date.now() : p.reviewAt } : p,
      ),
    })),
  /** Черновик → на проверку (после модерации сам уйдёт в ленту или в очередь). */
  submitForReview: (postId: string, publishNow?: boolean) =>
    businessStore.set((s) => ({
      ...s,
      scheduledPosts: s.scheduledPosts.map((p) =>
        p.id === postId
          ? { ...p, status: "review", reviewAt: Date.now(), publishNow: publishNow ?? p.publishNow }
          : p,
      ),
    })),
  /** Демо-модерация: всё, что пролежало на проверке REVIEW_MS, одобряется. Возвращает одобренные. */
  processReviews: () => {
    const now = Date.now();
    const approved: ScheduledPost[] = [];
    businessStore.set((s) => {
      let changed = false;
      const next = s.scheduledPosts.map((p) => {
        if (p.status !== "review" || now - (p.reviewAt ?? 0) < REVIEW_MS) return p;
        changed = true;
        const goLive = p.publishNow || p.dateIso <= isoDateOffset(0);
        const upd: ScheduledPost = { ...p, status: goLive ? "live" : "scheduled" };
        approved.push(upd);
        return upd;
      });
      return changed ? { ...s, scheduledPosts: next } : s;
    });
    // Новая сторис снова зажигает кружок заведения у гостей, даже если старые уже просмотрены
    const fresh = approved.filter((p) => p.kind === "story" && p.status === "live").map((p) => p.venueId);
    if (fresh.length) {
      userStore.set((s) => ({ ...s, seenStories: s.seenStories.filter((id) => !fresh.includes(id)) }));
    }
    return approved;
  },
  duplicatePost: (postId: string) => {
    const src = businessStore.get().scheduledPosts.find((p) => p.id === postId);
    if (!src) return;
    const copy: ScheduledPost = {
      ...src,
      id: `qp-${uid()}`,
      status: "draft",
      dateIso: isoDateOffset(1),
      createdAt: Date.now(),
      publishNow: false,
      reviewAt: undefined,
    };
    businessStore.set((s) => ({ ...s, scheduledPosts: [copy, ...s.scheduledPosts] }));
    return copy;
  },
  togglePostStatus: (postId: string) =>
    businessStore.set((s) => ({
      ...s,
      scheduledPosts: s.scheduledPosts.map((p) =>
        p.id === postId
          ? { ...p, status: p.status === "paused" ? "live" : p.status === "live" ? "paused" : "live" }
          : p,
      ),
    })),
  removeScheduledPost: (postId: string) =>
    businessStore.set((s) => ({
      ...s,
      scheduledPosts: s.scheduledPosts.filter((p) => p.id !== postId),
    })),
  updateVenueProfile: (venueId: string, patch: VenueProfilePatch) =>
    businessStore.set((s) => ({
      ...s,
      overrides: {
        ...s.overrides,
        [venueId]: { ...(s.overrides[venueId] ?? {}), ...patch },
      },
    })),
  resetVenueProfile: (venueId: string) =>
    businessStore.set((s) => {
      const next = { ...s.overrides };
      delete next[venueId];
      return { ...s, overrides: next };
    }),
  toggleHiddenPromo: (venueId: string, promoId: string) =>
    businessStore.set((s) => {
      const cur = s.hiddenPromoIds[venueId] ?? [];
      const next = cur.includes(promoId) ? cur.filter((x) => x !== promoId) : [...cur, promoId];
      return { ...s, hiddenPromoIds: { ...s.hiddenPromoIds, [venueId]: next } };
    }),
};

/** Возвращает заведение с применёнными правками владельца из бизнес-профиля. */
export function applyVenueOverride(venue: Venue, overrides: Record<string, VenueProfilePatch>): Venue {
  const patch = overrides[venue.id];
  if (!patch) return venue;
  const photos = patch.coverPhoto
    ? [patch.coverPhoto, ...venue.photos.filter((x) => x !== patch.coverPhoto)]
    : venue.photos;
  return {
    ...venue,
    name: patch.name?.trim() || venue.name,
    cuisine: patch.cuisine?.trim() || venue.cuisine,
    about: patch.about?.trim() || venue.about,
    why: patch.why?.trim() || venue.why,
    hours: patch.hours?.trim() || venue.hours,
    address: patch.address?.trim() || venue.address,
    photos,
  };
}

export function useVenueScheduledPosts(venueId: string) {
  const all = businessStore.use((s) => s.scheduledPosts);
  return useMemo(() => all.filter((p) => p.venueId === venueId), [all, venueId]);
}

/** Опубликованные сторис бизнеса, у которых ещё не вышло время показа. */
export function liveStories(posts: ScheduledPost[], now = Date.now()): ScheduledPost[] {
  return posts.filter((p) => {
    if (p.kind !== "story" || p.status !== "live") return false;
    const start = new Date(`${p.dateIso}T${p.startTime}:00`).getTime();
    return now < start + p.durationHours * 3600000;
  });
}
