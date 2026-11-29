import { AnimatePresence, motion, useSpring, useTransform } from "motion/react";
import { Bell, BellRing, Bookmark, Heart } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import type { Promo, Venue } from "@/data/types";
import { sized } from "@/data/images";
import { actions, userStore } from "@/lib/store";
import { track } from "@/lib/analytics";
import { cx, haptic, promoNow } from "@/lib/utils";
import { venueById } from "@/data/venues";

/* ─── Пружины ──────────────────────────────────────────── */
export const spring = {
  snappy: { type: "spring", stiffness: 520, damping: 38 } as const,
  base: { type: "spring", stiffness: 340, damping: 32 } as const,
  gentle: { type: "spring", stiffness: 200, damping: 28 } as const,
};

/* ─── Переход «карточка раскрывается в экран» ───────────── */
let origin: { rect: DOMRect; radius: number } | null = null;
export function setOrigin(el: Element | null, radius = 22) {
  origin = el ? { rect: el.getBoundingClientRect(), radius } : null;
}
export function consumeOrigin() {
  const o = origin;
  origin = null;
  return o;
}

export function useOpen() {
  const navigate = useNavigate();
  return {
    promo: (p: Promo, el?: Element | null) => {
      setOrigin(el ?? null);
      track("details_click", p.venueId, { promoId: p.id });
      navigate(`/promo/${p.id}`);
    },
    venue: (v: Venue, el?: Element | null) => {
      setOrigin(el ?? null);
      navigate(`/venue/${v.id}`);
    },
  };
}

/* ─── Тосты / «остров» уведомлений ─────────────────────── */
type Toast = { id: number; title: string; body?: string; image?: string; to?: string; tone?: "dark" | "ai" };
let pushToastImpl: (t: Omit<Toast, "id">) => void = () => {};
export const toast = (t: Omit<Toast, "id">) => pushToastImpl(t);

export function ToastHost() {
  const [items, setItems] = useState<Toast[]>([]);
  const navigate = useNavigate();
  useEffect(() => {
    pushToastImpl = (t) => {
      const id = Date.now() + Math.random();
      setItems((s) => [...s.slice(-1), { ...t, id }]);
      setTimeout(() => setItems((s) => s.filter((x) => x.id !== id)), t.body ? 4200 : 2400);
    };
  }, []);
  const top = items[items.length - 1];
  return (
    <div className="pointer-events-none absolute inset-x-0 z-[200] flex justify-center" style={{ top: "calc(var(--sat) + 8px)" }}>
      <AnimatePresence>
        {top && (
          <motion.button
            key={top.id}
            layout
            initial={{ y: -40, scale: 0.6, opacity: 0, borderRadius: 999 }}
            animate={{ y: 0, scale: 1, opacity: 1, borderRadius: top.body ? 26 : 999 }}
            exit={{ y: -30, scale: 0.7, opacity: 0 }}
            transition={spring.base}
            onClick={() => {
              if (top.to) navigate(top.to);
              setItems([]);
            }}
            className={cx(
              "pointer-events-auto flex max-w-[92%] items-center gap-3 px-3 py-2.5 text-left text-white shadow-[0_18px_40px_-14px_rgb(0_0_0/0.55)]",
              "bg-ink",
            )}
          >
            {top.image ? (
              <img src={sized(top.image, 96, 96)} className="size-10 shrink-0 rounded-[12px] object-cover" alt="" />
            ) : (
              <span className="ai-orb size-7 shrink-0" />
            )}
            <span className="min-w-0 pr-1">
              <span className="block truncate text-[14px] font-semibold">{top.title}</span>
              {top.body && <span className="line-clamp-2 block text-[12.5px] text-white/70">{top.body}</span>}
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─── Аватар заведения ─────────────────────────────────── */
export function VenueAvatar({ venue, size = 36, ring = false }: { venue: Venue; size?: number; ring?: boolean }) {
  return (
    <span
      className="relative inline-grid shrink-0 place-items-center rounded-full"
      style={{
        width: size,
        height: size,
        padding: ring ? 1.5 : 0,
        background: ring ? "var(--color-ink)" : undefined,
      }}
    >
      <img
        src={sized(venue.photos[0], size * 2, size * 2)}
        alt=""
        className="size-full rounded-full object-cover"
        style={{ border: ring ? "2px solid #fff" : undefined }}
      />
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
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium t-num",
        dark ? "frost-dark text-white" : st.live ? "bg-live-soft text-live" : "bg-stone text-ink-2",
      )}
    >
      <span className="relative inline-flex size-1.5">
        {st.live && <span className="absolute inset-0 rounded-full bg-current" style={{ animation: "live-dot 1.6s ease-out infinite" }} />}
        <span className={cx("relative size-1.5 rounded-full", st.live ? (dark ? "bg-[#4ade80]" : "bg-live") : "bg-ink-3")} />
      </span>
      {st.label}
    </span>
  );
}

/* ─── Перекат цифр ─────────────────────────────────────── */
function Digit({ d }: { d: number }) {
  const s = useSpring(d, { stiffness: 220, damping: 26 });
  useEffect(() => s.set(d), [d, s]);
  const y = useTransform(s, (v) => `${-v * 10}%`);
  return (
    <span className="relative inline-block h-[1em] overflow-hidden align-baseline leading-none" style={{ width: "0.62em" }}>
      <motion.span className="absolute inset-x-0 top-0 flex flex-col" style={{ y }}>
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className="h-[1em] leading-none">
            {i}
          </span>
        ))}
      </motion.span>
    </span>
  );
}
export function RollNumber({ value, className }: { value: number; className?: string }) {
  const str = Math.round(value).toLocaleString("ru-RU").replace(/,/g, " ");
  return (
    <span className={cx("inline-flex items-baseline t-num", className)} aria-label={str}>
      {[...str].map((ch, i) =>
        /\d/.test(ch) ? <Digit key={str.length - i} d={+ch} /> : <span key={`s${i}`}>{ch === " " ? " " : ch}</span>,
      )}
    </span>
  );
}

