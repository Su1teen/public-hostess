import { promoById } from "@/data/promos";
import { venueById } from "@/data/venues";
import { categories } from "@/data/meta";
import type { CategoryId, Mood, Promo } from "@/data/types";

/**
 * Рекомендательный слой Hostess (клиентская версия серверного ранжирования).
 *
 * Сигналы и их вес:
 *  — свежесть публикации (publishedAt) → экспоненциальный буст для новых акций (0–4 дня)
 *    и плавный спад (age decay + квотирование старых), чтобы новые всегда стояли выше,
 *    а старые появлялись заметно реже (не более 1 на 5 свежих в верхней ленте);
 *  — подписка на заведение             → сильный сигнал, причём свежие посты подписок на самом верху;
 *  — лайк акции (= сохранение)         → интерес к категории, чеку, «настроению» и самому месту;
 *  — анти-стена                        → не больше 1 карточки одного места в окне из 5.
 */
export type TasteProfile = {
  catWeight: Partial<Record<CategoryId, number>>;
  moodWeight: Partial<Record<Mood, number>>;
  venueLikes: Record<string, number>;
  /** Медианная цена на человека по лайкам, ₸ (null — данных пока нет) */
  priceMedian: number | null;
  likes: number;
};

const DAY_MS = 86_400_000;
/** Базовая дата свежей волны — если в пуле нет более свежих дат. */
const DEFAULT_REF_MS = Date.parse("2026-12-15T12:00:00Z");
/** Базовая дата «старой» волны для акций без явного publishedAt (14–30 дней назад). */
const LEGACY_BASE_MS = Date.parse("2026-11-28T12:00:00Z");

