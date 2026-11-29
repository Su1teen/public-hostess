import { motion } from "motion/react";
import { Bookmark, Map, Newspaper, UserRound } from "lucide-react";
import { useNavigate } from "react-router";
import { userStore } from "@/lib/store";
import { cx, haptic } from "@/lib/utils";
import { spring } from "./ui";

const tabs = [
  { path: "/", label: "Лента", Icon: Newspaper },
  { path: "/map", label: "Карта", Icon: Map },
  { path: "ai", label: "ИИ", Icon: null },
  { path: "/saved", label: "Моё", Icon: Bookmark },
  { path: "/profile", label: "Профиль", Icon: UserRound },
] as const;

export function BottomNav({ active }: { active: string }) {
  const navigate = useNavigate();
  const saved = userStore.use((s) => s.savedPromos.length);
  return (
    <nav className="pointer-events-none absolute inset-x-0 bottom-0 z-50 flex justify-center px-3" style={{ paddingBottom: "calc(var(--sab) + 10px)" }}>
      <div className="frost pointer-events-auto flex h-[var(--nav-h)] w-full max-w-[420px] items-center justify-around rounded-[26px] px-1.5 shadow-[var(--shadow-float)]">
        {tabs.map((t) => {
          if (t.path === "ai")
            return (
              <button
                key="ai"
                aria-label="Спросить ИИ"
                onClick={() => {
                  haptic(10);
                  navigate("/map?ai=1");
                }}
                className="press relative -mt-1 grid size-[52px] place-items-center"
              >
                {/* чёрный «камень» с металлической жемчужиной — ИИ без радуги */}
                <span className="absolute inset-0 rounded-full bg-ink shadow-[0_12px_24px_-10px_rgb(17_18_20/0.75)]" />
                <span className="absolute inset-[3px] rounded-full border border-white/10" />
                <span className="ai-orb relative size-[24px]" />
              </button>
            );
          const on = active === t.path;
          const Icon = t.Icon!;
          return (
            <button
              key={t.path}
              onClick={() => {
                haptic(6);
                navigate(t.path);
              }}
              className={cx("press relative flex h-full w-[64px] flex-col items-center justify-center gap-0.5", on ? "text-ink" : "text-ink-3")}
            >
              {on && <motion.span layoutId="nav-pill" className="absolute inset-x-1 inset-y-1.5 rounded-[18px] bg-ink/[0.06]" transition={spring.base} />}
              <span className="relative">
                <Icon className="size-[22px]" strokeWidth={on ? 2.2 : 1.8} />
                {t.path === "/saved" && saved > 0 && (
                  <motion.span key={saved} initial={{ scale: 1.6 }} animate={{ scale: 1 }} className="absolute -right-2 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-hot px-1 text-[9.5px] font-bold text-white">
                    {saved}
                  </motion.span>
                )}
              </span>
              <span className="relative text-[10.5px] font-semibold">{t.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
