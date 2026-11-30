import { animate, motion, useDragControls, useMotionValue } from "motion/react";
import { ChevronLeft } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { ICON_STROKE, spring } from "./ui";
import { cx } from "@/lib/utils";

/** Глобальный прогресс открытого оверлея (0 = закрыт, 1 = полностью открыт) для Spatial Depth Dimming. */
type DepthListener = (progress: number) => void;
const depthListeners = new Set<DepthListener>();
export function emitOverlayDepth(progress: number) {
  if (!Number.isFinite(progress)) return;
  const clamped = Math.max(0, Math.min(1, progress));
  depthListeners.forEach((fn) => fn(clamped));
}
export function subscribeOverlayDepth(fn: DepthListener) {
  depthListeners.add(fn);
  return () => {
    depthListeners.delete(fn);
  };
}

/** Возврат назад: по истории приложения, иначе — на ленту. */
export function useBack() {
  const navigate = useNavigate();
  return () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate("/");
  };
}

/**
 * Полноэкранный слой поверх вкладок:
 * — чистое iOS-появление справа без рваного clip-path;
 * — свайп от левого края синхронно возвращает задний экран из scale(0.94) → 1.
 */
export function PageShell({
  children,
  className,
  scrollRef,
}: {
  children: ReactNode;
  className?: string;
  scrollRef?: React.Ref<HTMLDivElement>;
}) {
  const back = useBack();
  const frameRef = useRef<HTMLDivElement>(null);
  const controls = useDragControls();
  const x = useMotionValue(0);

  useEffect(() => {
    emitOverlayDepth(1);
    const unsub = x.on("change", (v) => {
      const n = typeof v === "number" ? v : parseFloat(String(v));
      if (!Number.isFinite(n)) return;
      const w = frameRef.current?.clientWidth || 390;
      const p = String(v).endsWith("%") ? Math.max(0, Math.min(1, 1 - n / 100)) : Math.max(0, Math.min(1, 1 - n / w));
      emitOverlayDepth(p);
    });
    return () => {
      unsub();
      emitOverlayDepth(0);
    };
  }, [x]);

  return (
    <motion.div
      ref={frameRef}
      className={cx(
        "absolute inset-0 z-[80] overflow-hidden bg-canvas shadow-[-12px_0_40px_-16px_rgb(18_19_22/0.28)]",
        className,
      )}
      initial={{ x: "100%" }}
      animate={{ x: 0 }}
      exit={{ x: "100%", transition: { duration: 0.28, ease: [0.32, 0.72, 0, 1] } }}
      transition={spring.base}
      style={{ x }}
      drag="x"
      dragListener={false}
      dragControls={controls}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={{ left: 0, right: 0.95 }}
      onDragEnd={(_, info) => {
        if (info.offset.x > 96 || info.velocity.x > 520) back();
        else animate(x, 0, spring.base);
      }}
      onPointerDown={(e) => {
        const left = frameRef.current?.getBoundingClientRect().left ?? 0;
        if (e.clientX - left < 28) controls.start(e);
      }}
    >
      <div ref={scrollRef} className="scroll-y no-scrollbar h-full bg-canvas">
        {children}
      </div>
    </motion.div>
  );
}

export function BackButton({ glass = true, className }: { glass?: boolean; className?: string }) {
  const back = useBack();
  return (
    <button
      type="button"
      onClick={back}
      aria-label="Назад"
      className={cx(
        "press grid size-10 place-items-center rounded-full text-ink",
        glass ? "liquid-glass" : "bg-surface shadow-[var(--shadow-soft)]",
        className,
      )}
    >
      <ChevronLeft className="size-5" strokeWidth={ICON_STROKE + 0.25} />
    </button>
  );
}