function idHash(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Время публикации акции в мс: новые имеют явный publishedAt, старые детерминированно разнесены по ноябрю. */
export function promoPublishedMs(p: Promo): number {
  if (p.publishedAt) {
    const parsed = Date.parse(p.publishedAt.length <= 10 ? `${p.publishedAt}T12:00:00Z` : p.publishedAt);
    if (!Number.isNaN(parsed)) return parsed;
  }
  const daysOlder = idHash(p.id) % 16; // 0..15 дней до LEGACY_BASE_MS → 17..32 дня возраста
  return LEGACY_BASE_MS - daysOlder * DAY_MS;
}

/** Возраст акции в днях относительно самой свежей волны каталога (устойчиво к системным часам). */
export function promoAgeDays(p: Promo, refMs: number = DEFAULT_REF_MS): number {
  return Math.max(0, (refMs - promoPublishedMs(p)) / DAY_MS);
}

/** Считаем акцию «свежей», если ей не больше 4 дней. */
export function isFreshPromo(p: Promo, refMs: number = DEFAULT_REF_MS): boolean {
  return promoAgeDays(p, refMs) <= 4;
}

export function buildTaste(likedPromoIds: string[], subscriptions: string[]): TasteProfile {
  const catWeight: TasteProfile["catWeight"] = {};
  const moodWeight: TasteProfile["moodWeight"] = {};
  const venueLikes: Record<string, number> = {};
  const prices: number[] = [];

  for (const id of likedPromoIds) {
    const p = promoById[id];
    const v = p && venueById[p.venueId];
    if (!p || !v) continue;
    catWeight[v.category] = (catWeight[v.category] ?? 0) + 1;
    for (const m of p.moods) moodWeight[m] = (moodWeight[m] ?? 0) + 1;
    venueLikes[v.id] = (venueLikes[v.id] ?? 0) + 1;
    prices.push(p.pricePerPerson);
  }
  // Подписки тоже говорят о вкусе (но слабее, чем прямой лайк)
  for (const id of subscriptions) {
    const v = venueById[id];
    if (v) catWeight[v.category] = (catWeight[v.category] ?? 0) + 0.5;
  }

  prices.sort((a, b) => a - b);
  const priceMedian = prices.length ? prices[Math.floor(prices.length / 2)] : null;
  return { catWeight, moodWeight, venueLikes, priceMedian, likes: prices.length };
}

/** Чем выше — тем раньше акция в «Рекомендуемых». Новые получают сильный буст, старые — плавный штраф. */
export function scorePromo(
  p: Promo,
  taste: TasteProfile,
  subSet: Set<string>,
  jitter: number,
  refMs: number = DEFAULT_REF_MS,
): number {
  const v = venueById[p.venueId];
  if (!v) return -1;

  const age = promoAgeDays(p, refMs);
  // 1. Свежесть (экспоненциальное затухание с полураспадом ~4 дня + штраф за старость > 10 дней)
  const freshBoost = 3.1 * Math.exp(-age / 5.5);
  const stalePenalty = age > 10 ? Math.min(1.65, 0.6 + (age - 10) * 0.05) : 0;

  let s = freshBoost - stalePenalty + jitter * 1.15;

  // 2. Подписки и профиль вкуса
  if (subSet.has(v.id)) s += 2.6;
  s += Math.min(1.5, (taste.venueLikes[v.id] ?? 0) * 0.75);
  const catTotal = Object.values(taste.catWeight).reduce((a, b) => a + (b ?? 0), 0) || 1;
  s += ((taste.catWeight[v.category] ?? 0) / catTotal) * 1.65;
  const moodHits = p.moods.reduce((acc, m) => acc + (taste.moodWeight[m] ?? 0), 0);
  s += Math.min(0.95, moodHits * 0.14);
  if (taste.priceMedian) {
    // близость к привычному чеку: ±50% — почти без штрафа
    const r = p.pricePerPerson / taste.priceMedian;
    s -= Math.min(0.9, Math.abs(Math.log2(Math.max(0.05, r))) * 0.4);
  }
  if (p.hot) s += 0.25;
  return s;
}

/**
 * Ранжирование ленты:
 * 1) Новые акции (≤ 4 дней) доминируют в топе и занимают ≥ 80% первых экранов;
 * 2) Старые акции подмешиваются значительно реже (не чаще 1 старой на 5 свежих и никогда в первых 4 слотах),
 *    а полностью выходят только при глубокой прокрутке;
 * 3) Анти-стена: не более 1 карточки одного заведения в окне из 5 и мягкое разнообразие категорий.
 */
export function rankPromos(pool: Promo[], likedPromoIds: string[], subscriptions: string[], seed: number): Promo[] {
  if (pool.length <= 1) return [...pool];

  const taste = buildTaste(likedPromoIds, subscriptions);
  const subSet = new Set(subscriptions);
  const refMs = Math.max(DEFAULT_REF_MS, ...pool.map(promoPublishedMs));

  let r = seed || 7;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280), r / 233280);

  const scored = pool
    .map((p) => ({
      p,
      fresh: isFreshPromo(p, refMs),
      s: scorePromo(p, taste, subSet, rnd(), refMs),
    }))
    .sort((a, b) => b.s - a.s);

  const freshQueue = scored.filter((x) => x.fresh).map((x) => x.p);
  const oldQueue = scored.filter((x) => !x.fresh).map((x) => x.p);

  const pickDiverse = (queue: Promo[], out: Promo[]): Promo => {
    const recentVenues = out.slice(-5).map((x) => x.venueId);
    const lastTwoCats = out.slice(-2).map((x) => venueById[x.venueId]?.category);
    const sameLastTwoCat = lastTwoCats.length === 2 && lastTwoCats[0] === lastTwoCats[1] ? lastTwoCats[0] : null;

    // Сначала ищем акцию другого заведения и другой категории
    let idx = queue.findIndex((p) => {
      if (recentVenues.includes(p.venueId)) return false;
      if (sameLastTwoCat && venueById[p.venueId]?.category === sameLastTwoCat) return false;
      return true;
    });
    // Фолбэк: хотя бы не повторять заведение в окне из 5
    if (idx === -1) idx = queue.findIndex((p) => !recentVenues.includes(p.venueId));
    // Фолбэк 2: не более 2 карточек одного заведения в окне из 5
    if (idx === -1) idx = queue.findIndex((p) => recentVenues.filter((id) => id === p.venueId).length < 2);
    return queue.splice(idx === -1 ? 0 : idx, 1)[0];
  };

  const out: Promo[] = [];
  let freshStreak = 0;

  while (freshQueue.length > 0 || oldQueue.length > 0) {
    if (freshQueue.length === 0) {
      out.push(pickDiverse(oldQueue, out));
      continue;
    }
    // Первые 4 слота — строго свежие; затем максимум 1 старая на 5 свежих (редкое вкрапление)
    const allowOldSlot = out.length >= 4 && freshStreak >= 5 && oldQueue.length > 0;
    if (allowOldSlot) {
      out.push(pickDiverse(oldQueue, out));
      freshStreak = 0;
    } else {
      out.push(pickDiverse(freshQueue, out));
      freshStreak += 1;
    }
  }

  return out;
}

const PRICE_BANDS: { max: number; label: string }[] = [
  { max: 4000, label: "до 4 тыс. ₸ — бюджетно" },
  { max: 9000, label: "4–9 тыс. ₸ — средний чек" },
  { max: 20000, label: "9–20 тыс. ₸ — выше среднего" },
  { max: Infinity, label: "от 20 тыс. ₸ — премиум" },
];

/** Человеческое описание профиля вкуса для экрана профиля. */
export function describeTaste(taste: TasteProfile) {
  const topCats = (Object.entries(taste.catWeight) as [CategoryId, number][])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id]) => categories.find((c) => c.id === id)?.label ?? id);
  const band = taste.priceMedian ? PRICE_BANDS.find((b) => taste.priceMedian! <= b.max)!.label : null;
  return { topCats, band };
}
