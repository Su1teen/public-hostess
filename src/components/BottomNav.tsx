import { motion } from "motion/react";
import { Compass, Map, UserRound, Wallet } from "lucide-react";
import { useNavigate } from "react-router";
import { userStore } from "@/lib/store";
import { cx, haptic } from "@/lib/utils";
import { AiMark, ICON_STROKE, spring } from "./ui";

const tabs = [
  { path: "/", label: "Лента", Icon: Compass },
  { path: "/map", label: "Карта", Icon: Map },
  { path: "ai", label: "ИИ", Icon: null },
  { path: "/saved", label: "Кошелёк", Icon: Wallet },
  { path: "/profile", label: "Профиль", Icon: UserRound },
] as const;

/**
 * Apple iOS 26 Liquid Glass Bottom Navigation:
 * — математически концентрические радиусы: внешняя капсула h-[64px] rounded-[32px] p-[5px],
 *   внутренняя линза активного таба inset-0 rounded-[27px] (32 - 5 = 27px — идеальная дуга на краях!);
 * — стеклянная линза с верхним бликом и пружинным полётом (layoutId) + мягкий lift иконки.
 */
export function BottomNav({
  active,
  hidden = false,
  onOpenAi,
}: {
  active: string;
  hidden?: boolean;
  onOpenAi: () => void;
}) {
  const navigate = useNavigate();
  const badgeCount = userStore.use(
    (s) =>
      s.reservedDrops.length +
      s.bookedEvents.length +
      s.bookings.filter((b) => b.status === "link_sent" || b.status === "confirmed").length,
  );

  return (
    <nav
      aria-label="Навигация"
      aria-hidden={hidden}
      className={cx(
        "pointer-events-none absolute inset-x-0 bottom-0 z-50 flex justify-center px-4 transition-[transform,opacity] duration-300 ease-[var(--ease-out-quint)]",
        hidden && "translate-y-[116px] opacity-0",
      )}
      style={{ paddingBottom: "calc(var(--sab) + 10px)" }}
    >
      <div className="pointer-events-auto relative flex h-[var(--nav-h)] w-full max-w-[392px] items-center gap-1 rounded-[32px] p-[5px]">
        {/* Изолированный слой стекла без transform/детей — не ломает backdrop-filter в iOS Safari и Android Chrome */}
        <div
          aria-hidden
          className="liquid-glass-nav pointer-events-none absolute inset-0 rounded-[32px]"
        />
        {tabs.map((t) => {
          if (t.path === "ai")
            return (
              <motion.button
                key="ai"
                type="button"
                aria-label="Спросить ИИ-консьержа"
                whileTap={{ scale: 0.88 }}
                whileHover={{ scale: 1.04 }}
                transition={spring.snappy}
                onClick={() => {
                  haptic(10);
                  onOpenAi();
                }}
                className="relative z-10 mx-0.5 grid size-[50px] shrink-0 place-items-center rounded-full bg-ink text-white shadow-[0_10px_24px_-8px_rgb(18_19_22/0.7),inset_0_1px_0.5px_rgb(255_255_255/0.28),0_0_0_1px_rgb(255_255_255/0.12)]"
              >
                <AiMark size={22} tone="dark" />
              </motion.button>
            );

          const on = active === t.path;
          const Icon = t.Icon!;
          return (
            <motion.button
              key={t.path}
              type="button"
              whileTap={{ scale: 0.93 }}
              transition={spring.snappy}
              onClick={() => {
                if (!on) haptic(6);
                navigate(t.path);
              }}
              aria-current={on ? "page" : undefined}
              className={cx(
                "relative z-10 flex h-full flex-1 flex-col items-center justify-center gap-0.5 rounded-[27px] transition-colors duration-200",
                on ? "text-ink" : "text-ink-2/75",
              )}
            >
              {on && (
                <motion.span
                  layoutId="nav-pill"
                  className="liquid-glass-lens absolute inset-0 rounded-[27px]"
                  transition={{ type: "spring", stiffness: 420, damping: 32, mass: 0.85 }}
                />
              )}
              <motion.span
                className="relative"
                animate={{ y: on ? -1 : 0, scale: on ? 1.04 : 1 }}
                transition={spring.snappy}
              >
                <Icon className="size-[20px]" strokeWidth={on ? 2.15 : ICON_STROKE} />
                {t.path === "/saved" && badgeCount > 0 && (
                  <motion.span
                    key={badgeCount}
                    initial={{ scale: 1.35 }}
                    animate={{ scale: 1 }}
                    transition={spring.snappy}
                    className="absolute -right-2.5 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-[#d97706] px-1 text-[9.5px] font-semibold text-white ring-1 ring-white t-num"
                  >
                    {badgeCount}
                  </motion.span>
                )}
              </motion.span>
              <span className={cx("relative text-[10px] leading-none tracking-[-0.005em]", on ? "font-semibold" : "font-medium")}>
                {t.label}
              </span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
}
