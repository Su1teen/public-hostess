import { AnimatePresence, animate, motion, useMotionTemplate, useMotionValue, useTransform } from "motion/react";
import { ArrowUpRight, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";
import { venues } from "@/data/venues";
import { promosOfVenue } from "@/data/promos";
import { sized } from "@/data/images";
import type { Promo, Venue } from "@/data/types";
import { track } from "@/lib/analytics";
import { actions, liveFollowersCount, userStore } from "@/lib/store";
import { businessStore, liveStories, type ScheduledPost } from "@/lib/businessStore";
import { compact, cx, haptic, quoteText } from "@/lib/utils";
import { CreativeCanvas } from "./studio/CreativeCanvas";
import { ICON_STROKE, SaveButton, SubscribeButton, VenueAvatar, spring } from "./ui";

const STORY_MS = 5200;

/**
 * Приоритет сторис:
 * 1) сначала заведения, на которые пользователь подписан;
 * 2) затем заведения с логотипами и активными акциями.
 */
const allStoryVenues: Venue[] = [
  ...venues.filter((v) => promosOfVenue(v.id).length > 0 && Boolean(v.logoDomain)),
  ...venues.filter((v) => promosOfVenue(v.id).length > 0 && !v.logoDomain),
].slice(0, 20);

type Slide = { img: string; promo?: Promo; post?: ScheduledPost };

/** Слайды заведения: сначала сторис, которые выложил сам бизнес, затем акции и визитка места. */
function slidesOf(v: Venue, stories: ScheduledPost[]): Slide[] {
  return [
    ...stories.filter((p) => p.venueId === v.id).map((p) => ({ img: p.spec.photo, post: p })),
    ...promosOfVenue(v.id).map((p) => ({ img: p.photo, promo: p })),
    { img: v.photos[1] ?? v.photos[0] },
  ];
}

function useLiveStories() {
  const posts = businessStore.use((s) => s.scheduledPosts);
  return useMemo(() => liveStories(posts), [posts]);
}

export function StoriesRow() {
  const seen = userStore.use((s) => s.seenStories);
  const subs = userStore.use((s) => s.subscriptions);
  const stories = useLiveStories();
  const [viewerQueue, setViewerQueue] = useState<Venue[] | null>(null);
  const [startIdx, setStartIdx] = useState(0);

  const visibleVenues = useMemo(() => {
    // Подписки попадают в сторис всегда (даже если не в топ-20), затем остальные
    const subVenues = subs.map((id) => venues.find((v) => v.id === id)).filter((v): v is Venue => Boolean(v) && promosOfVenue(v!.id).length > 0);
    // Свежие сторис от бизнеса показываем, даже если места нет в топ-20
    const posted = venues.filter((v) => stories.some((p) => p.venueId === v.id));
    const pool = [...new Set([...subVenues, ...posted, ...allStoryVenues])];
    const unseen = pool.filter((v) => !seen.includes(v.id));
    // Подписки всегда первыми в ряду сторис
    return [...unseen].sort((a, b) => {
      const aSub = subs.includes(a.id) ? 1 : 0;
      const bSub = subs.includes(b.id) ? 1 : 0;
      return bSub - aSub;
    });
  }, [seen, subs, stories]);

  const markSeen = useCallback((id: string) => {
    actions.markStorySeen(id);
  }, []);

  if (visibleVenues.length === 0 && !viewerQueue) return null;

  return (
    <>
      {visibleVenues.length > 0 && (
        <div className="rail gap-3 px-5 pb-3 pt-1">
          <AnimatePresence initial={false} mode="popLayout">
            {visibleVenues.map((v, i) => (
              <motion.button
                key={v.id}
                layout
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.45, width: 0, marginRight: -12 }}
                transition={spring.base}
                type="button"
                onClick={() => {
                  haptic(6);
                  setViewerQueue(visibleVenues);
                  setStartIdx(i);
                }}
                className="press flex w-[56px] shrink-0 snap-start flex-col items-center gap-1"
              >
                <span
                  className="grid size-[52px] place-items-center rounded-full p-[2px]"
                  style={{
                    background: subs.includes(v.id)
                      ? "linear-gradient(135deg, #800020 0%, #c81d4e 55%, #e5b95c 100%)"
                      : "linear-gradient(135deg, #800020 0%, #121316 100%)",
                  }}
                >
                  <span className="grid size-full place-items-center rounded-full border-[2px] border-canvas bg-white">
                    <VenueAvatar venue={v} size={42} />
                  </span>
                </span>
                <span className="w-full truncate text-center text-[10.5px] font-medium leading-tight text-ink-2">
                  {v.name}
                </span>
              </motion.button>
            ))}
          </AnimatePresence>
        </div>
      )}

      {createPortal(
        <AnimatePresence>
          {viewerQueue && (
            <StoryViewer
              queue={viewerQueue}
              start={startIdx}
              onSeen={markSeen}
              onClose={() => setViewerQueue(null)}
            />
          )}
        </AnimatePresence>,
        document.getElementById("app-frame") ?? document.body,
      )}
    </>
  );
}

