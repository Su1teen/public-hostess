import { AnimatePresence, motion } from "motion/react";
import { BellRing, Bookmark, Heart, Sparkles } from "lucide-react";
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
  FollowBell,
  ICON_STROKE,
  Img,
  ProgressiveBlur,
  SubscribeButton,
  VenueAvatar,
  spring,
  useOpen,
} from "@/components/ui";
import { liveFollowersCount, userStore } from "@/lib/store";
import { canBook, compact, cx, haptic, timeAgo } from "@/lib/utils";
import { REMIND_WITHIN_DAYS, daysToEnd } from "@/lib/reminders";

/**
 * 2 кристально понятных раздела:
 * «Билеты и карты» (статус, активные боксы/билеты на сегодня, карты лояльности)
 * «Сохранённое» (сохранённые акции, места с уведомлениями и подборки ИИ)
 */
const TABS = [
  { id: "wallet", label: "Билеты и карты" },
  { id: "saved", label: "Лайки и подписки" },
] as const;

export function Saved() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("wallet");
  const [activeDrop, setActiveDrop] = useState<EveningDrop | null>(null);
  const s = userStore.use();
  const navigate = useNavigate();
  const open = useOpen();

  const savedVenueIds = [...s.subscriptions].sort((a, b) => (s.followedAt[b] ?? 0) - (s.followedAt[a] ?? 0));
  const likedPromos = s.savedPromos
    .map((id) => promoById[id])
    .filter(Boolean)
    .sort((a, b) => a.validUntil.localeCompare(b.validUntil));
  const endingSoon = likedPromos.filter((p) => daysToEnd(p.validUntil) <= REMIND_WITHIN_DAYS);
  const savedTotal = s.savedPromos.length + savedVenueIds.length + s.aiCollections.length;
  const counts = {
    wallet: s.reservedDrops.length + s.bookedEvents.length,
    saved: savedTotal,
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
                  {counts[t.id] > 0 && <span className="ml-1.5 text-ink-3 t-num">{counts[t.id]}</span>}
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
                  {endingSoon.length > 0 && (
                    <section>
                      <div className="mb-3 flex items-baseline justify-between">
                        <h2 className="t-title">Скоро закончатся</h2>
                        <span className="inline-flex items-center gap-1 text-[12px] text-ink-3">
                          <BellRing className="size-3.5" strokeWidth={ICON_STROKE} /> напомним пушем
                        </span>
                      </div>
                      <div className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface shadow-[var(--shadow-hairline)]">
                        {endingSoon.map((p) => {
                          const v = venueById[p.venueId];
                          const d = daysToEnd(p.validUntil);
                          return (
                            <div key={p.id} className="flex items-center gap-3 p-3">
                              <button
                                type="button"
                                onClick={() => open.promo(p)}
                                className="flex min-w-0 flex-1 items-center gap-3 text-left"
                              >
                                <Img src={p.photo} w={112} h={112} className="size-14 shrink-0 rounded-[14px] object-cover" />
                                <span className="min-w-0">
                                  <span className="block truncate text-[14px] font-semibold">{p.title}</span>
                                  <span className="mt-0.5 flex items-center gap-1.5 text-[12px] text-ink-3">
                                    <span className="truncate">{v?.name}</span>
                                    <span
                                      className={cx(
                                        "shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold t-num",
                                        d === 0 ? "bg-[#fde2e7] text-[#b4123c]" : "bg-[#fef3c7] text-[#92400e]",
                                      )}
                                    >
                                      {d === 0 ? "Последний день" : `Ещё ${d} дн.`}
                                    </span>
                                  </span>
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  haptic(8);
                                  if (v && canBook(v)) navigate(`/venue/${v.id}?book=1`);
                                  else open.promo(p);
                                }}
                                className="press h-8 shrink-0 rounded-full bg-ink px-3 text-[12px] font-semibold text-white"
                              >
                                {v && canBook(v) ? "Забронировать" : "Купон"}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {likedPromos.length > 0 && (
                    <section>
                      <div className="mb-3 flex items-baseline justify-between">
                        <h2 className="t-title flex items-center gap-1.5">
                          <Heart className="size-[18px] fill-[#c81d4e] text-[#c81d4e]" strokeWidth={0} />
                          Нравится
                        </h2>
                        <span className="text-[12px] text-ink-3 t-num">{likedPromos.length} · по сроку</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        {likedPromos.map((p) => (
                          <PromoTile key={p.id} promo={p} />
                        ))}
                      </div>
                    </section>
                  )}

                  {savedVenueIds.length > 0 && (
                    <section>
                      <div className="mb-3 flex items-baseline justify-between">
                        <h2 className="t-title">Подписки · {savedVenueIds.length}</h2>
                        <span className="text-[12px] text-ink-3">их акции выше в ленте</span>
                      </div>
                      <div className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface shadow-[var(--shadow-hairline)]">
                        {savedVenueIds.map((id) => {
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
                                  <span className="block truncate text-[12px] text-ink-3 t-num">
                                    {compact(liveFollowersCount(v, s.subscriptions))} подписчиков · {v.cuisine}
                                  </span>
                                </span>
                              </button>
                              <FollowBell venue={v} className="size-8 rounded-full" />
                              <SubscribeButton venue={v} compact />
                            </div>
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
                  title="Пока нет лайков и подписок"
                  text="Ставьте ♥ акциям (двойной тап по фото) и «+» заведениям — всё соберётся здесь, а о скором окончании акций мы напомним"
                  cta="Открыть ленту"
                  onCta={() => navigate("/")}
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
