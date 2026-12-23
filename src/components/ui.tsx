import { createPortal } from "react-dom";
import { AnimatePresence, motion, useSpring, useTransform } from "motion/react";
import {
  BellOff,
  BellRing,
  Car,
  Check,
  Coffee,
  Copy,
  Film,
  Gamepad2,
  Heart,
  Laptop,
  Plus,
  Send,
  ShoppingBag,
  Sparkles,
  UserCheck,
  UserPlus,
  Utensils,
  Wine,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { useNavigate } from "react-router";
import type { CategoryId, Promo, Venue } from "@/data/types";
import { sized } from "@/data/images";
import { friends } from "@/data/meta";
import { actions, userStore } from "@/lib/store";
import { track } from "@/lib/analytics";
import { REMIND_WITHIN_DAYS, daysToEnd, remindAboutPromo } from "@/lib/reminders";
import { cx, daysLeft, haptic, promoNow, shareLink } from "@/lib/utils";
import { venueById } from "@/data/venues";

/* ─── Выверенные пружины (Family / iOS feel) ───────────── */
export const spring = {
  snappy: { type: "spring", stiffness: 540, damping: 38, mass: 0.85 } as const,
  base: { type: "spring", stiffness: 380, damping: 36, mass: 0.9 } as const,
  sheet: { type: "spring", stiffness: 340, damping: 35, mass: 0.95 } as const,
  gentle: { type: "spring", stiffness: 240, damping: 30, mass: 1 } as const,
};

export const ICON_STROKE = 1.75;

/* ─── Иконки категорий (чистый вектор вместо 3D эмодзи) ── */
const CAT_ICONS: Record<CategoryId, ComponentType<{ className?: string; strokeWidth?: number }>> = {
  food: Utensils,
  bar: Wine,
  coffee: Coffee,
  clothes: ShoppingBag,
  tech: Laptop,
  auto: Car,
  gaming: Gamepad2,
  spa: Sparkles,
  fun: Film,
};

export function CategoryIcon({ id, className = "size-4" }: { id: CategoryId; className?: string }) {
  const Icon = CAT_ICONS[id];
  return <Icon className={className} strokeWidth={ICON_STROKE} />;
}

/* ─── Фирменный логотип Hostess. с бордовой точкой (#800020) ── */
export function HostessWordmark({ className }: { className?: string }) {
  return (
    <span className={cx("inline-flex items-baseline font-semibold leading-none tracking-[-0.038em] text-ink", className)}>
      Hostess<span className="text-[#800020]">.</span>
    </span>
  );
}

/* ─── Фирменная иконка токена Hostess Studio (монета с H в #800020) ── */
export function TokenCoin({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      className={cx("shrink-0", className)}
      aria-hidden
    >
      <circle cx="12" cy="12" r="10.25" fill="#800020" />
      <circle cx="12" cy="12" r="8.2" stroke="#FAF9F6" strokeOpacity="0.34" strokeWidth="1" />
      <path
        d="M8.6 7.8v8.4M15.4 7.8v8.4M8.6 12h6.8"
        stroke="#FAF9F6"
        strokeWidth="2.05"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ─── Живой знак ИИ-консьержа (точка в фирменном #800020) ────── */
export function AiMark({
  size = 20,
  thinking = false,
  tone = "light",
  className,
}: {
  size?: number;
  thinking?: boolean;
  tone?: "light" | "dark" | "accent";
  className?: string;
}) {
  const color = tone === "dark" ? "#FFFFFF" : tone === "accent" ? "#2754D4" : "#121316";
  return (
    <span
      className={cx("relative inline-grid shrink-0 place-items-center", className)}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        style={{
          animation: thinking
            ? "ai-spin 1.8s cubic-bezier(0.4, 0, 0.2, 1) infinite"
            : "ai-breathe 4.4s ease-in-out infinite",
        }}
      >
        <path
          d="M12 2.5C12.55 7.45 16.55 11.45 21.5 12C16.55 12.55 12.55 16.55 12 21.5C11.45 16.55 7.45 12.55 2.5 12C7.45 11.45 11.45 7.45 12 2.5Z"
          fill={color}
        />
        <circle
          cx="18.8"
          cy="5.2"
          r="2.1"
          fill="#800020"
          stroke={tone === "dark" ? "#FAF9F6" : "none"}
          strokeWidth={tone === "dark" ? "0.65" : "0"}
          strokeOpacity={tone === "dark" ? "0.55" : "0"}
        />
      </svg>
    </span>
  );
}

/* ─── Многослойный Progressive Blur ────────────────────── */
export function ProgressiveBlur({
  edge = "top",
  height = 88,
  tint = "var(--color-canvas)",
  className,
}: {
  edge?: "top" | "bottom";
  height?: number;
  tint?: string;
  className?: string;
}) {
  const to = edge === "top" ? "to bottom" : "to top";
  const layers = [
    { blur: 1, stop: 100 },
    { blur: 4, stop: 75 },
    { blur: 10, stop: 50 },
    { blur: 18, stop: 28 },
  ];
  return (
    <div
      aria-hidden
      className={cx("pointer-events-none absolute inset-x-0", edge === "top" ? "top-0" : "bottom-0", className)}
      style={{ height }}
    >
      {layers.map((l, i) => (
        <div
          key={i}
          className="absolute inset-0"
          style={{
            WebkitBackdropFilter: `blur(${l.blur}px)`,
            backdropFilter: `blur(${l.blur}px)`,
            WebkitMaskImage: `linear-gradient(${to}, #000 0%, #000 ${Math.max(0, l.stop - 25)}%, transparent ${l.stop}%)`,
            maskImage: `linear-gradient(${to}, #000 0%, #000 ${Math.max(0, l.stop - 25)}%, transparent ${l.stop}%)`,
          }}
        />
      ))}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(${to}, color-mix(in oklab, ${tint} 92%, transparent) 0%, color-mix(in oklab, ${tint} 56%, transparent) 48%, transparent 100%)`,
        }}
      />
    </div>
  );
}

/* ─── Навигация на экран акции / заведения ─────────────── */
export function useOpen() {
  const navigate = useNavigate();
  return {
    promo: (p: Promo) => {
      haptic(6);
      track("details_click", p.venueId, { promoId: p.id });
      navigate(`/promo/${p.id}`);
    },
    venue: (v: Venue) => {
      haptic(6);
      navigate(`/venue/${v.id}`);
    },
  };
}

/* ─── Тосты / верхний компактный остров ────────────────── */
type Toast = { id: number; title: string; body?: string; image?: string; to?: string };
let pushToastImpl: (t: Omit<Toast, "id">) => void = () => {};
export const toast = (t: Omit<Toast, "id">) => pushToastImpl(t);

export function ToastHost() {
  const [items, setItems] = useState<Toast[]>([]);
  const navigate = useNavigate();
  useEffect(() => {
    pushToastImpl = (t) => {
      const id = Date.now() + Math.random();
      setItems((s) => [...s.slice(-1), { ...t, id }]);
      setTimeout(() => setItems((s) => s.filter((x) => x.id !== id)), t.body ? 3800 : 2200);
    };
  }, []);
  const top = items[items.length - 1];
  return (
    <div className="pointer-events-none absolute inset-x-0 z-[200] flex justify-center px-4" style={{ top: "calc(var(--sat) + 10px)" }}>
      <AnimatePresence>
        {top && (
          <motion.button
            key={top.id}
            layout
            initial={{ y: -32, scale: 0.9, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: -24, scale: 0.92, opacity: 0 }}
            transition={spring.base}
            onClick={() => {
              if (top.to) navigate(top.to);
              setItems([]);
            }}
            className="pointer-events-auto flex max-w-[360px] items-center gap-3 rounded-[22px] bg-ink px-3.5 py-2.5 text-left text-white shadow-[0_18px_40px_-14px_rgb(18_19_22/0.55)]"
          >
            {top.image ? (
              <img src={sized(top.image, 96, 96)} className="size-9 shrink-0 rounded-[11px] object-cover" alt="" />
            ) : (
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/12">
                <AiMark size={16} tone="dark" />
              </span>
            )}
            <span className="min-w-0 pr-1">
              <span className="block truncate text-[13.5px] font-semibold tracking-[-0.01em]">{top.title}</span>
              {top.body && <span className="line-clamp-2 block text-[12px] text-white/68">{top.body}</span>}
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

/** 1–2 буквы бренда для монограммы (Qazaq Republic → QR, Zara → Z). */
function monogram(name: string) {
  const words = name.replace(/\(.*?\)|[«»"'&+]/g, " ").split(/\s+/).filter(Boolean);
  if (words.length >= 2 && words[1].length > 1) return (words[0][0] + words[1][0]).toUpperCase();
  return (words[0]?.slice(0, 2) ?? "·").replace(/^(.)(.)$/, (_, a, b) => a.toUpperCase() + b.toLowerCase());
}

/* ─── Аватар / реальный логотип заведения ──────────────── */
export function VenueAvatar({ venue, size = 36, ring = false }: { venue: Venue; size?: number; ring?: boolean }) {
  const [logoFailed, setLogoFailed] = useState(false);
  const useLogo = Boolean(venue.logoDomain) && !logoFailed;

  return (
    <span
      className={cx(
        "relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full",
        useLogo ? "bg-white" : "bg-stone",
      )}
      style={{
        width: size,
        height: size,
        padding: useLogo ? Math.max(3, Math.round(size * 0.14)) : ring ? 1.5 : 0,
        boxShadow: ring || useLogo ? "0 0 0 1px rgb(18 19 22 / 0.12)" : undefined,
      }}
    >
      {useLogo ? (
        <img
          src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(venue.logoDomain!)}&sz=128`}
          alt={venue.name}
          onError={() => setLogoFailed(true)}
          // Сервис отдаёт 16×16 «глобус» или мыльную иконку, если у сайта нет нормального логотипа — тогда монограмма
          onLoad={(e) => e.currentTarget.naturalWidth < 32 && setLogoFailed(true)}
          className="size-full rounded-full object-contain"
        />
      ) : venue.logoDomain ? (
        <span
          aria-label={venue.name}
          className="grid size-full place-items-center rounded-full font-semibold leading-none tracking-[-0.03em] text-white"
          style={{ background: venue.accent || "#121316", fontSize: Math.max(9, Math.round(size * 0.38)) }}
        >
          {monogram(venue.name)}
        </span>
      ) : (
        <img
          src={sized(venue.photos[0], size * 2, size * 2)}
          alt=""
          className="size-full rounded-full object-cover"
        />
      )}
    </span>
  );
}

/* ─── «Действует сейчас» ───────────────────────────────── */
export function LiveChip({ promo, dark = false }: { promo: Promo; dark?: boolean }) {
  const [, force] = useState(0);
  useEffect(() => {
    const t = setInterval(() => force((x) => x + 1), 30000);
    return () => clearInterval(t);
  }, []);
  const st = promoNow(promo);
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium tracking-[-0.005em] t-num",
        dark ? "frost-dark text-white" : st.live ? "bg-live-soft text-live" : "bg-stone text-ink-2",
      )}
    >
      <span className="relative inline-flex size-1.5">
        {st.live && (
          <span
            className="absolute inset-0 rounded-full bg-current"
            style={{ animation: "live-dot 2s var(--ease-out-quint) infinite" }}
          />
        )}
        <span className={cx("relative size-1.5 rounded-full", st.live ? (dark ? "bg-[#4ade80]" : "bg-live") : "bg-ink-3")} />
      </span>
      {st.label}
    </span>
  );
}

