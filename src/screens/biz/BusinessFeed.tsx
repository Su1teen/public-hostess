import { AnimatePresence, motion } from "motion/react";
import { ArrowLeftRight, CalendarClock, Check, ChevronDown, X } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { venueById, venues } from "@/data/venues";
import { Feed } from "@/screens/Feed";
import { AppPortal, ICON_STROKE, VenueAvatar, spring, toast } from "@/components/ui";
import { actions, userStore } from "@/lib/store";
import { applyVenueOverride, bizActions, businessStore } from "@/lib/businessStore";
import { cx, haptic } from "@/lib/utils";

const QUICK_DEMO_VENUES = ["pech", "panorama-18", "qazaq-republic", "nike-mega", "adidas-keruen", "orangery", "sky-360"];

/**
 * Главная вкладка бизнеса (/biz) — живая лента города
 * с компактной верхней полосой бизнеса (переключение аккаунта, быстрый вход в очередь/брони и кнопка «Гость»).
 */
export function BusinessFeed({ onOpenAi }: { onOpenAi?: (query?: string) => void }) {
  const navigate = useNavigate();
  const activeVenueId = businessStore.use((s) => s.activeVenueId);
  const overrides = businessStore.use((s) => s.overrides);
  const allBookings = userStore.use((s) => s.bookings);
  const [switcherOpen, setSwitcherOpen] = useState(false);

  const rawVenue = venueById[activeVenueId] ?? venues[0];
  const venue = applyVenueOverride(rawVenue, overrides);
  const pendingBookings = allBookings.filter((b) => b.venueId === venue.id && b.status === "whatsapp_sent").length;

  return (
    <div className="flex h-full flex-col bg-canvas">
      {/* Компактная полоса режима «Бизнес» над лентой */}
      <div className="z-30 shrink-0 border-b border-line bg-surface/95 px-4 pb-2.5 backdrop-blur-md pt-safe">
        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              haptic(6);
              setSwitcherOpen(true);
            }}
            className="press flex min-w-0 items-center gap-2 text-left"
          >
            <VenueAvatar venue={venue} size={30} ring />
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <span className="truncate text-[14px] font-semibold tracking-[-0.015em] text-ink">{venue.name}</span>
                <ChevronDown className="size-3.5 shrink-0 text-ink-3" strokeWidth={2} />
              </div>
              <div className="text-[10.5px] font-semibold text-[#800020]">Режим бизнеса</div>
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                haptic(6);
                navigate("/biz/creatives?view=queue");
              }}
              className={cx(
                "press inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[11.5px] font-semibold",
                pendingBookings > 0 ? "bg-[#f9ebef] text-[#800020]" : "bg-paper text-ink",
              )}
            >
              <CalendarClock className="size-3.5" strokeWidth={ICON_STROKE} />
              <span>Очередь</span>
              {pendingBookings > 0 && (
                <span className="grid size-4 place-items-center rounded-full bg-[#800020] text-[9.5px] font-semibold text-white t-num">
                  {pendingBookings}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                haptic(8);
                actions.setRole("guest");
                navigate("/", { replace: true });
              }}
              className="press inline-flex h-8 items-center gap-1 rounded-full bg-ink px-3 text-[11.5px] font-semibold text-white"
            >
              <ArrowLeftRight className="size-3" strokeWidth={2} />
              Гость
            </button>
          </div>
        </div>
      </div>

      {/* Основная лента города */}
      <div className="min-h-0 flex-1">
        <Feed onOpenAi={onOpenAi} compactTop />
      </div>

      {/* Модалка смены демо-заведения */}
      <AppPortal>
        <AnimatePresence>
          {switcherOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-[120] flex items-end bg-ink/40 backdrop-blur-xs"
              onClick={() => setSwitcherOpen(false)}
            >
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={spring.sheet}
                onClick={(e) => e.stopPropagation()}
                className="w-full rounded-t-[28px] bg-canvas px-5 pb-8 pt-4 shadow-2xl"
              >
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="t-title">Выберите аккаунт бизнеса</h3>
                  <button
                    type="button"
                    onClick={() => setSwitcherOpen(false)}
                    className="press grid size-8 place-items-center rounded-full bg-paper text-ink"
                  >
                    <X className="size-4" />
                  </button>
                </div>
                <div className="max-h-[55vh] space-y-2 overflow-y-auto pb-2">
                  {QUICK_DEMO_VENUES.map((vid) => {
                    const item = venueById[vid];
                    if (!item) return null;
                    const on = item.id === venue.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          haptic(6);
                          bizActions.setActiveVenue(item.id);
                          setSwitcherOpen(false);
                          toast({ title: `Аккаунт: ${item.name}` });
                        }}
                        className={cx(
                          "press flex w-full items-center gap-3 rounded-[18px] p-3 text-left",
                          on ? "bg-ink text-white" : "bg-surface text-ink shadow-[var(--shadow-hairline)]",
                        )}
                      >
                        <VenueAvatar venue={item} size={40} ring />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[14.5px] font-semibold">{item.name}</div>
                          <div className={cx("truncate text-[12px]", on ? "text-white/65" : "text-ink-3")}>
                            {item.cuisine}
                          </div>
                        </div>
                        {on && <Check className="size-4 text-[#e5b95c]" strokeWidth={2.5} />}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </AppPortal>
    </div>
  );
}
