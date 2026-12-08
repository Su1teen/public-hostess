import { createPortal } from "react-dom";
import { AnimatePresence, motion, useSpring, useTransform } from "motion/react";
import {
  Bell,
  BellRing,
  Bookmark,
  Car,
  Check,
  Coffee,
  Copy,
  Film,
  Gamepad2,
  Send,
  ShoppingBag,
  Sparkles,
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
import { cx, haptic, promoNow, shareLink } from "@/lib/utils";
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
          className="size-full rounded-full object-contain"
        />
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

/* ─── Сохранить акцию (чистый морф без конфетти-шума) ──── */
export function SaveButton({ promo, variant = "icon" }: { promo: Promo; variant?: "icon" | "pill" | "glass" }) {
  const saved = userStore.use((s) => s.savedPromos.includes(promo.id));
  const onClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    haptic(10);
    if (!saved) {
      track("save", promo.venueId, { promoId: promo.id });
      toast({ title: "Сохранено в «Кошелёк → Сохранённое»", image: promo.photo });
    }
    actions.toggleSave(promo.id);
  };
  const icon = (
    <motion.span
      key={String(saved)}
      initial={{ scale: 0.78 }}
      animate={{ scale: 1 }}
      transition={spring.snappy}
      className="grid place-items-center"
    >
      <Bookmark className={cx("size-[19px]", saved && "fill-current")} strokeWidth={ICON_STROKE} />
    </motion.span>
  );
  if (variant === "pill")
    return (
      <button
        type="button"
        onClick={onClick}
        className={cx(
          "press flex h-[50px] flex-1 items-center justify-center gap-2 rounded-[16px] text-[14.5px] font-semibold transition-colors duration-200",
          saved ? "bg-ink text-white" : "bg-stone text-ink",
        )}
      >
        {icon}
        <span>{saved ? "Сохранено" : "Сохранить"}</span>
      </button>
    );
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={saved ? "Убрать из сохранённого" : "Сохранить"}
      className={cx(
        "press grid size-10 place-items-center rounded-full transition-colors",
        variant === "glass" ? "frost text-ink" : "text-ink hover:bg-stone/70",
      )}
    >
      {icon}
    </button>
  );
}

/* ─── Подписаться на заведение ─────────────────────────── */
export function SubscribeButton({ venue, compact = false }: { venue: Venue; compact?: boolean }) {
  const on = userStore.use((s) => s.subscriptions.includes(venue.id));
  const onClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    haptic(12);
    actions.toggleSub(venue.id);
    if (!on) {
      track("subscribe", venue.id);
      toast({
        title: `Подписка на ${venue.name}`,
        body: "Пришлём уведомление о новых акциях",
        image: venue.photos[0],
      });
      await askNotificationPermission();
      scheduleDemoPush(venue.id);
    }
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        "press relative flex shrink-0 items-center justify-center gap-1.5 font-semibold transition-colors duration-200",
        compact ? "h-9 rounded-full px-3.5 text-[12.5px]" : "h-[50px] flex-1 rounded-[16px] text-[14.5px]",
        on
          ? "bg-stone text-ink"
          : "bg-ink text-white shadow-[0_10px_22px_-12px_rgb(18_19_22/0.7)]",
      )}
    >
      <motion.span
        key={String(on)}
        initial={{ rotate: on ? -18 : 0, scale: 0.85 }}
        animate={{ rotate: 0, scale: 1 }}
        transition={spring.snappy}
      >
        {on ? <BellRing className="size-4" strokeWidth={ICON_STROKE} /> : <Bell className="size-4" strokeWidth={ICON_STROKE} />}
      </motion.span>
      <span>{on ? "Подписаны" : "Подписаться"}</span>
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
    if (!v || !userStore.get().subscriptions.includes(venueId)) return;
    const body = "Новая акция: −20% на всё меню до конца недели";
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