/* ─── Посимвольный одометр с мягкой оптической маской ──── */
function Digit({ d }: { d: number }) {
  const s = useSpring(d, { stiffness: 260, damping: 28 });
  useEffect(() => s.set(d), [d, s]);
  const y = useTransform(s, (v) => `${-v * 10}%`);
  return (
    <span
      className="relative inline-block h-[1em] overflow-hidden align-baseline leading-none"
      style={{
        width: "0.58em",
        maskImage: "linear-gradient(to bottom, transparent 0%, #000 8%, #000 92%, transparent 100%)",
        WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, #000 8%, #000 92%, transparent 100%)",
      }}
    >
      <motion.span className="absolute inset-x-0 top-0 flex flex-col items-center text-center" style={{ y }}>
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className="h-[1em] leading-none">
            {i}
          </span>
        ))}
      </motion.span>
    </span>
  );
}
export function RollNumber({ value, suffix, className }: { value: number; suffix?: string; className?: string }) {
  const str = Math.round(value).toLocaleString("ru-RU").replace(/[\s,]+/g, "\u00A0");
  return (
    <span className={cx("inline-flex items-baseline whitespace-nowrap leading-none t-num", className)} aria-label={`${str}${suffix ?? ""}`}>
      {[...str].map((ch, i) =>
        /\d/.test(ch) ? (
          <Digit key={str.length - i} d={+ch} />
        ) : (
          <span key={`s${i}`} className="inline-block leading-none">
            {ch === " " || ch === "\u00A0" ? "\u2009" : ch}
          </span>
        ),
      )}
      {suffix && <span className="leading-none">{suffix.replace(/ /g, "\u00A0")}</span>}
    </span>
  );
}

