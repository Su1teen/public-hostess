import { AnimatePresence, motion } from "motion/react";
import { Bell, ChevronRight, LayoutGrid, Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { promos } from "@/data/promos";
import { venueById } from "@/data/venues";
import { categories, collections, moodMeta } from "@/data/meta";
import { eveningDrops, timeYieldOffers } from "@/data/experiences";
import type { CategoryId, EveningDrop, Promo } from "@/data/types";
import { PromoCard } from "@/components/PromoCard";
import { StoriesRow } from "@/components/Stories";
import { DropSheet, EveningDropsList } from "@/components/EveningDrops";
import {
  EditorialPosterCard,
  EventsSection,
  NativeStoryCard,
  TimeYieldCard,
} from "@/components/EditorialCards";
import { SearchSheet, type FeedSortMode } from "@/components/SearchSheet";
import {
  CategoryIcon,
  HostessWordmark,
  ICON_STROKE,
  Img,
  ProgressiveBlur,
  SubscribeButton,
  spring,
  useOpen,
} from "@/components/ui";
import { userStore } from "@/lib/store";
import { cx, distanceKm, haptic, plural, quoteText, seededShuffle, tenge } from "@/lib/utils";

type Lens = "today" | "drops" | "events";

type FeedItem =
  | { t: "poster"; promo: Promo; key: string }
  | { t: "promo"; promo: Promo; key: string }
  | { t: "timeyield"; idx: number; key: string }
  | { t: "native"; key: string }
  | { t: "collection"; id: string; key: string }
  | { t: "spotlight"; venueId: string; key: string };

const PAGE_SIZE = 16;

function buildPage(
  page: number,
  mood: string | null,
  category: CategoryId | null,
  sort: FeedSortMode,
): { items: FeedItem[]; total: number; hasMore: boolean } {
  const pool = promos.filter((p) => {
    const v = venueById[p.venueId];
    if (category && v.category !== category) return false;
    if (mood && !p.moods.includes(mood as Promo["moods"][number]) && !v.moods.includes(mood as Promo["moods"][number])) {
      return false;
    }
    return true;
  });

  let ordered: Promo[];
  if (sort === "nearest") {
    ordered = [...pool].sort(
      (a, b) => distanceKm(venueById[a.venueId].coords) - distanceKm(venueById[b.venueId].coords),
    );
  } else if (sort === "discount") {
    ordered = [...pool].sort((a, b) => (b.discount ?? 0) - (a.discount ?? 0));
  } else {
    ordered = seededShuffle(pool, 3 + (mood?.length ?? 0) + (category?.length ?? 0));
  }

  const filtered = Boolean(mood || category || sort !== "recommended");
  const end = Math.min(ordered.length, (page + 1) * PAGE_SIZE);
  const slice = ordered.slice(0, end);
  const items: FeedItem[] = [];

  slice.forEach((promo, i) => {
    if (!filtered && i === 0) return;

    const isPoster = !filtered && i > 0 && i % 7 === 6 && Boolean(promo.hot || (promo.discount ?? 0) >= 30);
    items.push({ t: isPoster ? "poster" : "promo", promo, key: `p-${promo.id}` });

    if (!filtered && i === 3) items.push({ t: "timeyield", idx: 0, key: "ty-0" });
    if (!filtered && i === 6) items.push({ t: "collection", id: collections[0].id, key: "col-0" });
    if (!filtered && i === 9) items.push({ t: "native", key: "native-0" });
    if (!filtered && i === 13) items.push({ t: "timeyield", idx: 1, key: "ty-1" });
    if (!filtered && i === 17) {
      const vs = Object.keys(venueById);
      items.push({ t: "spotlight", venueId: vs[0], key: "spot-0" });
    }
  });
  return { items, total: ordered.length, hasMore: end < ordered.length };
}

const SORT_LABELS: Record<FeedSortMode, string> = {
  recommended: "Рекомендуемые",
  nearest: "Рядом со мной",
  discount: "Больше скидка",
};

export function Feed({ onOpenAi }: { onOpenAi?: (query?: string) => void }) {
  const [params, setParams] = useSearchParams();
  const [lens, setLens] = useState<Lens>(() => {
    const t = params.get("tab");
    return t === "drops" || t === "events" ? t : "today";
  });
  const [mood, setMood] = useState<string | null>(null);
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [sort, setSort] = useState<FeedSortMode>("recommended");
  const [searchOpen, setSearchOpen] = useState(false);
  const [pages, setPages] = useState(1);
  const [activeDrop, setActiveDrop] = useState<EveningDrop | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const unread = userStore.use((s) => s.notifications.filter((n) => !n.read).length);
  const reservedDrops = userStore.use((s) => s.reservedDrops);
  const navigate = useNavigate();

  useEffect(() => {
    const t = params.get("tab");
    if (t === "drops" || t === "events") {
      setLens(t);
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  const heroPromo = useMemo(() => seededShuffle(promos, 3)[0], []);
  const { items, total, hasMore } = useMemo(
    () => buildPage(pages - 1, mood, category, sort),
    [pages, mood, category, sort],
  );
  const filtered = Boolean(mood || category || sort !== "recommended");
  const activeFilterCount = (mood ? 1 : 0) + (sort !== "recommended" ? 1 : 0);

  const dropsLeft = eveningDrops.reduce(
    (sum, d) => sum + Math.max(0, d.leftBoxes - (reservedDrops.some((r) => r.dropId === d.id) ? 1 : 0)),
    0,
  );

  useEffect(() => {
    if (lens !== "today" || !hasMore) return;
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && setPages((p) => p + 1), {
      root: scroller.current,
      rootMargin: "1200px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [lens, hasMore]);

  const switchLens = (next: Lens) => {
    haptic(6);
    setLens(next);
    scroller.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetFilters = () => {
    haptic(6);
    setCategory(null);
    setMood(null);
    setSort("recommended");
    setPages(1);
    scroller.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const LENSES: { id: Lens; label: string; count?: number }[] = [
    { id: "today", label: "Акции" },
    { id: "drops", label: "Боксы", count: dropsLeft },
    { id: "events", label: "Афиша" },
  ];

  return (
    <div className="relative h-full bg-canvas">
      <div ref={scroller} className="scroll-y no-scrollbar h-full bg-canvas pb-nav">
        {/* Ультра-воздушная шапка: Hostess. + круглые иконки Поиск и Уведомления, под ними 3 вкладки */}
        <header className="sticky top-0 z-20">
          <ProgressiveBlur edge="top" height={116} tint="#faf9f6" />
          <div className="relative px-5 pb-2.5 pt-safe">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-baseline gap-2">
                <h1>
                  <HostessWordmark className="text-[25px]" />
                </h1>
                <span className="text-[13px] font-medium text-ink-3">Астана</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    haptic(5);
                    setSearchOpen(true);
                  }}
                  aria-label="Поиск и фильтры"
                  className="press liquid-glass relative grid size-9 place-items-center rounded-full text-ink"
                >
                  <Search className="size-[17px]" strokeWidth={ICON_STROKE} />
                  {activeFilterCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 grid size-4 place-items-center rounded-full bg-ink text-[9.5px] font-semibold text-white t-num">
                      {activeFilterCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/notifications")}
                  aria-label="Уведомления"
                  className="press liquid-glass relative grid size-9 place-items-center rounded-full text-ink"
                >
                  <Bell className="size-[18px]" strokeWidth={ICON_STROKE} />
                  {unread > 0 && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-semibold text-white t-num"
                    >
                      {unread}
                    </motion.span>
                  )}
                </button>
              </div>
            </div>

            {/* 3 ясных раздела города */}
            <div className="mt-3 flex rounded-[16px] bg-stone/90 p-1 backdrop-blur-md">
              {LENSES.map((tab) => {
                const on = lens === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => switchLens(tab.id)}
                    className={cx(
                      "relative flex-1 rounded-[12px] py-2 text-[13px] font-semibold transition-colors duration-150",
                      on ? "text-ink" : "text-ink-3",
                    )}
                  >
                    {on && (
                      <motion.span
                        layoutId="feed-lens"
                        transition={spring.base}
                        className="absolute inset-0 rounded-[12px] bg-surface shadow-[var(--shadow-soft)]"
                      />
                    )}
                    <span className="relative inline-flex items-center justify-center gap-1 whitespace-nowrap">
                      {tab.label}
                      {tab.count !== undefined && (
                        <span className={cx("text-[11px] t-num", on ? "text-[#b45309]" : "text-ink-3")}>
                          {tab.count}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        <AnimatePresence mode="wait">
          {lens === "today" && (
            <motion.div
              key="today"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="pt-1.5"
            >
              {/* 1. Горизонтальная полоса разделов с чистыми векторными иконками (без мелких фото) */}
              <div className="rail gap-2 px-5 pb-4">
                <button
                  type="button"
                  onClick={() => {
                    haptic(5);
                    setCategory(null);
                    setPages(1);
                  }}
                  className={cx(
                    "press inline-flex h-10 shrink-0 snap-start items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold tracking-[-0.01em] transition-colors",
                    !category
                      ? "bg-ink text-white shadow-[0_8px_20px_-10px_rgb(18_19_22/0.75)]"
                      : "bg-surface text-ink shadow-[var(--shadow-hairline)]",
                  )}
                >
                  <LayoutGrid className="size-3.5" strokeWidth={ICON_STROKE} />
                  <span className="whitespace-nowrap">Всё</span>
                </button>
                {categories.map((c) => {
                  const on = category === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        haptic(6);
                        setCategory(on ? null : c.id);
                        setPages(1);
                      }}
                      className={cx(
                        "press inline-flex h-10 shrink-0 snap-start items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold tracking-[-0.01em] transition-colors",
                        on
                          ? "bg-ink text-white shadow-[0_8px_20px_-10px_rgb(18_19_22/0.75)]"
                          : "bg-surface text-ink shadow-[var(--shadow-hairline)]",
                      )}
                    >
                      <CategoryIcon id={c.id} className={cx("size-3.5", on ? "text-white" : "text-ink-2")} />
                      <span className="whitespace-nowrap">{c.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Всегда видимая строка активного фильтра со сбросом */}
              {filtered && (
                <div className="mb-5 flex items-center justify-between gap-2 px-5">
                  <div className="min-w-0">
                    <h2 className="t-title truncate">
                      {category ? categories.find((c) => c.id === category)?.label : "Все разделы"}
                    </h2>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12.5px] text-ink-3 t-num">
                      <span>{plural(total, ["акция", "акции", "акций"])}</span>
                      {mood && <span>· {moodMeta[mood as keyof typeof moodMeta].label}</span>}
                      {sort !== "recommended" && <span>· {SORT_LABELS[sort]}</span>}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="press inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-stone px-3 text-[12.5px] font-semibold text-ink"
                  >
                    Сбросить <X className="size-3.5" strokeWidth={2.2} />
                  </button>
                </div>
              )}

              {/* 2. Главный постер (только без фильтров) */}
              {!filtered && <EditorialPosterCard promo={heroPromo} hero />}

              {/* 3. Явно подписанные истории заведений */}
              {!filtered && (
                <section className="mb-8">
                  <div className="mb-2.5 flex items-baseline justify-between px-5">
                    <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-ink">Новое в заведениях</h2>
                    <span className="text-[12px] text-ink-3">Истории и новинки</span>
                  </div>
                  <StoriesRow />
                </section>
              )}

              {items.length === 0 && (
                <div className="px-5 py-12 text-center">
                  <p className="t-title">В этом сочетании пока пусто</p>
                  <p className="t-caption mt-1.5">Сбросьте один из фильтров, чтобы увидеть все предложения</p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="press mt-4 h-10 rounded-full bg-ink px-5 text-[13px] font-semibold text-white"
                  >
                    Показать всё
                  </button>
                </div>
              )}

              {/* 4. Спокойная структурированная лента */}
              {items.map((it) => {
                if (it.t === "poster") return <EditorialPosterCard key={it.key} promo={it.promo} />;
                if (it.t === "promo") return <PromoCard key={it.key} promo={it.promo} />;
                if (it.t === "timeyield") return <TimeYieldCard key={it.key} offer={timeYieldOffers[it.idx]} />;
                if (it.t === "native") return <NativeStoryCard key={it.key} />;
                if (it.t === "collection") return <CollectionCard key={it.key} id={it.id} />;
                return <Spotlight key={it.key} venueId={it.venueId} />;
              })}

              {hasMore && (
                <div ref={sentinel} className="px-5 pb-6">
                  <div className="skeleton h-[340px] rounded-[24px]" />
                </div>
              )}
            </motion.div>
          )}

          {lens === "drops" && (
            <motion.div
              key="drops"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="pt-3"
            >
              <EveningDropsList onSelectDrop={setActiveDrop} />
            </motion.div>
          )}

          {lens === "events" && (
            <motion.div
              key="events"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="pt-3"
            >
              <EventsSection variant="full" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <DropSheet drop={activeDrop} onClose={() => setActiveDrop(null)} />
      <SearchSheet
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onOpenAi={onOpenAi}
        onOpenDrop={(d) => setActiveDrop(d)}
        selectedMood={mood}
        sort={sort}
        onSelectMood={(m) => {
          setMood(m);
          setPages(1);
        }}
        onSelectSort={(s) => {
          setSort(s);
          setPages(1);
        }}
        onResetFilters={() => {
          setMood(null);
          setSort("recommended");
          setPages(1);
        }}
      />
    </div>
  );
}

/* Подборка: спокойная горизонтальная карусель */
function CollectionCard({ id }: { id: string }) {
  const c = collections.find((x) => x.id === id)!;
  const open = useOpen();
  const list = promos
    .filter((p) => c.moods.some((m) => p.moods.includes(m)) && (!c.maxPrice || p.pricePerPerson <= c.maxPrice))
    .slice(0, 8);

  return (
    <section className="mb-10 bg-paper/80 py-7">
      <div className="px-5 pb-4">
        <h3 className="t-title">{c.title}</h3>
        <div className="t-caption mt-0.5">{c.subtitle}</div>
      </div>
      <div className="rail gap-3 px-5">
        {list.map((p) => {
          const v = venueById[p.venueId];
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => open.promo(p)}
              className="press w-[212px] shrink-0 snap-start text-left"
            >
              <div className="relative overflow-hidden rounded-[20px] bg-stone shadow-[var(--shadow-hairline)]">
                <Img src={p.photo} w={424} h={520} className="aspect-[4/4.8] w-full object-cover" />
                <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-1 text-[12.5px] font-semibold leading-none text-ink shadow-sm t-num">
                  {p.badge}
                </span>
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent p-3 pt-10 text-white">
                  <div className="text-[12px] text-white/75">{v.name}</div>
                  <div className="line-clamp-2 text-[14.5px] font-semibold leading-snug tracking-[-0.012em]">
                    {p.title}
                  </div>
                </div>
              </div>
              <div className="mt-2 text-[13px] font-semibold t-num">
                от {tenge(p.pricePerPerson)} <span className="font-normal text-ink-3">/ чел.</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/* Место недели — чистая галерея без лишней рамки */
function Spotlight({ venueId }: { venueId: string }) {
  const v = venueById[venueId];
  const open = useOpen();

  return (
    <section className="mb-10 px-5">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="t-title">Место недели</h2>
        <span className="text-[12px] text-ink-3">Выбор редакции</span>
      </div>
      <button type="button" onClick={() => open.venue(v)} className="press relative block w-full text-left">
        <div className="grid grid-cols-3 gap-1.5">
          {v.photos.map((ph, i) => (
            <Img
              key={i}
              src={ph}
              w={360}
              h={360}
              className={cx(
                "w-full object-cover",
                i === 0 ? "col-span-2 row-span-2 h-[244px] rounded-[20px]" : "h-[119px] rounded-[15px]",
              )}
            />
          ))}
        </div>
      </button>
      <div className="mt-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="t-title truncate">{v.name}</h3>
            <div className="t-caption mt-0.5 truncate">
              {v.cuisine} · ★ {v.rating}
            </div>
          </div>
          <button
            type="button"
            onClick={() => open.venue(v)}
            aria-label="Открыть заведение"
            className="press grid size-9 shrink-0 place-items-center rounded-full bg-paper text-ink"
          >
            <ChevronRight className="size-4" strokeWidth={2} />
          </button>
        </div>
        <p className="mt-2.5 text-[14px] leading-relaxed text-ink-2 text-pretty">{quoteText(v.why)}</p>
        <div className="mt-3.5 flex">
          <SubscribeButton venue={v} compact />
        </div>
      </div>
    </section>
  );
}
