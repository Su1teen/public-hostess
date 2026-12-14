import { promoById } from "@/data/promos";
import { venueById } from "@/data/venues";
import { categories } from "@/data/meta";
import type { CategoryId, Mood, Promo } from "@/data/types";

/**
 * Рекомендательный слой Hostess (клиентская версия того, что в проде считает сервер).
 *
 * Сигналы и их вес:
 *  — подписка на заведение       → самый сильный сигнал: его акции выше и чаще;
 *  — лайк акции (= сохранение)    → интерес к категории, ценовому сегменту, «настроению» и самому месту;
 *  — заведения, которые лайкаешь, но не подписан, → мягкий буст.
 *
 * Из лайков же строится «профиль вкуса»: в какой ценовой категории живёт пользователь,
 * какие разделы и форматы ему интересны. Его видно в профиле.
 */
export type TasteProfile = {
  catWeight: Partial<Record<CategoryId, number>>;
  moodWeight: Partial<Record<Mood, number>>;
  venueLikes: Record<string, number>;
  /** Медианная цена на человека по лайкам, ₸ (null — данных пока нет) */
  priceMedian: number | null;
  likes: number;
};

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

/** Чем выше — тем раньше акция в «Рекомендуемых». */
export function scorePromo(p: Promo, taste: TasteProfile, subSet: Set<string>, jitter: number): number {
  const v = venueById[p.venueId];
  if (!v) return -1;
  let s = jitter * 1.4; // разнообразие, чтобы лента не была «одним и тем же»
  if (subSet.has(v.id)) s += 3.2;
  s += Math.min(1.6, (taste.venueLikes[v.id] ?? 0) * 0.8);
  const catTotal = Object.values(taste.catWeight).reduce((a, b) => a + (b ?? 0), 0) || 1;
  s += ((taste.catWeight[v.category] ?? 0) / catTotal) * 1.8;
  const moodHits = p.moods.reduce((acc, m) => acc + (taste.moodWeight[m] ?? 0), 0);
  s += Math.min(1, moodHits * 0.15);
  if (taste.priceMedian) {
    // близость к привычному чеку: ±50% — почти без штрафа
    const r = p.pricePerPerson / taste.priceMedian;
    s -= Math.min(1, Math.abs(Math.log2(Math.max(0.05, r))) * 0.45);
  }
  if (p.hot) s += 0.25;
  return s;
}

/** Ранжирование с защитой от «стены одного заведения»: не больше 2 карточек места подряд в окне из 5. */
export function rankPromos(pool: Promo[], likedPromoIds: string[], subscriptions: string[], seed: number): Promo[] {
  const taste = buildTaste(likedPromoIds, subscriptions);
  const subSet = new Set(subscriptions);
  let r = seed || 7;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280), r / 233280);
  const scored = pool
    .map((p) => ({ p, s: scorePromo(p, taste, subSet, rnd()) }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.p);

  const out: Promo[] = [];
  const rest = [...scored];
  while (rest.length) {
    const window = out.slice(-5).map((x) => x.venueId);
    const idx = rest.findIndex((p) => window.filter((id) => id === p.venueId).length < 2);
    out.push(...rest.splice(idx === -1 ? 0 : idx, 1));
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
