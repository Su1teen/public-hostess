import { motion } from "motion/react";
import { useEffect } from "react";

const LETTERS = "Hostess".split("");

/**
 * Изящная заставка (2,3 сек, клик пропускает):
 * только логотип Hostess. с фирменной бордовой точкой (#800020) — без лишнего текста.
 */
export function Splash({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2350);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <motion.div
      className="absolute inset-0 z-[300] flex cursor-pointer items-center justify-center overflow-hidden bg-canvas select-none"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03, filter: "blur(6px)" }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      onClick={onDone}
    >
      {/* Деликатное тёплое дыхание света за логотипом */}
      <motion.div
        aria-hidden
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: [0, 0.55, 0.25], scale: [0.6, 1.12, 1.25] }}
        transition={{ duration: 2.1, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute size-[312px] rounded-full"
        style={{
          background: "radial-gradient(circle, rgb(128 0 32 / 0.08) 0%, rgb(18 19 22 / 0.03) 45%, transparent 72%)",
        }}
      />

      <motion.div
        initial={{ letterSpacing: "0.06em" }}
        animate={{ letterSpacing: "-0.042em" }}
        transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
        className="relative flex items-baseline text-[50px] font-semibold leading-none text-ink"
      >
        {LETTERS.map((ch, i) => (
          <motion.span
            key={i}
            initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{
              delay: 0.08 + i * 0.055,
              duration: 0.65,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="inline-block"
          >
            {ch}
          </motion.span>
        ))}

        {/* Фирменная бордовая точка с лёгким падением и эхом */}
        <span className="relative inline-block">
          <motion.span
            aria-hidden
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: [0.5, 2.6], opacity: [0, 0.45, 0] }}
            transition={{ delay: 0.78, duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute bottom-[4px] left-[2px] size-[12px] rounded-full border border-[#800020]"
          />
          <motion.span
            initial={{ opacity: 0, y: -18, scale: 0.2 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              delay: 0.62,
              type: "spring",
              stiffness: 420,
              damping: 20,
              mass: 0.8,
            }}
            className="inline-block text-[#800020]"
          >
            .
          </motion.span>
        </span>
      </motion.div>
    </motion.div>
  );
}
