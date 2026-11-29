import { useEffect } from "react";
import { createStore } from "./store";

/**
 * Аналитика по заведениям. В демо события пишутся в localStorage этого устройства.
 * В проде тот же интерфейс `track()` отправляет события на сервер (батчем, sendBeacon).
 */
export type EventName =
  | "impression" // карточка акции была на экране ≥ 1 с
  | "venue_view" // открыли страницу заведения
  | "promo_view" // открыли страницу акции
  | "details_click" // нажали «Подробнее»
  | "outbound_click" // перешли по акции (Instagram, сайт…)
  | "save" // сохранили акцию
  | "favorite" // добавили заведение в избранное
  | "subscribe" // подписались на заведение
  | "share" // поделились
  | "map_pin_click" // нажали метку на карте
  | "ai_suggested" // ИИ предложил место
  | "dwell"; // время на странице, value = мс

export type TrackedEvent = { e: EventName; v: string; p?: string; t: number; value?: number };

const store = createStore<{ events: TrackedEvent[] }>("ph.analytics.v1", { events: [] });

export function track(e: EventName, venueId: string, extra: { promoId?: string; value?: number } = {}) {
  store.set((s) => ({
    events: [...s.events, { e, v: venueId, p: extra.promoId, value: extra.value, t: Date.now() }].slice(-5000),
  }));
}

export const useEvents = () => store.use((s) => s.events);

/** Считает время на странице (только пока вкладка видима) и пишет «dwell». */
export function useDwell(venueId: string | undefined, promoId?: string) {
  useEffect(() => {
    if (!venueId) return;
    let acc = 0;
    let since = document.visibilityState === "visible" ? performance.now() : 0;
    const onVis = () => {
      if (document.visibilityState === "visible") since = performance.now();
      else if (since) {
        acc += performance.now() - since;
        since = 0;
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      if (since) acc += performance.now() - since;
      if (acc > 800) track("dwell", venueId, { promoId, value: Math.round(acc) });
    };
  }, [venueId, promoId]);
}

/** Детерминированный псевдослучайный генератор для демо-истории. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

export type DailyStat = { date: Date; views: number; details: number; outbound: number; saves: number; dwellSec: number };

/**
 * 30 дней демо-истории + реальные события этого устройства поверх.
 * История помечена в интерфейсе как демонстрационная.
 */
export function venueStats(venueId: string, events: TrackedEvent[], followersBase: number) {
  const seed = [...venueId].reduce((a, c) => a + c.charCodeAt(0), 0);
  const r = rng(seed);
  const scale = 0.6 + (followersBase / 24000) * 0.9;
  const days: DailyStat[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 29; i >= 0; i--) {
    const date = new Date(today.getTime() - i * 86400000);
    const weekend = date.getDay() === 5 || date.getDay() === 6 ? 1.35 : 1;
    const trend = 0.75 + (29 - i) * 0.012;
    const views = Math.round((140 + r() * 90) * scale * weekend * trend);
    const details = Math.round(views * (0.34 + r() * 0.08));
    const outbound = Math.round(details * (0.27 + r() * 0.08));
    const saves = Math.round(views * (0.06 + r() * 0.03));
    days.push({ date, views, details, outbound, saves, dwellSec: Math.round(38 + r() * 26) });
  }
  const mine = events.filter((x) => x.v === venueId);
  const todayStart = today.getTime();
  const last = days[days.length - 1];
  for (const ev of mine) {
    if (ev.t < todayStart) continue;
    if (ev.e === "venue_view" || ev.e === "promo_view") last.views += 1;
    if (ev.e === "details_click") last.details += 1;
    if (ev.e === "outbound_click") last.outbound += 1;
    if (ev.e === "save") last.saves += 1;
  }
  const impressions = days.reduce((a, d) => a + Math.round(d.views * 3.4), 0) + mine.filter((x) => x.e === "impression").length;
  const sum = (k: keyof Omit<DailyStat, "date">) => days.reduce((a, d) => a + d[k], 0);
  const dwellMine = mine.filter((x) => x.e === "dwell");
  const avgDwell =
    Math.round(
      (days.reduce((a, d) => a + d.dwellSec, 0) / days.length) * 0.9 +
        (dwellMine.length ? dwellMine.reduce((a, x) => a + (x.value ?? 0), 0) / dwellMine.length / 1000 : 0) * 0.1,
    );
  return {
    days,
    impressions,
    views: sum("views"),
    details: sum("details"),
    outbound: sum("outbound"),
    saves: sum("saves"),
    avgDwell,
    subscribersGained: Math.round(sum("saves") * 0.4) + mine.filter((x) => x.e === "subscribe").length,
    mine,
  };
}