/* ─── Лайк акции = сохранение (сердце, как в Instagram) ── */
export function SaveButton({
  promo,
  variant = "icon",
}: {
  promo: Promo;
  variant?: "icon" | "pill" | "glass";
}) {
  const saved = userStore.use((s) => s.savedPromos.includes(promo.id));
  const onClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    likePromo(promo, !saved);
  };
  const icon = <LikeHeart on={saved} />;
  if (variant === "pill")
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={saved}
        className={cx(
          "press flex h-[50px] flex-1 items-center justify-center gap-2 rounded-[16px] text-[14.5px] font-semibold transition-colors duration-200",
          saved ? "bg-[#f9ebef] text-[#800020]" : "bg-stone text-ink",
        )}
      >
        {icon}
        <span>{saved ? "Нравится" : "Лайк"}</span>
      </button>
    );
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={saved ? "Убрать лайк" : "Нравится"}
      className={cx(
        "press grid size-10 place-items-center rounded-full transition-colors",
        variant === "glass" ? "frost text-ink" : "text-ink hover:bg-stone/70",
      )}
    >
      {icon}
    </button>
  );
}

/** Сердце с «пружинным» морфом и коротким всплеском при лайке. */
export function LikeHeart({ on, size = 19 }: { on: boolean; size?: number }) {
  return (
    <span className="relative grid place-items-center">
      <motion.span
        key={String(on)}
        initial={{ scale: on ? 0.55 : 0.85 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 620, damping: 14 }}
        className="grid place-items-center"
      >
        <Heart
          style={{ width: size, height: size }}
          className={cx(on && "fill-[#c81d4e] text-[#c81d4e]")}
          strokeWidth={ICON_STROKE}
        />
      </motion.span>
      <AnimatePresence>
        {on && (
          <motion.span
            key="burst"
            aria-hidden
            initial={{ scale: 0.4, opacity: 0.55 }}
            animate={{ scale: 1.9, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#c81d4e]"
          />
        )}
      </AnimatePresence>
    </span>
  );
}

/** Единая точка лайка: стор + аналитика + понятный тост с напоминанием о сроке. */
export function likePromo(promo: Promo, like: boolean) {
  haptic(like ? 12 : 6);
  const already = userStore.get().savedPromos.includes(promo.id);
  if (like === already) return;
  actions.toggleSave(promo.id);
  if (like) {
    track("save", promo.venueId, { promoId: promo.id });
    toast({
      title: "Нравится · сохранено в Кошелёк",
      body: `Напомним до конца акции (${daysLeft(promo.validUntil)})`,
      image: promo.photo,
    });
    // Акция скоро закончится — показываем, как будет выглядеть напоминание (демо: через 8 с)
    if (daysToEnd(promo.validUntil) <= REMIND_WITHIN_DAYS) {
      setTimeout(() => {
        const st = userStore.get();
        if (!st.savedPromos.includes(promo.id) || st.remindedPromos.includes(promo.id)) return;
        remindAboutPromo(promo);
        toast({ title: "Напоминание о лайке", body: promo.title, image: promo.photo, to: `/promo/${promo.id}` });
      }, 8000);
    }
  }
}

/* ─── Подписка на заведение (TikTok / Instagram-паттерн) ─ */
export function followVenue(venue: Venue, follow: boolean) {
  const on = userStore.get().subscriptions.includes(venue.id);
  if (on === follow) return;
  haptic(follow ? 14 : 8);
  actions.toggleSub(venue.id);
  if (follow) {
    track("subscribe", venue.id);
    toast({
      title: `Вы подписаны на ${venue.name}`,
      body: "Его акции будут выше и чаще в ленте, а о новых — пришлём пуш",
      image: venue.photos[0],
    });
    void askNotificationPermission().then(() => scheduleDemoPush(venue.id));
  } else {
    toast({ title: `Вы отписались от ${venue.name}` });
  }
}

/**
 * Кнопка подписки в трёх формах:
 *  — "full": большая кнопка «Подписаться» / «Вы подписаны ✓» (страница заведения);
 *  — "compact": пилюля «Подписаться» / «Подписки ✓» (списки);
 *  — "dot": круглый «+» / «✓» как в TikTok — поверх аватара или рядом с названием.
 */
export function SubscribeButton({
  venue,
  compact = false,
  variant,
  tone = "light",
}: {
  venue: Venue;
  compact?: boolean;
  variant?: "full" | "compact" | "dot";
  tone?: "light" | "dark";
}) {
  const on = userStore.use((s) => s.subscriptions.includes(venue.id));
  const kind = variant ?? (compact ? "compact" : "full");
  const onClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    followVenue(venue, !on);
  };

  if (kind === "dot")
    return (
      <motion.button
        type="button"
        onClick={onClick}
        aria-pressed={on}
        aria-label={on ? `Вы подписаны на ${venue.name}` : `Подписаться на ${venue.name}`}
        whileTap={{ scale: 0.82 }}
        className={cx(
          "relative grid size-[20px] shrink-0 place-items-center rounded-full ring-[1.5px] transition-colors duration-200",
          on
            ? tone === "dark"
              ? "bg-white text-[#800020] ring-white/60"
              : "bg-surface text-[#800020] ring-line"
            : "bg-[#c81d4e] text-white ring-white",
        )}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={String(on)}
            initial={{ rotate: on ? -90 : 90, scale: 0.4, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ scale: 0.4, opacity: 0 }}
            transition={spring.snappy}
            className="grid place-items-center"
          >
            {on ? <Check className="size-3" strokeWidth={3} /> : <Plus className="size-3" strokeWidth={3} />}
          </motion.span>
        </AnimatePresence>
      </motion.button>
    );

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={cx(
        "press relative flex shrink-0 items-center justify-center gap-1.5 font-semibold transition-colors duration-200",
        kind === "compact"
          ? cx("h-8 rounded-full text-[12.5px]", on ? "w-10" : "px-3.5")
          : "h-[50px] flex-1 rounded-[16px] text-[14.5px]",
        on
          ? tone === "dark"
            ? "bg-white/18 text-white backdrop-blur-md"
            : "bg-stone text-ink"
          : "bg-[#800020] text-white shadow-[0_10px_22px_-12px_rgb(128_0_32/0.7)]",
      )}
    >
      <motion.span
        key={String(on)}
        initial={{ scale: 0.6, rotate: on ? -40 : 0 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={spring.snappy}
        className="grid place-items-center"
      >
        {on ? (
          <UserCheck className={kind === "compact" ? "size-3.5" : "size-4"} strokeWidth={2.2} />
        ) : (
          <UserPlus className={kind === "compact" ? "size-3.5" : "size-4"} strokeWidth={2.2} />
        )}
      </motion.span>
      {kind === "compact" && on ? (
        <span className="sr-only">Вы подписаны</span>
      ) : (
        <span>{on ? "Вы подписаны" : "Подписаться"}</span>
      )}
    </button>
  );
}

/** Колокольчик уведомлений для подписки (вкл/выкл пуши, подписка остаётся). */
export function FollowBell({ venue, className }: { venue: Venue; className?: string }) {
  const muted = userStore.use((s) => s.mutedVenues.includes(venue.id));
  return (
    <button
      type="button"
      aria-label={muted ? "Включить уведомления" : "Отключить уведомления"}
      onClick={async (e) => {
        e.stopPropagation();
        haptic(8);
        actions.toggleMute(venue.id);
        if (muted) {
          toast({ title: "Уведомления включены", body: `Сообщим о новых акциях ${venue.name}` });
          await askNotificationPermission();
        } else toast({ title: "Уведомления отключены", body: "Подписка осталась — акции всё так же выше в ленте" });
      }}
      className={cx(
        "press grid shrink-0 place-items-center transition-colors",
        muted ? "bg-surface text-ink-3 shadow-[var(--shadow-hairline)]" : "bg-[#f9ebef] text-[#800020]",
        className ?? "size-[50px] rounded-[16px]",
      )}
    >
      {muted ? <BellOff className="size-[18px]" strokeWidth={ICON_STROKE} /> : <BellRing className="size-[18px]" strokeWidth={ICON_STROKE} />}
    </button>
  );
}

/* ─── Уведомления (системные + в приложении) ───────────── */
export async function askNotificationPermission() {
  try {
    if (!("Notification" in window)) return "unsupported";
    if (Notification.permission === "default") return await Notification.requestPermission();
    return Notification.permission;
  } catch {
    return "unsupported";
  }
}

export function scheduleDemoPush(venueId: string) {
  setTimeout(async () => {
    const v = venueById[venueId];
    const st = userStore.get();
    if (!v || !st.subscriptions.includes(venueId) || st.mutedVenues.includes(venueId)) return;
    const body =
      v.category === "clothes"
        ? "Новая акция: −20% на новую коллекцию до конца недели"
        : v.category === "tech"
          ? "Новая акция: скидки и Kaspi 0·0·12 на хиты техники"
          : v.category === "food" || v.category === "bar" || v.category === "coffee"
            ? "Новая акция: −20% на всё меню до конца недели"
            : "Новая акция: −20% на все услуги до конца недели";
    actions.pushNotification({ title: v.name, body, venueId });
    toast({ title: v.name, body, image: v.photos[0], to: `/venue/${v.id}` });
    haptic(16);
    try {
      if ("Notification" in window && Notification.permission === "granted") {
        const reg = await navigator.serviceWorker?.getRegistration();
        if (reg) await reg.showNotification(`Hostess · ${v.name}`, { body, icon: "/icon.svg", data: { url: `/venue/${v.id}` } });
        else new Notification(`Hostess · ${v.name}`, { body, icon: "/icon.svg" });
      }
    } catch {
      /* noop */
    }
  }, 6000);
}

/* ─── Показ карточки на экране ≥ 1 с → impression ──────── */
export function useImpression(ref: React.RefObject<Element | null>, venueId: string, promoId?: string) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let done = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (done) return;
        if (entry.isIntersecting) timer = setTimeout(() => ((done = true), track("impression", venueId, { promoId })), 1000);
        else clearTimeout(timer);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(timer);
    };
  }, [ref, venueId, promoId]);
}