function StoryFace({
  v,
  interactive,
  si,
  progress,
  nextName,
  guard,
  prev,
  next,
  onClose,
  setPaused,
}: {
  v: Venue;
  interactive: boolean;
  si: number;
  progress: number;
  nextName?: string;
  guard: (fn: () => void) => () => void;
  prev: () => void;
  next: () => void;
  onClose: () => void;
  setPaused: (p: boolean) => void;
}) {
  const navigate = useNavigate();
  const subs = userStore.use((s) => s.subscriptions);
  const stories = useLiveStories();
  const slides = slidesOf(v, stories);
  const slide = slides[Math.min(si, slides.length - 1)];
  const vi = v.id;
  return (
    <div className={cx("absolute inset-0 overflow-hidden bg-ink", !interactive && "pointer-events-none")}>
          <AnimatePresence initial={false} mode="popLayout">
        <motion.img
          key={`${vi}-${si}`}
          src={sized(slide.img, 900, 1600)}
          alt=""
          className={cx("absolute inset-0 size-full object-cover", slide.post && "scale-110 blur-2xl")}
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          draggable={false}
        />
      </AnimatePresence>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/80" />
      {/* Макет бизнеса показываем целиком — между шапкой и кнопкой */}
      {slide.post && (
        <div className="pointer-events-none absolute inset-x-4 bottom-[124px] top-[calc(var(--sat)+78px)] grid place-items-center [container-type:size]">
          <div style={{ width: "min(100cqw, 56.25cqh)" }}>
            <CreativeCanvas spec={slide.post.spec} />
          </div>
        </div>
      )}

      <div className="absolute inset-x-0 top-0 px-3" style={{ paddingTop: "calc(var(--sat) + 10px)" }}>
        <div className="flex gap-1">
          {slides.map((_, i) => (
            <div key={i} className="h-[2.5px] flex-1 overflow-hidden rounded-full bg-white/30">
              <div
                className="h-full bg-white"
                style={{ width: `${(i < si ? 1 : i === si ? progress : 0) * 100}%` }}
              />
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2.5 text-white">
          <span className="relative">
            <VenueAvatar venue={v} size={34} />
            <span className="absolute -bottom-1 -right-1">
              <SubscribeButton venue={v} variant="dot" tone="dark" />
            </span>
          </span>
          <button
            type="button"
            className="min-w-0 text-left"
            onClick={guard(() => {
              onClose();
              navigate(`/venue/${v.id}`);
            })}
          >
            <span className="block truncate text-[14.5px] font-semibold leading-tight">{v.name}</span>
            <span className="block truncate text-[11.5px] text-white/65 t-num">
              {compact(liveFollowersCount(v, subs))} подписчиков · {v.cuisine}
            </span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="ml-auto grid size-9 shrink-0 place-items-center rounded-full bg-white/15 backdrop-blur-md"
          >
            <X className="size-5" strokeWidth={ICON_STROKE} />
          </button>
        </div>
      </div>

      <div
        className="absolute inset-0 bottom-44 top-24 flex"
        onPointerDown={() => setPaused(true)}
        onPointerUp={() => setPaused(false)}
        onPointerLeave={() => setPaused(false)}
      >
        <button type="button" className="h-full w-1/3" aria-label="Назад" onClick={guard(prev)} />
        <button type="button" className="h-full flex-1" aria-label="Дальше" onClick={guard(next)} />
      </div>

      <div className="absolute inset-x-0 bottom-0 px-4 text-white" style={{ paddingBottom: "calc(var(--sab) + 20px)" }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={`${vi}-${si}`}
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={spring.base}
          >
            {slide.post ? (
              <button
                type="button"
                onClick={guard(() => {
                  onClose();
                  track("details_click", v.id);
                  navigate(`/venue/${v.id}`);
                })}
                className="press flex h-[50px] w-full items-center justify-center gap-2 rounded-[16px] bg-white text-[14.5px] font-semibold text-ink"
              >
                Открыть заведение <ArrowUpRight className="size-4" strokeWidth={2} />
              </button>
            ) : slide.promo ? (
              <>
                <span className="inline-block rounded-full bg-white px-3.5 py-1.5 text-[18px] font-semibold leading-none tracking-[-0.02em] text-ink t-num">
                  {slide.promo.badge}
                </span>
                <h3 className="mt-3 text-[28px] font-semibold leading-[1.08] tracking-[-0.03em] text-balance">
                  {slide.promo.title}
                </h3>
                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={guard(() => {
                      onClose();
                      track("details_click", v.id, { promoId: slide.promo!.id });
                      navigate(`/promo/${slide.promo!.id}`);
                    })}
                    className="press flex h-[50px] flex-1 items-center justify-center gap-2 rounded-[16px] bg-white text-[14.5px] font-semibold text-ink"
                  >
                    Смотреть акцию <ArrowUpRight className="size-4" strokeWidth={2} />
                  </button>
                  <div className="rounded-full bg-white text-ink">
                    <SaveButton promo={slide.promo} />
                  </div>
                </div>
              </>
            ) : (
              <>
                <p className="mt-2 text-[22px] font-medium leading-snug tracking-[-0.02em] text-balance">
                  {quoteText(v.why)}
                </p>
                <div className="mt-4 flex">
                  <SubscribeButton venue={v} tone="dark" />
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>
        {nextName && (
          <div className="mt-3 text-center text-[11px] text-white/55">
            Свайп влево — {nextName}
          </div>
        )}
      </div>
    </div>
  );
}

function StoryViewer({
  queue,
  start,
  onClose,
  onSeen,
}: {
  queue: Venue[];
  start: number;
  onClose: () => void;
  onSeen: (id: string) => void;
}) {
  const [vi, setVi] = useState(start);
  const [si, setSi] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const v: Venue = queue[vi];
  const stories = useLiveStories();
  const slideCount = slidesOf(v, stories).length;
  const raf = useRef(0);
  const startT = useRef(performance.now());
  const acc = useRef(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(390);
  const p = useMotionValue(0); // -1..1 — доля поворота куба
  const y = useMotionValue(0);
  const busy = useRef(false);
  const axis = useRef<"x" | "y" | null>(null);
  const dragged = useRef(false);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth || 390));
    ro.observe(el);
    setW(el.clientWidth || 390);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    onSeen(v.id);
    track("venue_view", v.id);
  }, [v.id, onSeen]);

  useEffect(() => {
    acc.current = 0;
    setProgress(0);
  }, [vi, si]);

  useEffect(() => {
    if (paused) return;
    startT.current = performance.now();
    const tick = () => {
      const t = (acc.current + performance.now() - startT.current) / STORY_MS;
      setProgress(Math.min(1, t));
      if (t >= 1) next();
      else raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf.current);
      acc.current += performance.now() - startT.current;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, vi, si]);

  /** Докрутить куб до соседнего заведения (или вернуть на место) и только потом сменить состояние. */
  function settle(to: -1 | 0 | 1, velocity = 0) {
    if (busy.current) return;
    if ((to === 1 && vi >= queue.length - 1) || (to === -1 && vi <= 0)) {
      if (to === 1) return onClose();
      to = 0;
    }
    busy.current = to !== 0;
    if (to !== 0) haptic(6);
    // куб вращается в сторону, противоположную направлению перехода: следующее = p→-1, предыдущее = p→+1
    animate(p, -to, {
      type: "spring",
      stiffness: 420,
      damping: 42,
      velocity,
      onComplete: () => {
        if (to !== 0) {
          setVi((i) => i + to);
          setSi(0);
          p.set(0);
        }
        busy.current = false;
      },
    });
  }

  const nextVenue = () => settle(1);
  const prevVenue = () => settle(-1);
  function next() {
    if (si < slideCount - 1) setSi(si + 1);
    else nextVenue();
  }
  function prev() {
    if (si > 0) setSi(si - 1);
    else prevVenue();
  }
  const guard = (fn: () => void) => () => {
    if (dragged.current) return;
    fn();
  };

  const deg = useTransform(p, (x) => x * 90);
  const transform = useMotionTemplate`translateZ(${-W / 2}px) rotateY(${deg}deg)`;
  const rootScale = useTransform(y, [0, 300], [1, 0.88]);
  const shade = useTransform(p, (x) => Math.min(0.55, Math.abs(x) * 0.6));

  const face = (k: -1 | 0 | 1) => {
    const venue = queue[vi + k];
    if (!venue) return null;
    return (
      <div
        key={venue.id}
        className="absolute inset-0"
        style={{ transform: `rotateY(${k * 90}deg) translateZ(${W / 2}px)`, backfaceVisibility: "hidden" }}
      >
        <StoryFace
          v={venue}
          interactive={k === 0}
          si={k === 0 ? si : 0}
          progress={k === 0 ? progress : 0}
          nextName={k === 0 && vi < queue.length - 1 ? queue[vi + 1].name : undefined}
          guard={guard}
          prev={prev}
          next={next}
          onClose={onClose}
          setPaused={setPaused}
        />
      </div>
    );
  };

  return (
    <motion.div
      className="absolute inset-0 z-[150] overflow-hidden bg-black"
      initial={{ opacity: 0, scale: 0.94, borderRadius: 32 }}
      animate={{ opacity: 1, scale: 1, borderRadius: 0 }}
      exit={{ opacity: 0, scale: 0.94, y: 40 }}
      transition={spring.base}
      style={{ y, scale: rootScale, touchAction: "none" }}
      onPanStart={() => {
        axis.current = null;
        dragged.current = false;
      }}
      onPan={(_, i) => {
        if (busy.current) return;
        if (!axis.current) {
          if (Math.abs(i.offset.x) < 6 && Math.abs(i.offset.y) < 6) return;
          axis.current = Math.abs(i.offset.x) > Math.abs(i.offset.y) ? "x" : "y";
          dragged.current = true;
          setPaused(true);
        }
        if (axis.current === "x") {
          let t = i.offset.x / W;
          // за краем очереди — только лёгкое сопротивление
          if ((t < 0 && vi >= queue.length - 1) || (t > 0 && vi <= 0)) t *= 0.18;
          p.set(Math.max(-1, Math.min(1, t)));
        } else y.set(Math.max(0, i.offset.y));
      }}
      onPanEnd={(_, i) => {
        setPaused(false);
        setTimeout(() => (dragged.current = false), 60);
        if (axis.current === "x") {
          // палец вправо (p>0) → предыдущее заведение, влево (p<0) → следующее
          const vel = i.velocity.x / W;
          if (i.offset.x < -W * 0.2 || i.velocity.x < -450) settle(1, vel);
          else if (i.offset.x > W * 0.2 || i.velocity.x > 450) settle(-1, vel);
          else settle(0, vel);
        } else if (axis.current === "y") {
          if (y.get() > 110 || i.velocity.y > 600) onClose();
          else animate(y, 0, { type: "spring", stiffness: 300, damping: 30 });
        }
        axis.current = null;
      }}
    >
      {/* Куб: три грани вокруг общей оси — как переход между историями в Instagram */}
      <div ref={stageRef} className="absolute inset-0" style={{ perspective: 2600 }}>
        <motion.div className="absolute inset-0" style={{ transform, transformStyle: "preserve-3d" }}>
          {face(-1)}
          {face(0)}
          {face(1)}
        </motion.div>
        <motion.div className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: shade }} />
      </div>
    </motion.div>
  );
}
