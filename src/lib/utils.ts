import type { LngLat, Promo, Venue } from "@/data/types";
import { USER_LOCATION } from "@/data/meta";

export { clsx as cx } from "clsx";

export const tenge = (n: number) =>
  `${Math.round(n).toLocaleString("ru-RU").replace(/[\s,]+/g, "\u00A0")}\u00A0₸`;

/** Неразрывные пробелы перед ₸, % и после коротких предлогов, чтобы строки не рвались уродливо. */
export const typograph = (s: string) =>
  s
    .replace(/(\d)\s+(\d{3})\b/g, "$1\u00A0$2")
    .replace(/\s+₸/g, "\u00A0₸")
    .replace(/\s+–\s+/g, "–")
    .replace(/Kaspi\s+0-0-(\d+)/g, "Kaspi\u00A00·0·$1");

/** Убирает точку внутри русских кавычек-ёлочек («…до 12:00» вместо «…до 12:00.»). */
export const quoteText = (s: string) => `«${typograph(s.trim().replace(/\.+$/, ""))}»`;

export const compact = (n: number) =>
  n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(".", ",")} тыс.` : String(n);

/** Правильное русское склонение: plural(4, ["место", "места", "мест"]) → "4 места" */
export function plural(n: number, forms: [string, string, string]) {
  const abs = Math.abs(Math.round(n));
  const mod10 = abs % 10;
  const mod100 = abs % 100;
  const word =
    mod10 === 1 && mod100 !== 11
      ? forms[0]
      : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)
        ? forms[1]
        : forms[2];
  return `${abs.toLocaleString("ru-RU")} ${word}`;
}

export function savedVerb(gender: "m" | "f", count = 1) {
  if (count > 1) return "сохранили";
  return gender === "f" ? "сохранила" : "сохранил";
}

export function distanceKm(c: LngLat, from: LngLat = USER_LOCATION) {
  const rad = Math.PI / 180;
  const dLat = (c.lat - from.lat) * rad;
  const dLng = (c.lng - from.lng) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(from.lat * rad) * Math.cos(c.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

export const kmLabel = (km: number) => (km < 1 ? `${Math.round(km * 1000)} м` : `${km.toFixed(1).replace(".", ",")} км`);

/** Статус акции «сейчас»: действует / начнётся / закончилась сегодня. */
export function promoNow(p: Promo, now = new Date()) {
  if (!p.hours) return { live: true, label: "Весь день", endsInMin: undefined as number | undefined };
  const [from, to] = p.hours;
  const h = now.getHours() + now.getMinutes() / 60;
  const hh = h < 6 && to > 24 ? h + 24 : h;
  if (hh >= from && hh < to) {
    const endsInMin = Math.round((to - hh) * 60);
    return { live: true, label: `Ещё ${fmtMin(endsInMin)}`, endsInMin };
  }
  if (hh < from) return { live: false, label: `С ${pad(from)}:00`, endsInMin: undefined };
  return { live: false, label: `Завтра с ${pad(from % 24)}:00`, endsInMin: undefined };
}

const pad = (n: number) => String(n % 24).padStart(2, "0");

export function fmtMin(m: number) {
  if (m < 60) return `${m} мин`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} ч ${r} мин` : `${h} ч`;
}

export function daysLeft(iso: string, now = new Date()) {
  const d = Math.ceil((new Date(iso + "T23:59:59").getTime() - now.getTime()) / 86400000);
  if (d <= 0) return "последний день";
  if (d === 1) return "остался 1 день";
  return `ещё ${plural(d, ["день", "дня", "дней"])}`;
}

export function timeAgo(t: number) {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return "только что";
  if (m < 60) return `${m} мин назад`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} ч назад`;
  return `${Math.round(h / 24)} дн назад`;
}

/** Тактильный отклик: Android — vibrate, iOS 18+ — переключатель <input switch>. */
let hapticEl: HTMLLabelElement | null = null;
export function haptic(ms = 10) {
  try {
    if ("vibrate" in navigator && navigator.vibrate(ms)) return;
  } catch {
    /* noop */
  }
  try {
    if (!hapticEl) {
      hapticEl = document.createElement("label");
      hapticEl.style.cssText = "position:fixed;left:-9999px;opacity:0;pointer-events:none";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.setAttribute("switch", "");
      hapticEl.appendChild(input);
      document.body.appendChild(hapticEl);
    }
    hapticEl.click();
  } catch {
    /* noop */
  }
}

/** Детерминированное перемешивание (для бесконечных лент). */
export function seededShuffle<T>(arr: T[], seed: number) {
  const a = [...arr];
  let s = seed || 1;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export async function shareLink(title: string, text: string, url: string) {
  try {
    if (navigator.share) {
      await navigator.share({ title, text, url });
      return "shared" as const;
    }
  } catch {
    return "cancelled" as const;
  }
  try {
    await navigator.clipboard.writeText(url);
    return "copied" as const;
  } catch {
    return "failed" as const;
  }
}

/** Бронь столика через WhatsApp доступна ресторанам, барам и кофейням с залом. */
export const canBook = (v: Pick<Venue, "category">) => v.category === "food" || v.category === "bar" || v.category === "coffee";