/* ─── Чип ленты с круглым живым мини-фото ──────────────── */
export function PhotoChip({
  active,
  photo,
  label,
  onClick,
}: {
  active?: boolean;
  photo?: string;
  label: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        "press flex h-10 shrink-0 snap-start items-center gap-2 rounded-full text-[13.5px] font-medium tracking-[-0.01em] transition-all duration-200",
        photo ? "pl-1.5 pr-3.5" : "px-4",
        active
          ? "bg-ink text-white shadow-[0_6px_16px_-6px_rgb(18_19_22/0.45)]"
          : "bg-surface text-ink shadow-[var(--shadow-hairline)]",
      )}
    >
      {photo && (
        <img
          src={sized(photo, 64, 64)}
          alt=""
          className={cx("size-7 rounded-full object-cover", active && "ring-1 ring-white/30")}
          loading="lazy"
        />
      )}
      <span>{label}</span>
    </button>
  );
}

/* ─── Чип карты: Liquid Glass + чистая векторная иконка ── */
export function MapChip({
  active,
  icon,
  label,
  onClick,
}: {
  active?: boolean;
  icon?: ReactNode;
  label: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        "press flex h-9 shrink-0 snap-start items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold tracking-[-0.01em] transition-all duration-200",
        active
          ? "bg-accent text-white shadow-[0_8px_20px_-6px_rgb(39_84_212/0.55)]"
          : "liquid-glass text-ink",
      )}
    >
      {icon && <span className={cx("grid place-items-center", active ? "text-white" : "text-ink-2")}>{icon}</span>}
      <span>{label}</span>
    </button>
  );
}

