import { motion } from "motion/react";
import { useEffect } from "react";

/** Чистая галерейная заставка: без коллажа и лишней задержки. */
export function Splash({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 1050);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <motion.div
      className="absolute inset-0 z-[300] flex flex-col items-center justify-center bg-canvas"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      onClick={onDone}
    >
      <motion.p
        initial={{ opacity: 0, letterSpacing: "0.46em" }}
        animate={{ opacity: 1, letterSpacing: "0.3em" }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="pl-[0.3em] text-[20px] font-semibold text-ink"
      >
        HOSTESS
      </motion.p>
      <motion.span
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ delay: 0.15, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="mt-3.5 h-px w-9 origin-center bg-ink/25"
      />
      <motion.p
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.28, duration: 0.4 }}
        className="t-micro mt-3"
      >
        Астана · акции и места
      </motion.p>
    </motion.div>
  );
}
