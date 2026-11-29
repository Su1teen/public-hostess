import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";
import { venues } from "@/data/venues";
import { promosOfVenue } from "@/data/promos";
import { sized } from "@/data/images";
import type { Venue } from "@/data/types";
import { track } from "@/lib/analytics";
import { cx } from "@/lib/utils";
import { SaveButton, VenueAvatar, spring } from "./ui";

const STORY_MS = 5200;

const storyVenues = venues.filter((v) => promosOfVenue(v.id).length > 0);

export function StoriesRow() {
  const [open, setOpen] = useState<number | null>(null);
  const [seen, setSeen] = useState<string[]>([]);
  const markSeen = useCallback((id: string) => setSeen((s) => (s.includes(id) ? s : [...s, id])), []);
  return (
    <>
      <div className="rail gap-3.5 pb-1 pt-1">
        {storyVenues.map((v, i) => (
          <button key={v.id} onClick={() => setOpen(i)} className="press flex w-[68px] shrink-0 snap-start flex-col items-center gap-1.5">
            <span className={cx("rounded-full p-[2.5px]", seen.includes(v.id) ? "bg-stone-2" : "")} style={seen.includes(v.id) ? undefined : { background: `conic-gradient(from 210deg, #ff4d3d, #ffc531, ${v.accent}, #7c6cf2, #ff4d3d)` }}>
              <span className="block rounded-full border-[2.5px] border-white">
                <img src={sized(v.photos[0], 128, 128)} alt="" className="size-[58px] rounded-full object-cover" />
              </span>
            </span>
            <span className="w-full truncate text-center text-[11.5px] font-medium text-ink-2">{v.name}</span>
          </button>
        ))}
      </div>
      {/* портал в рамку приложения: иначе вьюер остаётся под нижней навигацией */}
      {createPortal(
        <AnimatePresence>
          {open !== null && <StoryViewer start={open} onSeen={markSeen} onClose={() => setOpen(null)} />}
        </AnimatePresence>,
        document.getElementById("app-frame") ?? document.body,
      )}
    </>
  );
}

function StoryViewer({ start, onClose, onSeen }: { start: number; onClose: () => void; onSeen: (id: string) => void }) {
  const [vi, setVi] = useState(start);
  const [si, setSi] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const navigate = useNavigate();
  const v: Venue = storyVenues[vi];
  const promos = promosOfVenue(v.id);
  const slides = [...promos.map((p) => ({ img: p.photo, promo: p })), { img: v.photos[1] ?? v.photos[0], promo: undefined }];
  const slide = slides[si];
  const raf = useRef(0);
  const startT = useRef(performance.now());
  const acc = useRef(0);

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
      const p = (acc.current + performance.now() - startT.current) / STORY_MS;
      setProgress(Math.min(1, p));
      if (p >= 1) next();
      else raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf.current);
      acc.current += performance.now() - startT.current;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, vi, si]);

  function next() {
    if (si < slides.length - 1) setSi(si + 1);
    else if (vi < storyVenues.length - 1) {
      setVi(vi + 1);
      setSi(0);
    } else onClose();
  }
  function prev() {
    if (si > 0) setSi(si - 1);
    else if (vi > 0) {
      setVi(vi - 1);
      setSi(0);
    }
  }

  return (
    <motion.div
      className="absolute inset-0 z-[150] bg-black"
      initial={{ opacity: 0, scale: 0.92, borderRadius: 40 }}
      animate={{ opacity: 1, scale: 1, borderRadius: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: 60 }}
      transition={spring.base}
      drag="y"
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 0.6 }}
      onDragEnd={(_, i) => i.offset.y > 120 && onClose()}
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.img
          key={`${vi}-${si}`}
          src={sized(slide.img, 900, 1600)}
          alt=""
          className="absolute inset-0 size-full object-cover"
          initial={{ opacity: 0, scale: 1.08 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          draggable={false}
        />
      </AnimatePresence>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/75" />

      <div className="absolute inset-x-0 top-0 px-3" style={{ paddingTop: "calc(var(--sat) + 10px)" }}>
        <div className="flex gap-1">
          {slides.map((_, i) => (
            <div key={i} className="h-[2.5px] flex-1 overflow-hidden rounded-full bg-white/30">
              <div className="h-full bg-white" style={{ width: `${(i < si ? 1 : i === si ? progress : 0) * 100}%` }} />
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2.5 text-white">
          <VenueAvatar venue={v} size={34} />
          <button
            className="shrink-0 whitespace-nowrap text-[15px] font-semibold"
            onClick={() => {
              onClose();
              navigate(`/venue/${v.id}`);
            }}
          >
            {v.name}
          </button>
          <span className="min-w-0 truncate text-[13px] text-white/60">{v.cuisine}</span>
          <button onClick={onClose} aria-label="Закрыть" className="ml-auto grid size-10 place-items-center">
            <X className="size-6" />
          </button>
        </div>
      </div>

      <div
        className="absolute inset-0 top-24 bottom-40 flex"
        onPointerDown={() => setPaused(true)}
        onPointerUp={() => setPaused(false)}
        onPointerLeave={() => setPaused(false)}
      >
        <button className="h-full w-1/3" aria-label="Назад" onClick={prev} />
        <button className="h-full flex-1" aria-label="Дальше" onClick={next} />
      </div>

      <div className="absolute inset-x-0 bottom-0 px-4 text-white" style={{ paddingBottom: "calc(var(--sab) + 20px)" }}>
        <AnimatePresence mode="wait">
          <motion.div key={`${vi}-${si}`} initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={spring.base}>
            {slide.promo ? (
              <>
                <span className="inline-block -rotate-3 rounded-[12px] bg-hot px-3 py-1.5 text-[26px] font-bold leading-none">{slide.promo.badge}</span>
                <h3 className="t-display mt-3 text-balance">{slide.promo.title}</h3>
                <p className="mt-1.5 text-[15px] text-white/80">{slide.promo.schedule}</p>
                <div className="mt-4 flex items-center gap-2">
                  <button
                    onClick={() => {
                      onClose();
                      track("details_click", v.id, { promoId: slide.promo!.id });
                      navigate(`/promo/${slide.promo!.id}`);
                    }}
                    className="press flex h-[52px] flex-1 items-center justify-center gap-2 rounded-[18px] bg-white text-[15px] font-semibold text-ink"
                  >
                    Смотреть акцию <ArrowUpRight className="size-5" />
                  </button>
                  <div className="rounded-full bg-white text-ink">
                    <SaveButton promo={slide.promo} />
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="t-micro text-white/60">Почему нам нравится</div>
                <p className="mt-2 text-[20px] font-medium leading-snug text-balance">«{v.why}»</p>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
