import { AnimatePresence, motion } from "motion/react";
import { BellRing, Sparkles } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { promoById } from "@/data/promos";
import { venueById } from "@/data/venues";
import { emoji3d } from "@/data/meta";
import { PromoTile } from "@/components/PromoCard";
import { Img, SubscribeButton, VenueAvatar, spring, useOpen } from "@/components/ui";
import { userStore } from "@/lib/store";
import { cx, timeAgo } from "@/lib/utils";

const TABS = [
  { id: "promos", label: "Акции" },
  { id: "venues", label: "Места" },
  { id: "subs", label: "Подписки" },
  { id: "ai", label: "Подборки" },
] as const;

export function Saved() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("promos");
  const s = userStore.use();
  const navigate = useNavigate();
  const open = useOpen();
  const counts = { promos: s.savedPromos.length, venues: s.favVenues.length, subs: s.subscriptions.length, ai: s.aiCollections.length };

  return (
    <div className="scroll-y no-scrollbar h-full pb-nav">
      <div className="px-4 pt-safe">
        <h1 className="t-display mt-3">Моё</h1>
        <p className="t-caption mt-1">Сохранённое, избранное и подписки</p>
      </div>

      <div className="sticky top-0 z-10 bg-white/90 px-4 py-3 backdrop-blur-xl">
        <div className="relative flex rounded-[16px] bg-stone p-1">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={cx("relative flex-1 rounded-[12px] py-2 text-[13.5px] font-semibold", tab === t.id ? "text-ink" : "text-ink-3")}>
              {tab === t.id && <motion.span layoutId="saved-seg" transition={spring.base} className="absolute inset-0 rounded-[12px] bg-white shadow-[var(--shadow-soft)]" />}
              <span className="relative">
                {t.label}
                {counts[t.id] > 0 && <span className="ml-1 text-ink-3 t-num">{counts[t.id]}</span>}
              </span>
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }} className="px-4 pt-2">
          {tab === "promos" &&
            (s.savedPromos.length ? (
              <div className="columns-2 gap-3">
                {s.savedPromos.map((id, i) => promoById[id] && <PromoTile key={id} promo={promoById[id]} tall={i % 3 === 0} />)}
              </div>
            ) : (
              <Empty icon={emoji3d("Bookmark", "bookmark")} title="Здесь будут сохранённые акции" text="Нажмите на закладку или дважды на фото в ленте" cta="Открыть ленту" onCta={() => navigate("/")} />
            ))}

          {tab === "venues" &&
            (s.favVenues.length ? (
              <div className="grid grid-cols-2 gap-3">
                {s.favVenues.map((id) => {
                  const v = venueById[id];
                  return (
                    <button key={id} onClick={(e) => open.venue(v, e.currentTarget)} className="press text-left">
                      <Img src={v.photos[0]} w={400} h={480} className="aspect-[4/4.6] w-full rounded-[20px] object-cover" />
                      <div className="mt-2 text-[15px] font-semibold">{v.name}</div>
                      <div className="truncate text-[12.5px] text-ink-3">{v.cuisine}</div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <Empty icon={emoji3d("Red heart", "red_heart")} title="Пока нет избранных мест" text="Нажмите «Избранное» на странице заведения" cta="Найти на карте" onCta={() => navigate("/map")} />
            ))}

          {tab === "subs" &&
            (s.subscriptions.length ? (
              <div className="space-y-2">
                <div className="mb-3 flex items-center gap-2 rounded-[16px] bg-accent-soft p-3 text-[13.5px] text-accent">
                  <BellRing className="size-[18px] shrink-0" /> Пришлём уведомление, когда у этих мест появится новая акция
                </div>
                {s.subscriptions.map((id) => {
                  const v = venueById[id];
                  return (
                    <div key={id} className="flex items-center gap-3 rounded-[18px] p-1.5">
                      <button onClick={(e) => open.venue(v, e.currentTarget)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                        <VenueAvatar venue={v} size={48} ring />
                        <span className="min-w-0">
                          <span className="block truncate text-[15px] font-semibold">{v.name}</span>
                          <span className="block truncate text-[12.5px] text-ink-3">{v.cuisine}</span>
                        </span>
                      </button>
                      <SubscribeButton venue={v} compact />
                    </div>
                  );
                })}
              </div>
            ) : (
              <Empty icon={emoji3d("Bell", "bell")} title="Подпишитесь на любимые места" text="И первыми узнавайте о новых скидках" cta="Смотреть места" onCta={() => navigate("/map")} />
            ))}

          {tab === "ai" &&
            (s.aiCollections.length ? (
              <div className="space-y-3">
                {s.aiCollections.map((c) => (
                  <div key={c.id} className="rounded-[22px] bg-paper p-4">
                    <div className="flex items-center gap-2 text-[12px] text-ink-3">
                      <Sparkles className="size-3.5 text-accent" /> Подборка ИИ · {timeAgo(c.at)}
                    </div>
                    <div className="mt-1 text-[17px] font-semibold leading-snug">«{c.title}»</div>
                    <div className="rail -mx-4 mt-3 gap-2">
                      {c.promoIds.map((id) => {
                        const p = promoById[id];
                        if (!p) return null;
                        return (
                          <button key={id} onClick={(e) => open.promo(p, e.currentTarget)} className="press w-[130px] shrink-0 text-left">
                            <Img src={p.photo} w={260} h={260} className="aspect-square w-full rounded-[14px] object-cover" />
                            <div className="mt-1 truncate text-[12.5px] font-semibold">{venueById[p.venueId].name}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <Empty icon={emoji3d("Crystal ball", "crystal_ball")} title="Спросите ИИ" text="Опишите вечер — ИИ соберёт подборку акций и отметит их на карте" cta="Спросить" onCta={() => navigate("/map?ai=1")} />
            ))}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export function Empty({ icon, title, text, cta, onCta }: { icon: string; title: string; text: string; cta: string; onCta: () => void }) {
  return (
    <div className="flex flex-col items-center px-6 pt-10 text-center">
      <motion.img
        src={icon}
        alt=""
        className="size-28 drop-shadow-[0_18px_24px_rgb(0_0_0/0.18)]"
        initial={{ scale: 0.5, rotate: -10, y: 20 }}
        animate={{ scale: 1, rotate: 0, y: [0, -8, 0] }}
        transition={{ scale: spring.base, rotate: spring.base, y: { duration: 3.2, repeat: Infinity, ease: "easeInOut" } }}
      />
      <div className="t-title mt-5">{title}</div>
      <p className="t-caption mt-2 max-w-[260px]">{text}</p>
      <button onClick={onCta} className="press mt-5 h-12 rounded-[16px] bg-ink px-6 text-[15px] font-semibold text-white">
        {cta}
      </button>
    </div>
  );
}