/* ─── Сохранить (с «взрывом» сердца) ───────────────────── */
export function SaveButton({ promo, variant = "icon" }: { promo: Promo; variant?: "icon" | "pill" | "glass" }) {
  const saved = userStore.use((s) => s.savedPromos.includes(promo.id));
  const [burst, setBurst] = useState(0);
  const onClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    haptic(12);
    if (!saved) {
      setBurst((b) => b + 1);
      track("save", promo.venueId, { promoId: promo.id });
      toast({ title: "Сохранено", image: promo.photo });
    }
    actions.toggleSave(promo.id);
  };
  const icon = (
    <span className="relative grid place-items-center">
      <motion.span key={String(saved)} initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={spring.snappy}>
        <Bookmark className={cx("size-[22px]", saved && "fill-current")} strokeWidth={1.8} />
      </motion.span>
      <Burst k={burst} />
    </span>
  );
  if (variant === "pill")
    return (
      <button
        onClick={onClick}
        className={cx(
          "press flex h-[52px] flex-1 items-center justify-center gap-2 rounded-[18px] text-[15px] font-semibold",
          saved ? "bg-ink text-white" : "bg-stone text-ink",
        )}
      >
        {icon}
        {saved ? "Сохранено" : "Сохранить"}
      </button>
    );
  return (
    <button
      onClick={onClick}
      aria-label={saved ? "Убрать из сохранённого" : "Сохранить"}
      className={cx(
        "press grid size-10 place-items-center rounded-full",
        variant === "glass" ? "frost text-ink" : "",
        "text-ink",
      )}
    >
      {icon}
    </button>
  );
}

export function Burst({ k, color = "#2f5be0" }: { k: number; color?: string }) {
  return (
    <AnimatePresence>
      {k > 0 && (
        <motion.span key={k} className="pointer-events-none absolute inset-0" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.9 }}>
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return (
              <motion.span
                key={i}
                className="absolute left-1/2 top-1/2 size-1.5 rounded-full"
                style={{ background: i % 2 ? color : "#111214" }}
                initial={{ x: "-50%", y: "-50%", scale: 1 }}
                animate={{ x: `calc(-50% + ${Math.cos(a) * 22}px)`, y: `calc(-50% + ${Math.sin(a) * 22}px)`, scale: 0 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              />
            );
          })}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

/* Большое сердце по двойному тапу */
export function DoubleTapHeart({ k }: { k: number }) {
  return (
    <AnimatePresence>
      {k > 0 && (
        <motion.span
          key={k}
          className="pointer-events-none absolute inset-0 z-10 grid place-items-center"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ delay: 0.55, duration: 0.3 }}
        >
          <motion.span initial={{ scale: 0, rotate: -12 }} animate={{ scale: [0, 1.25, 1], rotate: [-12, 6, 0] }} transition={{ duration: 0.5 }}>
            <Heart className="size-24 fill-white text-white drop-shadow-[0_10px_30px_rgb(0_0_0/0.35)]" />
          </motion.span>
        </motion.span>
      )}
    </AnimatePresence>
  );
}

