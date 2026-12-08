import { motion } from "motion/react";
import { ArrowRight, Building2, Compass } from "lucide-react";
import { HostessWordmark, ICON_STROKE, spring } from "./ui";
import { haptic } from "@/lib/utils";

/**
 * Экран входа: 2 ясных режима — Гость и Бизнес.
 * Чистый Warm Alabaster, фирменный логотип Hostess. с бордовой точкой #800020.
 */
export function RoleGate({ onSelect }: { onSelect: (role: "guest" | "business") => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="absolute inset-0 z-[240] flex flex-col justify-between overflow-hidden bg-canvas px-6 pb-10 pt-safe"
    >
      {/* Деликатное верхнее свечение */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 left-1/2 size-[360px] -translate-x-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgb(128 0 32 / 0.08) 0%, rgb(18 19 22 / 0.025) 48%, transparent 72%)",
        }}
      />

      <div className="relative pt-14">
        <HostessWordmark className="text-[40px]" />
        <p className="mt-3 max-w-[290px] text-[16px] leading-snug text-ink-2 text-pretty">
          Астана в одном касании — выберите, как хотите войти
        </p>
      </div>

      <div className="relative space-y-3.5">
        {/* Кнопка 1: Гость */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.985 }}
          transition={spring.snappy}
          onClick={() => {
            haptic(10);
            onSelect("guest");
          }}
          className="group flex w-full items-center gap-4 rounded-[26px] bg-ink p-5 text-left text-white shadow-[0_22px_44px_-22px_rgb(18_19_22/0.65)]"
        >
          <span className="grid size-13 shrink-0 place-items-center rounded-[18px] bg-white/12 text-white">
            <Compass className="size-6" strokeWidth={ICON_STROKE} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[19px] font-semibold tracking-[-0.02em] text-white">Гость</span>
            <span className="mt-0.5 block text-[13px] leading-snug text-white/68">
              Скидки, вечерние боксы, афиша и карта города
            </span>
          </span>
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/14 text-white transition-transform group-hover:translate-x-0.5">
            <ArrowRight className="size-4" strokeWidth={2.1} />
          </span>
        </motion.button>

        {/* Кнопка 2: Бизнес */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.985 }}
          transition={spring.snappy}
          onClick={() => {
            haptic(10);
            onSelect("business");
          }}
          className="group flex w-full items-center gap-4 rounded-[26px] bg-surface p-5 text-left text-ink shadow-[var(--shadow-float)] ring-1 ring-line"
        >
          <span className="grid size-13 shrink-0 place-items-center rounded-[18px] bg-[#f9ebef] text-[#800020]">
            <Building2 className="size-6" strokeWidth={ICON_STROKE} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[19px] font-semibold tracking-[-0.02em] text-ink">Бизнес</span>
            <span className="mt-0.5 block text-[13px] leading-snug text-ink-2">
              Креативы, очередь постов, аналитика, брони и ИИ
            </span>
          </span>
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-paper text-ink transition-transform group-hover:translate-x-0.5">
            <ArrowRight className="size-4" strokeWidth={2.1} />
          </span>
        </motion.button>

        <p className="pt-2 text-center text-[12px] text-ink-3">
          Переключиться между режимами можно в любой момент в профиле
        </p>
      </div>
    </motion.div>
  );
}
