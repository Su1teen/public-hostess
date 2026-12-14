import { AnimatePresence, motion } from "motion/react";
import { Bell, LayoutGrid, Package, Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { promos } from "@/data/promos";
import { venueById, venues } from "@/data/venues";
import { categories, moodMeta } from "@/data/meta";
import type { CategoryId, EveningDrop, Promo } from "@/data/types";
import { PromoCard } from "@/components/PromoCard";
import { StoriesRow } from "@/components/Stories";
import { DropSheet, DropsListSheet, useDropsLeft } from "@/components/EveningDrops";
import { EditorialPosterCard, EventsSection } from "@/components/EditorialCards";
import { SearchSheet, type FeedSortMode } from "@/components/SearchSheet";
import {
  CategoryIcon,
  HostessWordmark,
  ICON_STROKE,
  ProgressiveBlur,
  SubscribeButton,
  VenueAvatar,
  spring,
  useOpen,
} from "@/components/ui";
import { userStore } from "@/lib/store";
import { businessStore } from "@/lib/businessStore";
import { compact, cx, distanceKm, haptic, plural } from "@/lib/utils";
import { buildTaste, rankPromos } from "@/lib/reco";
import { liveFollowersCount } from "@/lib/store";

type Lens = "today" | "following" | "events";

type FeedItem =
  | { t: "poster"; promo: Promo; key: string }
  | { t: "promo"; promo: Promo; key: string };

const PAGE_SIZE = 16;

function buildPage(
  page: number,
  mood: string | null,
  category: CategoryId | null,
  sort: FeedSortMode,
  subscriptions: string[],
  liked: string[],
  hiddenByVenue: Record<string, string[]>,
  onlyFollowing = false,
): { heroPromo: Promo | null; items: FeedItem[]; total: number; hasMore: boolean } {
  const subSet = new Set(subscriptions);
  const pool = promos.filter((p) => {
    const v = venueById[p.venueId];
    if (!v) return false;
    if (onlyFollowing && !subSet.has(p.venueId)) return false;
    if (hiddenByVenue[p.venueId]?.includes(p.id)) return false;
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
    // «Для вас»: подписки — выше и чаще, лайки формируют вкус (категория, чек, настроение)
    ordered = rankPromos(pool, liked, subscriptions, 3 + (mood?.length ?? 0) + (category?.length ?? 0));
  }

  const filtered = onlyFollowing || Boolean(mood || category || sort !== "recommended");
  const heroPromo = !filtered && ordered.length > 0 ? ordered[0] : null;
  const end = Math.min(ordered.length, (page + 1) * PAGE_SIZE);
  const slice = ordered.slice(0, end);
  const items: FeedItem[] = [];

  slice.forEach((promo, i) => {
    if (!filtered && i === 0) return;
    const isPoster = !filtered && i > 0 && i % 8 === 7 && Boolean(promo.hot || (promo.discount ?? 0) >= 35);
    items.push({ t: isPoster ? "poster" : "promo", promo, key: `p-${promo.id}` });
  });

  return { heroPromo, items, total: ordered.length, hasMore: end < ordered.length };
}

const SORT_LABELS: Record<FeedSortMode, string> = {
  recommended: "Рекомендуемые",
  nearest: "Рядом со мной",
  discount: "Больше скидка",
};

export function Feed({ onOpenAi, compactTop = false }: { onOpenAi?: (query?: string) => void; compactTop?: boolean }) {
  const [params, setParams] = useSearchParams();
  const [lens, setLens] = useState<Lens>(() => {
    const t = params.get("tab");
    return t === "following" || t === "events" ? t : "today";
  });
  const [mood, setMood] = useState<string | null>(null);
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [sort, setSort] = useState<FeedSortMode>("recommended");
  const [searchOpen, setSearchOpen] = useState(false);
  const [pages, setPages] = useState(1);
  const [activeDrop, setActiveDrop] = useState<EveningDrop | null>(null);
  const [dropsOpen, setDropsOpen] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const unread = userStore.use((s) => s.notifications.filter((n) => !n.read).length);
  const subscriptions = userStore.use((s) => s.subscriptions);
  const liked = userStore.use((s) => s.savedPromos);
  const hiddenByVenue = businessStore.use((s) => s.hiddenPromoIds);
  const navigate = useNavigate();

  useEffect(() => {
    const t = params.get("tab");
    if (t === "following" || t === "events") {
      setLens(t);
      setParams({}, { replace: true });
    } else if (t === "drops") {
      // Старые ссылки на раздел «Боксы» открывают компактную шторку
      setLens("today");
      setDropsOpen(true);
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  const { heroPromo, items, total, hasMore } = useMemo(
    () => buildPage(pages - 1, mood, category, sort, subscriptions, liked, hiddenByVenue, lens === "following"),
    [pages, mood, category, sort, subscriptions, liked, hiddenByVenue, lens],
  );
  const filtered = lens === "following" || Boolean(mood || category || sort !== "recommended");
  const activeFilterCount = (mood ? 1 : 0) + (sort !== "recommended" ? 1 : 0);

  const dropsLeft = useDropsLeft();

  useEffect(() => {
    if (lens === "events" || !hasMore) return;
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
    setPages(1);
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
    { id: "today", label: "Для вас" },
    { id: "following", label: "Подписки", count: subscriptions.length },
    { id: "events", label: "Афиша" },
  ];

  return (
    <div className="relative h-full bg-canvas">
      <div ref={scroller} className="scroll-y no-scrollbar h-full bg-canvas pb-nav">
        {/* Чистая шапка */}
        <header className="sticky top-0 z-20">
          <ProgressiveBlur edge="top" height={116} tint="#faf9f6" />
          <div className={cx("relative px-5 pb-2.5", compactTop ? "pt-2.5" : "pt-safe")}>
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
                      className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#800020] px-1 text-[10px] font-semibold text-white t-num"
                    >
                      {unread}
                    </motion.span>
                  )}
                </button>
              </div>
            </div>

            {/* 3 раздела */}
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
                      {tab.count !== undefined && tab.count > 0 && (
                        <span className={cx("text-[11px] t-num", on ? "text-[#800020]" : "text-ink-3")}>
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
          {(lens === "today" || lens === "following") && (
            <motion.div
              key={lens}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="pt-1"
            >
              {/* 1. Строка со сторис сверху: компактные круги с логотипами, пропадают после просмотра */}
              {lens === "today" && !filtered && <StoriesRow />}
              {lens === "following" && <FollowingBar />}

              {/* 2. Разделы с чистыми иконками */}
              <div className="rail gap-2 px-5 pb-4 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    haptic(5);
                    setCategory(null);
                    setPages(1);
                  }}
                  className={cx(
                    "press inline-flex h-9 shrink-0 snap-start items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold tracking-[-0.01em] transition-colors",
                    !category
                      ? "bg-ink text-white shadow-[0_8px_20px_-10px_rgb(18_19_22/0.75)]"
                      : "bg-surface text-ink shadow-[var(--shadow-hairline)]",
                  )}
                >
                  <LayoutGrid className="size-3.5" strokeWidth={ICON_STROKE} />
                  <span className="whitespace-nowrap">Всё</span>
                </button>
                {/* Вечерние боксы — не отдельный раздел, а аккуратный чип рядом с категориями */}
                {dropsLeft > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      haptic(6);
                      setDropsOpen(true);
                    }}
                    className="press inline-flex h-9 shrink-0 snap-start items-center gap-1.5 rounded-full bg-[#fef3c7] px-3.5 text-[13px] font-semibold tracking-[-0.01em] text-[#92400e]"
                  >
                    <Package className="size-3.5" strokeWidth={ICON_STROKE} />
                    <span className="whitespace-nowrap">Боксы −66%</span>
                    <span className="rounded-full bg-white/70 px-1.5 text-[11px] t-num">{dropsLeft}</span>
                  </button>
                )}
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
                        "press inline-flex h-9 shrink-0 snap-start items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold tracking-[-0.01em] transition-colors",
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

              {/* Строка активного фильтра */}
              {filtered && lens === "today" && (
                <div className="mb-4 flex items-center justify-between gap-2 px-5">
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

              {/* 3. Главный постер (чистая выгода + место + цена) */}
              {!filtered && heroPromo && <EditorialPosterCard promo={heroPromo} hero />}

              {items.length === 0 && lens === "following" && <FollowingEmpty hasSubs={subscriptions.length > 0} />}

              {items.length === 0 && lens === "today" && (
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

              {/* 4. Чистая лента выгод без лишнего шума */}
              {items.map((it) =>
                it.t === "poster" ? (
                  <EditorialPosterCard key={it.key} promo={it.promo} />
                ) : (
                  <PromoCard key={it.key} promo={it.promo} />
                ),
              )}

              {hasMore && (
                <div ref={sentinel} className="px-5 pb-6">
                  <div className="skeleton h-[300px] rounded-[24px]" />
                </div>
              )}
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

      <DropsListSheet open={dropsOpen} onClose={() => setDropsOpen(false)} onSelectDrop={setActiveDrop} />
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

/**
 * Лента «Подписки» (как Following в Instagram / Threads):
 * сверху — ряд аватаров мест, на которые вы подписаны, с ✓; в конце — «+ Найти ещё».
 */
function FollowingBar() {
  const subs = userStore.use((s) => s.subscriptions);
  const followedAt = userStore.use((s) => s.followedAt);
  const open = useOpen();
  const list = useMemo(
    () =>
      subs
        .map((id) => venueById[id])
        .filter(Boolean)
        .sort((a, b) => (followedAt[b.id] ?? 0) - (followedAt[a.id] ?? 0)),
    [subs, followedAt],
  );
  if (list.length === 0) return null;
  return (
    <div className="px-5 pb-1">
      <div className="mb-2 flex items-baseline justify-between">
        <span className="text-[12.5px] font-semibold text-ink-2">
          Вы подписаны · <span className="t-num">{list.length}</span>
        </span>
        <span className="text-[11.5px] text-ink-3">Их акции — выше и чаще в «Для вас»</span>
      </div>
      <div className="rail -mx-5 gap-3 px-5 pb-2">
        {list.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => open.venue(v)}
            className="press flex w-[58px] shrink-0 flex-col items-center gap-1"
          >
            <span className="relative">
              <VenueAvatar venue={v} size={50} ring />
              <span className="absolute -bottom-0.5 -right-0.5 grid size-[18px] place-items-center rounded-full bg-[#800020] text-white ring-2 ring-canvas">
                <svg viewBox="0 0 12 12" className="size-2.5" aria-hidden>
                  <path d="M2.5 6.2 5 8.6l4.5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </span>
            <span className="w-full truncate text-center text-[10.5px] font-medium text-ink-2">{v.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Пустая лента подписок: объясняем механику и сразу предлагаем, на кого подписаться (по вкусу из лайков). */
function FollowingEmpty({ hasSubs }: { hasSubs: boolean }) {
  const subs = userStore.use((s) => s.subscriptions);
  const liked = userStore.use((s) => s.savedPromos);
  const open = useOpen();
  const suggestions = useMemo(() => {
    const taste = buildTaste(liked, subs);
    const catTotal = Object.values(taste.catWeight).reduce((a, b) => a + (b ?? 0), 0) || 1;
    return venues
      .filter((v) => !subs.includes(v.id))
      .map((v) => ({
        v,
        s: (taste.venueLikes[v.id] ?? 0) * 2 + ((taste.catWeight[v.category] ?? 0) / catTotal) * 2 + Math.log10(v.followers + 10) / 3,
      }))
      .sort((a, b) => b.s - a.s)
      .slice(0, 6)
      .map((x) => x.v);
  }, [liked, subs]);

  return (
    <div className="px-5 pb-6 pt-2">
      <div className="rounded-[22px] bg-surface p-4 text-center shadow-[var(--shadow-hairline)]">
        <p className="t-title">{hasSubs ? "У подписок пока нет акций" : "Подпишитесь на любимые места"}</p>
        <p className="t-caption mx-auto mt-1 max-w-[280px]">
          Нажмите «+» у заведения — его акции будут выше в ленте, а о новых и истекающих мы напомним
        </p>
      </div>
      <div className="mt-4 flex items-baseline justify-between">
        <h3 className="text-[14px] font-semibold text-ink">Рекомендуем подписаться</h3>
        <span className="text-[11.5px] text-ink-3">по вашим лайкам</span>
      </div>
      <div className="mt-2 divide-y divide-line overflow-hidden rounded-[22px] bg-surface shadow-[var(--shadow-hairline)]">
        {suggestions.map((v) => (
          <div key={v.id} className="flex items-center gap-3 p-3">
            <button type="button" onClick={() => open.venue(v)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
              <VenueAvatar venue={v} size={40} ring />
              <span className="min-w-0">
                <span className="block truncate text-[14px] font-semibold">{v.name}</span>
                <span className="block truncate text-[12px] text-ink-3 t-num">
                  {compact(liveFollowersCount(v, subs))} подписчиков · {v.cuisine}
                </span>
              </span>
            </button>
            <SubscribeButton venue={v} variant="compact" />
          </div>
        ))}
      </div>
    </div>
  );
}
