import { AnimatePresence, motion } from "motion/react";
import { Bell, Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { promos } from "@/data/promos";
import { venueById } from "@/data/venues";
import { categories, moodMeta } from "@/data/meta";
import { upcomingEvents } from "@/data/experiences";
import type { CategoryId, CityEvent, EveningDrop, Promo } from "@/data/types";
import { PromoCard } from "@/components/PromoCard";
import { CategoryTiles, type FeedSection, type TileId } from "@/components/CategoryTiles";
import { StoriesRow } from "@/components/Stories";
import { DropSheet, DropsListSheet, useDropsLeft } from "@/components/EveningDrops";
import { EditorialPosterCard, EventCard, EventSheet, EventsSection } from "@/components/EditorialCards";
import { SearchSheet, type FeedSortMode } from "@/components/SearchSheet";
import { HostessWordmark, ICON_STROKE, ProgressiveBlur } from "@/components/ui";
import { userStore } from "@/lib/store";
import { businessStore } from "@/lib/businessStore";
import { useHideOnScroll } from "@/lib/useHideOnScroll";
import { cx, distanceKm, haptic, plural } from "@/lib/utils";
import { promoPublishedMs, rankPromos } from "@/lib/reco";

type FeedItem =
  | { t: "poster"; promo: Promo; key: string }
  | { t: "promo"; promo: Promo; key: string }
  | { t: "event"; event: CityEvent; key: string };

const PAGE_SIZE = 16;
/** В общей ленте после каждых пяти акций идёт одно ближайшее событие. */
const EVENT_EVERY = 5;

function buildPage(
  page: number,
  mood: string | null,
  category: CategoryId | null,
  sort: FeedSortMode,
  subscriptions: string[],
  liked: string[],
  hiddenByVenue: Record<string, string[]>,
): { heroPromo: Promo | null; items: FeedItem[]; total: number; hasMore: boolean } {
  const pool = promos.filter((p) => {
    const v = venueById[p.venueId];
    if (!v) return false;
    if (hiddenByVenue[p.venueId]?.includes(p.id)) return false;
    if (category && v.category !== category) return false;
    if (
      mood &&
      !p.moods.includes(mood as Promo["moods"][number]) &&
      !v.moods.includes(mood as Promo["moods"][number])
    ) {
      return false;
    }
    return true;
  });

  let ordered: Promo[];
  if (sort === "newest") {
    ordered = [...pool].sort((a, b) => promoPublishedMs(b) - promoPublishedMs(a));
  } else if (sort === "nearest") {
    ordered = [...pool].sort(
      (a, b) => distanceKm(venueById[a.venueId].coords) - distanceKm(venueById[b.venueId].coords),
    );
  } else if (sort === "discount") {
    ordered = [...pool].sort((a, b) => (b.discount ?? 0) - (a.discount ?? 0));
  } else {
    // «Для вас»: свежие акции выше и чаще (старые затухают), подписки и лайки формируют вкус
    ordered = rankPromos(pool, liked, subscriptions, 3 + (mood?.length ?? 0) + (category?.length ?? 0));
  }

  const filtered = Boolean(mood || category || sort !== "recommended");
  const heroPromo = !filtered && ordered.length > 0 ? ordered[0] : null;
  const end = Math.min(ordered.length, (page + 1) * PAGE_SIZE);
  const slice = ordered.slice(0, end);
  const items: FeedItem[] = [];

  slice.forEach((promo, i) => {
    if (!filtered && i === 0) return;
    const isPoster = !filtered && i > 0 && i % 8 === 7 && Boolean(promo.hot || (promo.discount ?? 0) >= 35);
    items.push({ t: isPoster ? "poster" : "promo", promo, key: `p-${promo.id}` });
    if (!filtered && i % EVENT_EVERY === 0) {
      const event = upcomingEvents[i / EVENT_EVERY - 1];
      if (event) items.push({ t: "event", event, key: `e-${event.id}` });
    }
  });

  return { heroPromo, items, total: ordered.length, hasMore: end < ordered.length };
}

const SORT_LABELS: Record<FeedSortMode, string> = {
  recommended: "Рекомендуемые",
  newest: "Сначала новые",
  nearest: "Рядом со мной",
  discount: "Больше скидка",
};

export function Feed({ onOpenAi, compactTop = false }: { onOpenAi?: (query?: string) => void; compactTop?: boolean }) {
  const [params, setParams] = useSearchParams();
  const [section, setSection] = useState<FeedSection | null>(() => (params.get("tab") === "events" ? "events" : null));
  const category: CategoryId | null = section === "events" ? null : section;
  const [mood, setMood] = useState<string | null>(null);
  const [sort, setSort] = useState<FeedSortMode>("recommended");
  const [searchOpen, setSearchOpen] = useState(false);
  const [pages, setPages] = useState(1);
  const [activeDrop, setActiveDrop] = useState<EveningDrop | null>(null);
  const [dropsOpen, setDropsOpen] = useState(false);
  const [activeEvent, setActiveEvent] = useState<CityEvent | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const unread = userStore.use((s) => s.notifications.filter((n) => !n.read).length);
  const subscriptions = userStore.use((s) => s.subscriptions);
  const liked = userStore.use((s) => s.savedPromos);
  const hiddenByVenue = businessStore.use((s) => s.hiddenPromoIds);
  const navigate = useNavigate();
  const headerHidden = useHideOnScroll(scroller);

  useEffect(() => {
    const t = params.get("tab");
    if (t === "events") {
      setSection("events");
      scroller.current?.scrollTo({ top: 0 });
      setParams({}, { replace: true });
    } else if (t === "drops") {
      // Старые ссылки на раздел «Боксы» открывают компактную шторку
      setDropsOpen(true);
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  const { heroPromo, items, total, hasMore } = useMemo(
    () => buildPage(pages - 1, mood, category, sort, subscriptions, liked, hiddenByVenue),
    [pages, mood, category, sort, subscriptions, liked, hiddenByVenue],
  );
  const filtered = Boolean(mood || section || sort !== "recommended");
  const activeFilterCount = (mood ? 1 : 0) + (sort !== "recommended" ? 1 : 0);

  const dropsLeft = useDropsLeft();

  useEffect(() => {
    if (section === "events" || !hasMore) return;
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && setPages((p) => p + 1), {
      root: scroller.current,
      rootMargin: "1200px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [section, hasMore]);

  const pickTile = (id: TileId) => {
    if (id === "boxes") return setDropsOpen(true);
    if (id === "map") return void navigate("/map");
    setSection((cur) => (cur === id ? null : id));
    setPages(1);
    scroller.current?.scrollTo({ top: 0 });
  };

  const resetFilters = () => {
    haptic(6);
    setSection(null);
    setMood(null);
    setSort("recommended");
    setPages(1);
    scroller.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="relative h-full bg-canvas">
      <div ref={scroller} className="scroll-y no-scrollbar h-full bg-canvas pb-nav">
        {/* Шапка: уведомления — логотип — поиск. Сворачивается при скролле вниз */}
        <header
          inert={headerHidden}
          className={cx(
            "sticky top-0 z-20 transition-transform duration-300 ease-[var(--ease-out-quint)]",
            headerHidden && "-translate-y-[130%]",
          )}
        >
          <ProgressiveBlur edge="top" height={compactTop ? 68 : 84} tint="#faf9f6" />
          <div
            className={cx(
              "relative grid grid-cols-[40px_1fr_40px] items-center px-5 pb-3",
              compactTop ? "pt-2.5" : "pt-safe",
            )}
          >
            <button
              type="button"
              onClick={() => navigate("/notifications")}
              aria-label="Уведомления"
              className="press liquid-glass relative grid size-10 place-items-center rounded-full text-ink"
            >
              <Bell className="size-[18px]" strokeWidth={ICON_STROKE} />
              {unread > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#800020] px-1 text-[10px] font-semibold text-white t-num"
                >
                  {unread}
                </motion.span>
              )}
            </button>
            <h1 className="text-center">
              <button type="button" onClick={resetFilters} aria-label="Hostess — на главную" className="press">
                <HostessWordmark className="text-[25px]" />
              </button>
            </h1>
            <button
              type="button"
              onClick={() => {
                haptic(5);
                setSearchOpen(true);
              }}
              aria-label="Поиск и фильтры"
              className="press liquid-glass relative grid size-10 place-items-center rounded-full text-ink"
            >
              <Search className="size-[18px]" strokeWidth={ICON_STROKE} />
              {activeFilterCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid size-4 place-items-center rounded-full bg-ink text-[9.5px] font-semibold text-white t-num">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {!filtered && <StoriesRow />}
        <CategoryTiles active={section} boxesLeft={dropsLeft} onSelect={pickTile} />

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={section ?? "all"}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Строка активного фильтра */}
            {filtered && (
              <div className="mb-4 flex items-center justify-between gap-2 px-5">
                <div className="min-w-0">
                  <h2 className="t-title truncate">
                    {section === "events"
                      ? "Афиша Астаны"
                      : category
                        ? categories.find((c) => c.id === category)?.label
                        : "Все разделы"}
                  </h2>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12.5px] text-ink-3 t-num">
                    <span>
                      {section === "events"
                        ? plural(upcomingEvents.length, ["событие", "события", "событий"])
                        : plural(total, ["акция", "акции", "акций"])}
                    </span>
                    {section !== "events" && mood && <span>· {moodMeta[mood as keyof typeof moodMeta].label}</span>}
                    {section !== "events" && sort !== "recommended" && <span>· {SORT_LABELS[sort]}</span>}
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

            {section === "events" ? (
              <EventsSection />
            ) : (
              <>
                {/* Главный постер (чистая выгода + место + цена) */}
                {!filtered && heroPromo && <EditorialPosterCard promo={heroPromo} hero />}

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

                {/* Единая лента: акции вперемешку с событиями афиши */}
                {items.map((it) =>
                  it.t === "poster" ? (
                    <EditorialPosterCard key={it.key} promo={it.promo} />
                  ) : it.t === "event" ? (
                    <div key={it.key} className="mb-8 px-5">
                      <EventCard event={it.event} onOpen={setActiveEvent} />
                    </div>
                  ) : (
                    <PromoCard key={it.key} promo={it.promo} />
                  ),
                )}

                {hasMore && (
                  <div ref={sentinel} className="px-5 pb-6">
                    <div className="skeleton h-[300px] rounded-[24px]" />
                  </div>
                )}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <DropsListSheet open={dropsOpen} onClose={() => setDropsOpen(false)} onSelectDrop={setActiveDrop} />
      <EventSheet event={activeEvent} onClose={() => setActiveEvent(null)} />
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
