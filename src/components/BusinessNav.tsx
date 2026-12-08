import { motion } from "motion/react";
import { BarChart3, Compass, Palette, Store } from "lucide-react";
import { useNavigate } from "react-router";
import { userStore } from "@/lib/store";
import { businessStore } from "@/lib/businessStore";
import { cx, haptic } from "@/lib/utils";
import { AiMark, ICON_STROKE, spring } from "./ui";

const bizTabs = [
  { path: "/biz", label: "Лента", Icon: Compass },
  { path: "/biz/creatives", label: "Креативы", Icon: Palette },
  { path: "ai", label: "ИИ", Icon: null },
  { path: "/biz/analytics", label: "Аналитика", Icon: BarChart3 },
  { path: "/biz/profile", label: "Профиль", Icon: Store },
] as const;

/**
 * Нижняя Liquid Glass навигация для режима Бизнеса:
 * — вместо Карты → Креативы;
 * — в центре → ИИ-аналитик из Studio;
 * — вместо Кошелька → Аналитика;
 * — справа → Редактируемый профиль заведения + детальная аналитика.
 */
export function BusinessNav({
  active,
  onOpenAi,
}: {
  active: string;
  onOpenAi: () => void;
}) {
  const navigate = useNavigate();
  const activeVenueId = businessStore.use((s) => s.activeVenueId);
  const pendingBookings = userStore.use(
    (s) => s.bookings.filter((b) => b.venueId === activeVenueId && b.status === "whatsapp_sent").length,
  );

  return (
    <nav
      aria-label="Навигация бизнеса"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-50 flex justify-center px-4"
      style={{ paddingBottom: "calc(var(--sab) + 10px)" }}
    >
      <div className="pointer-events-auto relative flex h-[var(--nav-h)] w-full max-w-[392px] items-center gap-1 rounded-[32px] p-[5px]">
        <div aria-hidden className="liquid-glass-nav pointer-events-none absolute inset-0 rounded-[32px]" />
        {bizTabs.map((t) => {
          if (t.path === "ai")
            return (
              <motion.button
                key="biz-ai"
                type="button"
                aria-label="ИИ-аналитик бизнеса"
                whileTap={{ scale: 0.88 }}
                whileHover={{ scale: 1.04 }}
                transition={spring.snappy}
                onClick={() => {
                  haptic(10);
                  onOpenAi();
                }}
                className="relative z-10 mx-0.5 grid size-[50px] shrink-0 place-items-center rounded-full bg-[#800020] text-white shadow-[0_10px_24px_-8px_rgb(128_0_32/0.7),inset_0_1px_0.5px_rgb(255_255_255/0.28),0_0_0_1px_rgb(255_255_255/0.12)]"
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
                  layoutId="biz-nav-pill"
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
                {t.path === "/biz/creatives" && pendingBookings > 0 && (
                  <span className="absolute -right-2 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-[#800020] px-1 text-[9.5px] font-semibold text-white ring-1 ring-white t-num">
                    {pendingBookings}
                  </span>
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
