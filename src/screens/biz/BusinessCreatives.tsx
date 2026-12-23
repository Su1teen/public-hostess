import { animate, motion, useMotionValue } from "motion/react";
import { Plus } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { venueById, venues } from "@/data/venues";
import { ProgressiveBlur, VenueAvatar, spring, toast } from "@/components/ui";
import { applyVenueOverride, bizActions, businessStore, type PostKind } from "@/lib/businessStore";
import { useHideOnScroll } from "@/lib/useHideOnScroll";
import { cx, haptic } from "@/lib/utils";
import { BusinessDashboard } from "./BusinessDashboard";
import { CreativeComposer } from "./CreativeComposer";

type Composer = { key: number; kind: PostKind; seed?: { headline: string; badge?: string } };

/** Жест начался внутри горизонтальной ленты — это её скролл, а не свайп к созданию. */
function insideHorizontalScroller(target: EventTarget | null, root: HTMLElement | null) {
  for (let el = target as HTMLElement | null; el && el !== root; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
  }
  return false;
}

/**
 * Креативы бизнеса: очередь публикаций и брони.
 * Создание — как в Instagram: плюс слева в шапке или свайп вправо, экран едет за пальцем.
 */
export function BusinessCreatives({
  onOpenAi,
  seedHeadline,
  seedBadge,
  onClearSeed,
}: {
  onOpenAi: (scenario?: string) => void;
  seedHeadline?: string;
  seedBadge?: string;
  onClearSeed?: () => void;
}) {
  const [params, setParams] = useSearchParams();
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const headerHidden = useHideOnScroll(scroller);
  const activeVenueId = businessStore.use((s) => s.activeVenueId);
  const overrides = businessStore.use((s) => s.overrides);
  const rawVenue = venueById[activeVenueId] ?? venues[0];
  const venue = useMemo(() => applyVenueOverride(rawVenue, overrides), [rawVenue, overrides]);

  const [composer, setComposer] = useState<Composer | null>(null);
  const x = useMotionValue(-430);
  const pan = useRef<"idle" | "ignore" | "drag">("idle");
  const width = () => root.current?.clientWidth || 430;

  const mountComposer = (kind: PostKind, seed?: Composer["seed"]) => {
    x.stop();
    x.set(-width());
    setComposer({ key: Date.now(), kind, seed });
  };
  const openComposer = (kind: PostKind = "post", seed?: Composer["seed"]) => {
    haptic(8);
    mountComposer(kind, seed);
    animate(x, 0, spring.base);
  };
  const closeComposer = (velocity = 0) => {
    animate(x, -width(), { ...spring.base, velocity, onComplete: () => setComposer(null) });
  };

  // Ссылки вида /biz/creatives?create=post|story открывают редактор сразу
  useEffect(() => {
    const create = params.get("create");
    if (!create && !params.get("view")) return;
    if (create) openComposer(create === "story" ? "story" : "post");
    setParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, setParams]);

  // Акция, рассчитанная Hostess AI, сразу попадает в оформление
  useEffect(() => {
    if (!seedHeadline) return;
    openComposer("post", { headline: seedHeadline, badge: seedBadge });
    onClearSeed?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedHeadline, seedBadge, onClearSeed]);

  // Демо-модерация: публикации «На проверке» через несколько секунд одобряются
  useEffect(() => {
    const t = setInterval(() => {
      bizActions.processReviews().forEach((p) => {
        const name = p.kind === "story" ? "Сторис прошла" : "Пост прошёл";
        const live = p.kind === "story" ? "и уже видна гостям" : "и уже в ленте";
        toast({
          title: `${name} проверку ${p.status === "live" ? live : "· в очереди"}`,
          body: p.spec.headline,
          image: p.spec.photo,
        });
      });
    }, 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <motion.div
      ref={root}
      className="relative h-full touch-pan-y overscroll-x-none"
      onPanStart={(e, i) => {
        const horizontal = i.offset.x > 0 && Math.abs(i.offset.x) > Math.abs(i.offset.y) * 1.2;
        pan.current = !composer && horizontal && !insideHorizontalScroller(e.target, root.current) ? "drag" : "ignore";
        if (pan.current === "drag") mountComposer("post");
      }}
      onPan={(_, i) => {
        if (pan.current === "drag") x.set(Math.min(0, i.offset.x - width()));
      }}
      onPanEnd={(_, i) => {
        if (pan.current === "drag") {
          if (i.offset.x > width() * 0.28 || i.velocity.x > 450) {
            haptic(8);
            animate(x, 0, { ...spring.base, velocity: i.velocity.x });
          } else closeComposer(i.velocity.x);
        }
        // Клик после свайпа приходит уже за onPanEnd — гасим его в onClickCapture
        setTimeout(() => (pan.current = "idle"), 0);
      }}
      onClickCapture={(e) => {
        if (pan.current !== "drag") return;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <div ref={scroller} className="scroll-y no-scrollbar h-full touch-pan-y overscroll-x-none bg-canvas pb-nav">
        <header
          inert={headerHidden}
          className={cx(
            "sticky top-0 z-20 transition-transform duration-300 ease-[var(--ease-out-quint)]",
            headerHidden && "-translate-y-[130%]",
          )}
        >
          <ProgressiveBlur edge="top" height={88} tint="#faf9f6" />
          <div className="relative grid grid-cols-[40px_1fr_40px] items-center px-5 pb-3 pt-safe">
            <button
              type="button"
              onClick={() => openComposer()}
              aria-label="Создать пост или сторис"
              className="press grid size-10 place-items-center rounded-full bg-ink text-white shadow-[0_8px_20px_-8px_rgb(18_19_22/0.55)]"
            >
              <Plus className="size-[21px]" strokeWidth={2.2} />
            </button>
            <div className="min-w-0 text-center">
              <h1 className="t-title">Креативы</h1>
              <div className="truncate text-[12px] text-ink-3">{venue.name}</div>
            </div>
            <VenueAvatar venue={venue} size={40} ring />
          </div>
        </header>

        <div className="px-5 pt-1">
          <BusinessDashboard embedded onOpenAi={onOpenAi} onCreatePost={() => openComposer()} />
        </div>
      </div>

      {composer && (
        <CreativeComposer
          key={composer.key}
          x={x}
          initialKind={composer.kind}
          seed={composer.seed}
          onClose={() => closeComposer()}
        />
      )}
    </motion.div>
  );
}
