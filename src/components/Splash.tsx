import { motion } from "motion/react";
import { useEffect } from "react";
import { promos } from "@/data/promos";
import { sized } from "@/data/images";

/** Заставка: мозаика фото собирается в логотип и раскрывается. */
export function Splash({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2300);
    return () => clearTimeout(t);
  }, [onDone]);
  const tiles = promos.filter((p) => p.hot).slice(0, 9);
  const word = "Hostess".split("");
  return (
    <motion.div
      className="absolute inset-0 z-[300] grid place-items-center overflow-hidden bg-white"
      exit={{ opacity: 0, scale: 1.08, filter: "blur(10px)" }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      onClick={onDone}
    >
      <div className="absolute inset-0 grid grid-cols-3 gap-1.5 p-1.5 opacity-90">
        {tiles.map((p, i) => (
          <motion.img
            key={p.id}
            src={sized(p.photo, 300, 420)}
            alt=""
            className="size-full rounded-[18px] object-cover"
            initial={{ opacity: 0, scale: 0.6, rotate: (i % 3) * 6 - 6, y: 40 }}
            animate={{ opacity: [0, 1, 1, 0], scale: [0.6, 1, 1, 0.9], rotate: 0, y: 0 }}
            transition={{ duration: 1.9, times: [0, 0.3, 0.7, 1], delay: i * 0.045, ease: [0.22, 1, 0.36, 1] }}
          />
        ))}
      </div>
      <motion.div
        className="absolute inset-0 bg-white"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0, 0.85, 1] }}
        transition={{ duration: 1.8, times: [0, 0.4, 0.75, 1] }}
      />
      <div className="relative flex flex-col items-center">
        <div className="flex overflow-hidden text-[54px] font-bold tracking-[-0.045em]">
          {word.map((ch, i) => (
            <motion.span
              key={i}
              initial={{ y: "110%", rotate: 8 }}
              animate={{ y: 0, rotate: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.75 + i * 0.05 }}
            >
              {ch}
            </motion.span>
          ))}
          <motion.span
            className="text-hot"
            initial={{ scale: 0 }}
            animate={{ scale: [0, 1.6, 1] }}
            transition={{ delay: 1.2, duration: 0.5 }}
          >
            .
          </motion.span>
        </div>
        <motion.div
          className="mt-1 text-[14px] font-medium text-ink-3"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.3 }}
        >
          Акции и места Астаны
        </motion.div>
      </div>
    </motion.div>
  );
}
