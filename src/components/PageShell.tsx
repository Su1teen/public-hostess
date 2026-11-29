import { motion, useDragControls, useMotionValue, animate } from "motion/react";
import { ChevronLeft } from "lucide-react";
import { useMemo, useRef, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { consumeOrigin, spring } from "./ui";
import { cx } from "@/lib/utils";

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
 * Полноэкранный слой поверх вкладок. Если открыт из карточки — раскрывается
 * из её прямоугольника (clip-path), иначе выезжает справа. Свайп от левого края — назад.
 */
export function PageShell({ children, className, scrollRef }: { children: ReactNode; className?: string; scrollRef?: React.Ref<HTMLDivElement> }) {
  const back = useBack();
  const frameRef = useRef<HTMLDivElement>(null);
  const controls = useDragControls();
  const x = useMotionValue(0);

  const initial = useMemo(() => {
    const o = consumeOrigin();
    const frame = document.getElementById("app-frame")?.getBoundingClientRect();
    if (o && frame) {
      const t = Math.max(0, o.rect.top - frame.top);
      const l = Math.max(0, o.rect.left - frame.left);
      const r = Math.max(0, frame.right - o.rect.right);
      const b = Math.max(0, frame.bottom - o.rect.bottom);
      return { clipPath: `inset(${t}px ${r}px ${b}px ${l}px round ${o.radius}px)`, opacity: 1 };
    }
    return { clipPath: "inset(0px 0px 0px 0px round 0px)", opacity: 1, x: "100%" };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <motion.div
      ref={frameRef}
      className={cx("absolute inset-0 z-[80] overflow-hidden bg-canvas", className)}
      initial={initial}
      animate={{ clipPath: "inset(0px 0px 0px 0px round 0px)", opacity: 1, x: 0 }}
      exit={{ x: "40%", opacity: 0, transition: { duration: 0.28, ease: [0.4, 0, 1, 1] } }}
      transition={spring.gentle}
      style={{ x }}
      drag="x"
      dragListener={false}
      dragControls={controls}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={{ left: 0, right: 0.9 }}
      onDragEnd={(_, info) => {
        if (info.offset.x > 110 || info.velocity.x > 600) back();
        else animate(x, 0, spring.base);
      }}
      onPointerDown={(e) => {
        const left = frameRef.current?.getBoundingClientRect().left ?? 0;
        if (e.clientX - left < 26) controls.start(e);
      }}
    >
      <div ref={scrollRef} className="scroll-y no-scrollbar h-full">
        {children}
      </div>
    </motion.div>
  );
}

export function BackButton({ glass = true, className }: { glass?: boolean; className?: string }) {
  const back = useBack();
  return (
    <button
      onClick={back}
      aria-label="Назад"
      className={cx("press grid size-11 place-items-center rounded-full shadow-[var(--shadow-soft)]", glass ? "frost" : "bg-white", className)}
    >
      <ChevronLeft className="size-6" strokeWidth={2} />
    </button>
  );
}