/* ─── Заголовок раздела ────────────────────────────────── */
export function SectionTitle({ kicker, title, action }: { kicker?: string; title: string; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between px-4 pb-3">
      <div>
        {kicker && <div className="t-micro mb-1">{kicker}</div>}
        <h2 className="t-title">{title}</h2>
      </div>
      {action}
    </div>
  );
}

/* ─── Изображение без «мыла» blur-md (мгновенный fade) ─── */
export function Img({
  src,
  w,
  h,
  className,
  alt = "",
  eager = false,
}: {
  src: string;
  w: number;
  h?: number;
  className?: string;
  alt?: string;
  eager?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (ref.current?.complete && ref.current.naturalWidth > 0) setLoaded(true);
  }, [src]);
  return (
    <img
      ref={ref}
      src={sized(src, w, h)}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => setLoaded(true)}
      className={cx(
        "bg-stone transition-opacity duration-200",
        loaded ? "opacity-100" : "opacity-0",
        className,
      )}
    />
  );
}

/* ─── Family-style плавающий трей «Позвать друга на акцию» ── */
export function InviteTray({ promo, onClose }: { promo: Promo; onClose: () => void }) {
  const venue = venueById[promo.venueId];
  const [sent, setSent] = useState<string[]>([]);
  const link = `${location.origin}/promo/${promo.id}`;
  const inviteText = `Идём в ${venue.name} на «${promo.title}» (${promo.badge})?`;

  const sendToFriend = (id: string, name: string) => {
    haptic(10);
    if (!sent.includes(id)) setSent((s) => [...s, id]);
    track("share", venue.id, { promoId: promo.id });
    toast({ title: `Приглашение для ${name}`, body: `${venue.name} · ${promo.badge}`, image: promo.photo });
  };

  return (
    <motion.div
      className="absolute inset-0 z-[140] flex items-end justify-center p-3"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <button
        type="button"
        aria-label="Закрыть"
        onClick={onClose}
        className="absolute inset-0 bg-ink/30 backdrop-blur-[2px]"
      />
      <motion.div
        initial={{ y: 60, opacity: 0, scale: 0.96 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 40, opacity: 0, scale: 0.96 }}
        transition={spring.sheet}
        className="relative w-full rounded-[28px] bg-surface p-5 shadow-[0_24px_60px_-20px_rgb(18_19_22/0.45)]"
        style={{ marginBottom: "var(--sab)" }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="t-micro">Пойти вместе</p>
            <h3 className="t-title mt-1">Позвать на акцию</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="press grid size-8 place-items-center rounded-full bg-stone text-ink-2"
          >
            <X className="size-4" strokeWidth={2} />
          </button>
        </div>

        {/* Partiful-style визуальная афиша-приглашение */}
        <div
          style={{ ["--glow" as string]: venue.accent }}
          className="poster-ambient relative mt-4 overflow-hidden rounded-[22px] bg-ink text-white"
        >
          <img src={sized(promo.photo, 600, 320)} alt="" className="h-[132px] w-full object-cover opacity-80" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/88 via-black/35 to-black/20" />
          <div className="absolute inset-x-3.5 top-3 flex items-center justify-between">
            <span className="t-mono text-[10px] tracking-[0.14em] text-[#e5b95c]">HOSTESS INVITE</span>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[12px] font-semibold text-ink t-num">
              {promo.badge}
            </span>
          </div>
          <div className="absolute inset-x-3.5 bottom-3">
            <div className="text-[11.5px] text-white/75">{venue.name} · {promo.schedule}</div>
            <div className="truncate text-[17px] font-semibold leading-tight tracking-[-0.02em]">{promo.title}</div>
          </div>
        </div>

        {/* Быстрый выбор друзей */}
        <div className="mt-4 flex gap-3 overflow-x-auto pb-1 no-scrollbar">
          {friends.map((f) => {
            const done = sent.includes(f.id);
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => sendToFriend(f.id, f.name)}
                className="press flex w-14 shrink-0 flex-col items-center gap-1.5"
              >
                <span className="relative">
                  <img
                    src={sized(f.avatar, 96, 96)}
                    alt=""
                    className={cx("size-12 rounded-full object-cover transition-opacity", done && "opacity-65")}
                  />
                  {done && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -bottom-0.5 -right-0.5 grid size-5 place-items-center rounded-full border-2 border-white bg-live text-white"
                    >
                      <Check className="size-3" strokeWidth={2.5} />
                    </motion.span>
                  )}
                </span>
                <span className="w-full truncate text-center text-[11.5px] font-medium text-ink-2">
                  {done ? "Позвали" : f.name}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={async () => {
              haptic(8);
              track("share", venue.id, { promoId: promo.id });
              const r = await shareLink(`${venue.name} · ${promo.badge}`, inviteText, link);
              if (r === "copied") toast({ title: "Ссылка-приглашение скопирована" });
              onClose();
            }}
            className="press flex h-12 flex-1 items-center justify-center gap-2 rounded-[16px] bg-ink text-[14.5px] font-semibold text-white"
          >
            <Send className="size-4" strokeWidth={ICON_STROKE} />
            Отправить в мессенджер
          </button>
          <button
            type="button"
            aria-label="Скопировать ссылку"
            onClick={async () => {
              haptic(8);
              try {
                await navigator.clipboard.writeText(`${inviteText} ${link}`);
              } catch {
                /* noop */
              }
              toast({ title: "Приглашение скопировано" });
              onClose();
            }}
            className="press grid size-12 shrink-0 place-items-center rounded-[16px] bg-stone text-ink"
          >
            <Copy className="size-4" strokeWidth={ICON_STROKE} />
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/** Портал в корневой #app-frame — гарантирует, что модальные шторки ВСЕГДА поверх BottomNav. */
export function AppPortal({ children }: { children: ReactNode }) {
  const host = typeof document !== "undefined" ? document.getElementById("app-frame") ?? document.body : null;
  return host ? createPortal(children, host) : null;
}
