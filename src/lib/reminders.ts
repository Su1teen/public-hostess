import { useEffect } from "react";
import { promoById } from "@/data/promos";
import { venueById } from "@/data/venues";
import type { Promo } from "@/data/types";
import { actions, userStore } from "./store";

/** Сколько полных дней до конца акции (0 — последний день). */
export function daysToEnd(iso: string, now = new Date()) {
  return Math.max(0, Math.ceil((new Date(iso + "T23:59:59").getTime() - now.getTime()) / 86400000) - 1);
}

/** Окно напоминания: за 3 дня до окончания акции. */
export const REMIND_WITHIN_DAYS = 3;

function reminderText(p: Promo) {
  const v = venueById[p.venueId];
  const d = daysToEnd(p.validUntil);
  const when = d === 0 ? "сегодня последний день" : d === 1 ? "остался 1 день" : `осталось ${d} дня`;
  return {
    title: `Лайкнутая акция заканчивается — ${when}`,
    body: `«${p.title}» в ${v?.name ?? "заведении"}. Успейте забронировать или показать купон.`,
  };
}

async function systemPush(title: string, body: string, url: string) {
  try {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) await reg.showNotification(`Hostess · ${title}`, { body, icon: "/icon.svg", data: { url } });
    else new Notification(`Hostess · ${title}`, { body, icon: "/icon.svg" });
  } catch {
    /* noop */
  }
}

/** Одно напоминание: в ленту уведомлений + системный пуш (если разрешён). */
export function remindAboutPromo(p: Promo) {
  const { title, body } = reminderText(p);
  actions.pushNotification({ title, body, venueId: p.venueId, promoId: p.id });
  actions.markReminded([p.id]);
  void systemPush(title, body, `/promo/${p.id}`);
}

/**
 * При старте приложения проходит по лайкнутым акциям и напоминает о тех,
 * что заканчиваются в ближайшие 3 дня (каждую — один раз).
 */
export function useLikeReminders(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const t = setTimeout(() => {
      const s = userStore.get();
      const due = s.savedPromos
        .map((id) => promoById[id])
        .filter((p): p is Promo => Boolean(p) && !s.remindedPromos.includes(p.id))
        .filter((p) => daysToEnd(p.validUntil) <= REMIND_WITHIN_DAYS)
        .slice(0, 3);
      due.forEach(remindAboutPromo);
    }, 2500);
    return () => clearTimeout(t);
  }, [enabled]);
}
