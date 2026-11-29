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

export function BottomNav({ active, hidden = false }: { active: string; hidden?: boolean }) {
  const navigate = useNavigate();
  const badgeCount = userStore.use((s) => s.reservedDrops.length + s.bookedEvents.length);

  return (
    <motion.nav
      aria-label="Навигация"
      initial={false}
      animate={{ y: hidden ? 112 : 0, opacity: hidden ? 0 : 1 }}
      transition={spring.base}
      className={cx(
        "pointer-events-none absolute inset-x-0 bottom-0 z-50 flex justify-center px-3.5",
        hidden && "pointer-events-none",
      )}
      style={{ paddingBottom: "calc(var(--sab) + 10px)" }}
    >
      <div className="liquid-glass pointer-events-auto flex h-[var(--nav-h)] w-full max-w-[396px] items-center justify-around rounded-[28px] px-1.5">
        {tabs.map((t) => {
          if (t.path === "ai")
            return (
              <motion.button
                key="ai"
                type="button"
                aria-label="Спросить ИИ-консьержа"
                whileTap={{ scale: 0.9 }}
                transition={spring.snappy}
                onClick={() => {
                  haptic(10);
                  navigate("/map?ai=1");
                }}
                className="relative grid size-[48px] place-items-center rounded-full bg-ink text-white shadow-[0_10px_22px_-8px_rgb(18_19_22/0.65),inset_0_1px_0_rgb(255_255_255/0.22)]"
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
              whileTap={{ scale: 0.92 }}
              transition={spring.snappy}
              onClick={() => {
                if (!on) haptic(6);
                navigate(t.path);
              }}
              aria-current={on ? "page" : undefined}
              className={cx(
                "relative flex h-full w-[66px] flex-col items-center justify-center gap-0.5 transition-colors duration-200",
                on ? "text-ink" : "text-ink-3",
              )}
            >
              {on && (
                <motion.span
                  layoutId="nav-pill"
                  className="absolute inset-x-1 inset-y-1.5 rounded-[20px] bg-ink/[0.065]"
                  transition={spring.base}
                />
              )}
              <span className="relative">
                <Icon className="size-[21px]" strokeWidth={on ? 2.1 : ICON_STROKE} />
                {t.path === "/saved" && badgeCount > 0 && (
                  <motion.span
                    key={badgeCount}
                    initial={{ scale: 1.4 }}
                    animate={{ scale: 1 }}
                    transition={spring.snappy}
                    className="absolute -right-2.5 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-[#d97706] px-1 text-[9.5px] font-semibold text-white t-num"
                  >
                    {badgeCount}
                  </motion.span>
                )}
              </span>
              <span className={cx("relative text-[10px] tracking-[-0.005em]", on ? "font-semibold" : "font-medium")}>
                {t.label}
              </span>
            </motion.button>
          );
        })}
      </div>
    </motion.nav>
  );
}
