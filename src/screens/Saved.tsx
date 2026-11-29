import { AnimatePresence, motion } from "motion/react";
import { Bell, BellRing, Bookmark, Sparkles } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { promoById } from "@/data/promos";
import { venueById } from "@/data/venues";
import { dropById } from "@/data/experiences";
import type { EveningDrop } from "@/data/types";
import { PromoTile } from "@/components/PromoCard";
import { WalletStack } from "@/components/WalletStack";
import { DropSheet } from "@/components/EveningDrops";
import {
  ICON_STROKE,
  Img,
  ProgressiveBlur,
  SubscribeButton,
  VenueAvatar,
  spring,
  useOpen,
} from "@/components/ui";
import { userStore } from "@/lib/store";
import { cx, haptic, timeAgo } from "@/lib/utils";

/**
 * 3 спокойных таба вместо 5 тесных:
 * «Кошелёк» (статус, активные дропы/билеты, Passbook-стопка)
 * «Сохранённые» (акции, избранные места, подборки ИИ)
 * «Подписки» (уведомления о новых дропах и скидках)
 */
const TABS = [
  { id: "wallet", label: "Кошелёк" },
  { id: "saved", label: "Сохранённые" },
  { id: "subs", label: "Подписки" },
] as const;

export function Saved() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("wallet");
  const [activeDrop, setActiveDrop] = useState<EveningDrop | null>(null);
  const s = userStore.use();
  const navigate = useNavigate();
  const open = useOpen();

  const savedTotal = s.savedPromos.length + s.favVenues.length + s.aiCollections.length;
  const counts = {
    wallet: s.reservedDrops.length + s.bookedEvents.length,
    saved: savedTotal,
    subs: s.subscriptions.length,
  };

  return (
    <div className="relative h-full bg-canvas">
      <div className="scroll-y no-scrollbar h-full bg-canvas pb-nav">
        <div className="px-5 pt-safe">
          <h1 className="t-display mt-3">Кошелёк</h1>
        </div>

        <div className="sticky top-0 z-10 px-5 py-3.5">
          <ProgressiveBlur edge="top" height={64} tint="#faf9f6" />
          <div className="relative flex rounded-[16px] bg-stone/90 p-1 backdrop-blur-md">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  haptic(5);
                  setTab(t.id);
                }}
                className={cx(
                  "relative flex-1 rounded-[12px] py-2 text-[13px] font-semibold transition-colors",
                  tab === t.id ? "text-ink" : "text-ink-3",
                )}
              >
                {tab === t.id && (
                  <motion.span
                    layoutId="saved-seg"
                    transition={spring.base}
                    className="absolute inset-0 rounded-[12px] bg-surface shadow-[var(--shadow-soft)]"
                  />
                )}
                <span className="relative whitespace-nowrap">
                  {t.label}
                  {counts[t.id] > 0 && <span className="ml-1 text-ink-3 t-num">{counts[t.id]}</span>}
                </span>
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="px-5 pt-2"
          >
            {tab === "wallet" && (
              <WalletStack onOpenDrop={(id) => dropById[id] && setActiveDrop(dropById[id])} />
            )}

            {tab === "saved" &&
              (savedTotal > 0 ? (
                <div className="space-y-8">
                  {s.savedPromos.length > 0 && (
                    <section>
                      <h2 className="t-title mb-3">Акции</h2>
                      <div className="columns-2 gap-3">
                        {s.savedPromos.map(
                          (id, i) => promoById[id] && <PromoTile key={id} promo={promoById[id]} tall={i % 3 === 0} />,
                        )}
                      </div>
                    </section>
                  )}

                  {s.favVenues.length > 0 && (
                    <section>
                      <h2 className="t-title mb-3">Избранные места</h2>
                      <div className="grid grid-cols-2 gap-3">
                        {s.favVenues.map((id) => {
                          const v = venueById[id];
                          if (!v) return null;
                          return (
                            <button key={id} type="button" onClick={() => open.venue(v)} className="press text-left">
                              <Img
                                src={v.photos[0]}
                                w={400}
                                h={460}
                                className="aspect-[4/4.5] w-full rounded-[20px] object-cover shadow-[var(--shadow-hairline)]"
                              />
                              <div className="mt-2 truncate text-[14.5px] font-semibold tracking-[-0.012em]">{v.name}</div>
                              <div className="truncate text-[12px] text-ink-3">{v.cuisine}</div>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {s.aiCollections.length > 0 && (
                    <section>
                      <h2 className="t-title mb-3">Подборки ИИ</h2>
                      <div className="space-y-3">
                        {s.aiCollections.map((c) => (
                          <div key={c.id} className="rounded-[22px] bg-surface p-4 shadow-[var(--shadow-soft)]">
                            <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-ink-3">
                              <Sparkles className="size-3.5 text-accent" /> {timeAgo(c.at)}
                            </div>
                            <div className="mt-1 text-[16px] font-semibold leading-snug tracking-[-0.015em]">
                              «{c.title}»
                            </div>
                            <div className="rail -mx-4 mt-3 gap-2.5 px-4">
                              {c.promoIds.map((id) => {
                                const p = promoById[id];
                                if (!p) return null;
                                return (
                                  <button
                                    key={id}
                                    type="button"
                                    onClick={() => open.promo(p)}
                                    className="press w-[124px] shrink-0 text-left"
                                  >
                                    <Img src={p.photo} w={248} h={248} className="aspect-square w-full rounded-[14px] object-cover" />
                                    <div className="mt-1.5 truncate text-[12px] font-semibold">{venueById[p.venueId].name}</div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              ) : (
                <Empty
                  icon={<Bookmark className="size-6" strokeWidth={ICON_STROKE} />}
                  title="Здесь будут ваши сохранения"
                  text="Сохраняйте акции, любимые места и маршруты ИИ — всё соберётся в одном месте"
                  cta="Открыть ленту"
                  onCta={() => navigate("/")}
                />
              ))}

            {tab === "subs" &&
              (s.subscriptions.length ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2.5 rounded-[18px] bg-accent-soft p-3.5 text-[13px] text-accent">
                    <BellRing className="size-4 shrink-0" strokeWidth={ICON_STROKE} />
                    <span>Пришлём уведомление о новых вечерних боксах и скидках этих мест</span>
                  </div>
                  <div className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface shadow-[var(--shadow-hairline)]">
                    {s.subscriptions.map((id) => {
                      const v = venueById[id];
                      if (!v) return null;
                      return (
                        <div key={id} className="flex items-center gap-3 p-3">
                          <button
                            type="button"
                            onClick={() => open.venue(v)}
                            className="flex min-w-0 flex-1 items-center gap-3 text-left"
                          >
                            <VenueAvatar venue={v} size={42} ring />
                            <span className="min-w-0">
                              <span className="block truncate text-[14.5px] font-semibold">{v.name}</span>
                              <span className="block truncate text-[12px] text-ink-3">{v.cuisine}</span>
                            </span>
                          </button>
                          <SubscribeButton venue={v} compact />
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <Empty
                  icon={<Bell className="size-6" strokeWidth={ICON_STROKE} />}
                  title="Подпишитесь на любимые места"
                  text="Первыми узнавайте о вечерних дропах и новых скидках"
                  cta="Смотреть на карте"
                  onCta={() => navigate("/map")}
                />
              ))}
          </motion.div>
        </AnimatePresence>
      </div>

      <DropSheet drop={activeDrop} onClose={() => setActiveDrop(null)} />
    </div>
  );
}

export function Empty({
  icon,
  title,
  text,
  cta,
  onCta,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  cta: string;
  onCta: () => void;
}) {
  return (
    <div className="flex flex-col items-center px-6 pt-12 text-center">
      <span className="grid size-16 place-items-center rounded-[22px] bg-surface text-ink shadow-[var(--shadow-soft)]">
        {icon}
      </span>
      <div className="t-title mt-5">{title}</div>
      <p className="t-caption mt-2 max-w-[260px]">{text}</p>
      <button
        type="button"
        onClick={onCta}
        className="press mt-5 h-11 rounded-full bg-ink px-6 text-[14px] font-semibold text-white"
      >
        {cta}
      </button>
    </div>
  );
}