/* ─── Подписаться на заведение ─────────────────────────── */
export function SubscribeButton({ venue, compact = false }: { venue: Venue; compact?: boolean }) {
  const on = userStore.use((s) => s.subscriptions.includes(venue.id));
  const [burst, setBurst] = useState(0);
  const onClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    haptic(14);
    actions.toggleSub(venue.id);
    if (!on) {
      setBurst((b) => b + 1);
      track("subscribe", venue.id);
      toast({ title: `Вы подписаны на ${venue.name}`, body: "Пришлём уведомление, когда появится новая акция.", image: venue.photos[0] });
      await askNotificationPermission();
      scheduleDemoPush(venue.id);
    }
  };
  return (
    <button
      onClick={onClick}
      className={cx(
        "press relative flex items-center justify-center gap-2 rounded-full font-semibold transition-colors",
        compact ? "h-9 px-3.5 text-[13px]" : "h-[52px] flex-1 rounded-[18px] text-[15px]",
        on ? "bg-stone text-ink" : "bg-ink text-white shadow-[0_12px_26px_-14px_rgb(17_18_20/0.8)]",
      )}
    >
      <span className="relative">
        <motion.span key={String(on)} className="block" initial={{ rotate: on ? -25 : 0 }} animate={{ rotate: [on ? -25 : 0, 18, -10, 0] }} transition={{ duration: 0.6 }}>
          {on ? <BellRing className="size-[18px]" /> : <Bell className="size-[18px]" />}
        </motion.span>
        <Burst k={burst} color="#ffffff" />
      </span>
      {on ? "Вы подписаны" : "Подписаться"}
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

const DEMO_DROPS: Record<string, string> = {
  default: "Новая акция: −20% на всё меню до конца недели",
};

/** Демо: через 6 с «приходит» новая акция от заведения, на которое подписались. */
export function scheduleDemoPush(venueId: string) {
  setTimeout(async () => {
    const v = venueById[venueId];
    if (!userStore.get().subscriptions.includes(venueId)) return;
    const body = DEMO_DROPS[venueId] ?? DEMO_DROPS.default;
    actions.pushNotification({ title: v.name, body, venueId });
    toast({ title: v.name, body, image: v.photos[0], to: `/venue/${v.id}` });
    haptic(20);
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

/* ─── Чипы с 3D-иконками ───────────────────────────────── */
export function Chip3D({ active, icon, label, onClick }: { active?: boolean; icon?: string; label: string; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cx(
        "press flex h-11 shrink-0 items-center gap-2 rounded-full pl-2 pr-4 text-[15px] font-semibold transition-colors",
        active ? "bg-ink text-white" : "bg-white text-ink shadow-[var(--shadow-soft)]",
        !icon && "pl-4",
      )}
    >
      {icon && <img src={icon} alt="" className="size-7 drop-shadow-[0_3px_4px_rgb(0_0_0/0.18)]" loading="lazy" />}
      {label}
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

/* ─── Изображение с плавным появлением ─────────────────── */
export function Img({ src, w, h, className, alt = "" }: { src: string; w: number; h?: number; className?: string; alt?: string }) {
  const [loaded, setLoaded] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (ref.current?.complete) setLoaded(true);
  }, []);
  return (
    <img
      ref={ref}
      src={sized(src, w, h)}
      alt={alt}
      loading="lazy"
      decoding="async"
      onLoad={() => setLoaded(true)}
      className={cx("transition-[opacity,filter,transform] duration-700", loaded ? "opacity-100 blur-0" : "opacity-0 blur-md", className)}
    />
  );
}

/* ─── Печать «Выбор Hostess» ───────────────────────────────
   Металлический штамп: текст по окружности медленно вращается (40 с на оборот),
   в центре — монограмма антиквой. Одна фирменная деталь на экран. */
export function Stamp({ size = 76, className }: { size?: number; className?: string }) {
  const id = useRef(`st${Math.random().toString(36).slice(2, 8)}`).current;
  return (
    <span className={cx("inline-block shrink-0", className ?? "relative")} style={{ width: size, height: size }} aria-label="Выбор Hostess">
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full drop-shadow-[0_8px_14px_rgb(17_18_20/0.28)]">
        <defs>
          <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fbfbfa" />
            <stop offset="0.35" stopColor="#d9dadc" />
            <stop offset="0.55" stopColor="#f4f4f2" />
            <stop offset="1" stopColor="#9fa2a8" />
          </linearGradient>
          <path id={`${id}c`} d="M50,50 m-35,0 a35,35 0 1,1 70,0 a35,35 0 1,1 -70,0" />
        </defs>
        <circle cx="50" cy="50" r="49" fill={`url(#${id}m)`} />
        <circle cx="50" cy="50" r="46" fill="none" stroke="rgb(17 18 20 / 0.18)" strokeWidth="0.6" />
        <circle cx="50" cy="50" r="25" fill="none" stroke="rgb(17 18 20 / 0.22)" strokeWidth="0.6" />
        <g className="stamp-spin" style={{ transformOrigin: "50px 50px" }}>
          <text fill="#2a2c31" style={{ font: "600 8.6px var(--font-sans)", letterSpacing: "0.21em" }}>
            <textPath href={`#${id}c`}>ВЫБОР HOSTESS · АСТАНА · 2026 ·</textPath>
          </text>
        </g>
        <text x="50" y="59.5" textAnchor="middle" fill="#111214" style={{ font: "italic 600 30px var(--font-serif)" }}>
          H
        </text>
      </svg>
    </span>
  );
}
