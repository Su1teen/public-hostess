import { AnimatePresence, motion } from "motion/react";
import { Bell, Check, ChevronRight, Map, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { promos } from "@/data/promos";
import { venueById } from "@/data/venues";
import { categories, categoryById, collections, friends, moodMeta } from "@/data/meta";
import { eveningDrops, timeYieldOffers } from "@/data/experiences";
import { sized } from "@/data/images";
import type { CategoryId, EveningDrop, Promo } from "@/data/types";
import { PromoCard } from "@/components/PromoCard";
import { StoriesRow } from "@/components/Stories";
import { DropSheet, EveningDropsList, EveningDropsTeaser } from "@/components/EveningDrops";
import {
  EditorialPosterCard,
  EliteSecretDropCard,
  EventsSection,
  NativeStoryCard,
  TimeYieldCard,
} from "@/components/EditorialCards";
import { VenueStoriesGrid } from "@/components/VenueStoriesGrid";
import {
  AiMark,
  AppPortal,
  CategoryIcon,
  ICON_STROKE,
  Img,
  PhotoChip,
  ProgressiveBlur,
  SubscribeButton,
  spring,
  useOpen,
} from "@/components/ui";
import { userStore } from "@/lib/store";
import { cx, haptic, plural, seededShuffle, tenge } from "@/lib/utils";

type Lens = "today" | "drops" | "events" | "friends";

type FeedItem =
  | { t: "poster"; promo: Promo; key: string }
  | { t: "promo"; promo: Promo; key: string }
  | { t: "timeyield"; idx: number; key: string }
  | { t: "native"; key: string }
  | { t: "elite"; key: string }
  | { t: "collection"; id: string; key: string }
  | { t: "spotlight"; venueId: string; key: string };

function buildPage(page: number, mood: string | null, category: CategoryId | null): FeedItem[] {
  const pool = promos.filter((p) => {
    const v = venueById[p.venueId];
    if (category && v.category !== category) return false;
    if (mood && !p.moods.includes(mood as Promo["moods"][number]) && !v.moods.includes(mood as Promo["moods"][number])) {
      return false;
    }
    return true;
  });
  const list = seededShuffle(pool, page * 7 + 3 + (mood?.length ?? 0) + (category?.length ?? 0));
  const items: FeedItem[] = [];
  const filtered = Boolean(mood || category);

  list.forEach((promo, i) => {
    // Первая карточка страницы 0 уже показана как Hero Poster над сгибом (когда нет фильтров)
    if (!filtered && page === 0 && i === 0) return;

    const isPoster = i > 0 && i % 5 === 4 && Boolean(promo.hot || (promo.discount ?? 0) >= 30);
    items.push({ t: isPoster ? "poster" : "promo", promo, key: `${page}-${promo.id}` });

    if (!filtered && page === 0 && i === 2) items.push({ t: "timeyield", idx: 0, key: `${page}-ty-0` });
    if (!filtered && page === 0 && i === 4) items.push({ t: "native", key: `${page}-native` });
    if (!filtered && i === 6) items.push({ t: "collection", id: collections[page % collections.length].id, key: `${page}-col` });
    if (!filtered && page === 0 && i === 8) items.push({ t: "elite", key: `${page}-elite` });
    if (!filtered && page === 1 && i === 1) items.push({ t: "timeyield", idx: 1, key: `${page}-ty-1` });
    if (!filtered && i === 10) {
      const vs = Object.keys(venueById);
      items.push({ t: "spotlight", venueId: vs[(page * 5) % vs.length], key: `${page}-spot` });
    }
  });
  return items;
}

const FEED_MOODS = ["date", "friends", "budget", "view", "party", "breakfast", "family", "late"] as const;

export function Feed() {
  const [lens, setLens] = useState<Lens>("today");
  const [mood, setMood] = useState<string | null>(null);
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [catSheetOpen, setCatSheetOpen] = useState(false);
  const [pages, setPages] = useState(1);
  const [activeDrop, setActiveDrop] = useState<EveningDrop | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const unread = userStore.use((s) => s.notifications.filter((n) => !n.read).length);
  const reservedDrops = userStore.use((s) => s.reservedDrops);
  const navigate = useNavigate();

  const heroPromo = useMemo(() => seededShuffle(promos, 3)[0], []);
  const items = useMemo(
    () => Array.from({ length: pages }, (_, i) => buildPage(i, mood, category)).flat(),
    [pages, mood, category],
  );
  const filtered = Boolean(mood || category);
  const dropsLeft = eveningDrops.reduce(
    (sum, d) => sum + Math.max(0, d.leftBoxes - (reservedDrops.some((r) => r.dropId === d.id) ? 1 : 0)),
    0,
  );
  const onlineFriends = friends.filter((f) => f.online).length;

  useEffect(() => {
    if (lens !== "today" || filtered) return;
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && setPages((p) => p + 1), {
      root: scroller.current,
      rootMargin: "1200px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [lens, filtered]);

  const switchLens = (next: Lens) => {
    haptic(6);
    setLens(next);
    scroller.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const LENSES: { id: Lens; label: string; count?: number }[] = [
    { id: "today", label: "Сегодня" },
    { id: "drops", label: "Дропы", count: dropsLeft },
    { id: "events", label: "Афиша" },
    { id: "friends", label: "Друзья" },
  ];

  return (
    <div className="relative h-full bg-canvas">
      <div ref={scroller} className="scroll-y no-scrollbar h-full bg-canvas pb-nav">
        {/* Ультра-чистая шапка + пружинный Segmented Lens Bar (District × Revolut × uibrik) */}
        <header className="sticky top-0 z-20">
          <ProgressiveBlur edge="top" height={118} tint="#faf9f6" />
          <div className="relative px-5 pb-3 pt-safe">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-baseline gap-2">
                <h1 className="text-[24px] font-semibold leading-none tracking-[-0.035em] text-ink">Hostess</h1>
                <span className="text-[13px] font-medium text-ink-3">Астана</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate("/map?ai=1")}
                  aria-label="Спросить ИИ-консьержа"
                  className="press liquid-glass grid size-9 place-items-center rounded-full text-ink"
                >
                  <AiMark size={17} tone="accent" />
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

            {/* Пружинный переключатель 4 спокойных линз — ноль каши на одном экране */}
            <div className="mt-3 flex rounded-[16px] bg-stone/90 p-1 backdrop-blur-md">
              {LENSES.map((tab) => {
                const on = lens === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => switchLens(tab.id)}
                    className={cx(
                      "relative flex-1 rounded-[12px] py-2 text-[12.5px] font-semibold transition-colors duration-150",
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
                        <span
                          className={cx(
                            "text-[11px] t-num",
                            on ? "text-[#b45309]" : "text-ink-3",
                          )}
                        >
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

        {/* Плавное перетекание контента выбранной линзы */}
        <AnimatePresence mode="wait">
          {lens === "today" && (
            <motion.div
              key="today"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="pt-2"
            >
              {/* 1. Над сгибом — ОДИН сильный визуальный якорь (Hero Editorial Poster) */}
              {!filtered && <EditorialPosterCard promo={heroPromo} hero />}

              {/* 2. Компактная плашка-тизер Вечерних боксов (Uber Status Bar → 1 тап в линзу Дропы) */}
              {!filtered && <EveningDropsTeaser onOpenDrops={() => switchLens("drops")} />}

              {/* 3. Единая чистая строка фильтров: кнопка «Разделы» (все вертикали без перегрузки!) + настроения */}
              <div className="rail gap-2 px-5 pb-6">
                <button
                  type="button"
                  onClick={() => {
                    haptic(6);
                    setCatSheetOpen(true);
                  }}
                  className={cx(
                    "press flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-colors",
                    category
                      ? "bg-accent text-white shadow-[0_8px_20px_-10px_rgb(39_84_212/0.75)]"
                      : "bg-surface text-ink shadow-[var(--shadow-hairline)]",
                  )}
                >
                  {category ? (
                    <CategoryIcon id={category} className="size-3.5" />
                  ) : (
                    <SlidersHorizontal className="size-3.5 text-ink-2" strokeWidth={2} />
                  )}
                  <span className="whitespace-nowrap">{category ? categoryById[category].label : "Разделы"}</span>
                  {category && (
                    <span
                      role="button"
                      tabIndex={0}
                      aria-label="Сбросить раздел"
                      onClick={(e) => {
                        e.stopPropagation();
                        haptic(4);
                        setCategory(null);
                        setPages(1);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.stopPropagation();
                          setCategory(null);
                          setPages(1);
                        }
                      }}
                      className="ml-0.5 grid size-4 place-items-center rounded-full bg-white/25"
                    >
                      <X className="size-2.5" strokeWidth={2.6} />
                    </span>
                  )}
                </button>

                <PhotoChip
                  label="Всё"
                  active={!mood && !category}
                  onClick={() => {
                    setMood(null);
                    setCategory(null);
                    setPages(1);
                    scroller.current?.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                />
                {FEED_MOODS.map((m) => (
                  <PhotoChip
                    key={m}
                    label={moodMeta[m].label}
                    photo={moodMeta[m].photo}
                    active={mood === m}
                    onClick={() => {
                      setMood(mood === m ? null : m);
                      setPages(1);
                    }}
                  />
                ))}
              </div>

              {/* 4. Сторис заведений — аккуратно после главного постера, без тесноты в шапке */}
              {!filtered && (
                <div className="mb-8">
                  <StoriesRow />
                </div>
              )}

              {items.length === 0 && (
                <div className="px-5 py-12 text-center">
                  <p className="t-title">В этом сочетании пока пусто</p>
                  <p className="t-caption mt-1.5">Сбросьте один из фильтров, чтобы увидеть все предложения</p>
                  <button
                    type="button"
                    onClick={() => {
                      setMood(null);
                      setCategory(null);
                      setPages(1);
                    }}
                    className="press mt-4 h-10 rounded-full bg-ink px-5 text-[13px] font-semibold text-white"
                  >
                    Показать всё
                  </button>
                </div>
              )}

              {/* 5. Чистая бесконечная галерейная лента */}
              {items.map((it) => {
                if (it.t === "poster") return <EditorialPosterCard key={it.key} promo={it.promo} />;
                if (it.t === "promo") return <PromoCard key={it.key} promo={it.promo} />;
                if (it.t === "timeyield") return <TimeYieldCard key={it.key} offer={timeYieldOffers[it.idx]} />;
                if (it.t === "native") return <NativeStoryCard key={it.key} />;
                if (it.t === "elite") return <EliteSecretDropCard key={it.key} onOpenWallet={() => navigate("/saved")} />;
                if (it.t === "collection") return <CollectionCard key={it.key} id={it.id} />;
                return <Spotlight key={it.key} venueId={it.venueId} />;
              })}

              {!filtered && (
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
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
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
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="pt-3"
            >
              <EventsSection variant="full" />
            </motion.div>
          )}

          {lens === "friends" && (
            <motion.div
              key="friends"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="pt-3"
            >
              {/* Кнопка мгновенного перехода на Живую карту друзей */}
              <div className="mb-7 px-5">
                <button
                  type="button"
                  onClick={() => {
                    haptic(8);
                    navigate("/map?friends=1");
                  }}
                  className="press flex w-full items-center gap-3.5 rounded-[24px] bg-ink p-4 text-left text-white shadow-[0_18px_38px_-18px_rgb(18_19_22/0.55)]"
                >
                  <div className="flex shrink-0 -space-x-2.5">
                    {friends
                      .filter((f) => f.online)
                      .slice(0, 4)
                      .map((f) => (
                        <img
                          key={f.id}
                          src={sized(f.avatar, 64, 64)}
                          className="size-9 shrink-0 rounded-full border-2 border-ink object-cover"
                          alt=""
                        />
                      ))}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-semibold">Карта друзей</div>
                    <div className="text-[12.5px] text-white/65">{onlineFriends} онлайн прямо сейчас</div>
                  </div>
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/15 text-white">
                    <Map className="size-4" strokeWidth={ICON_STROKE} />
                  </span>
                </button>
              </div>

              <VenueStoriesGrid />
              <FriendsCard />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <DropSheet drop={activeDrop} onClose={() => setActiveDrop(null)} />
      <CategorySheet
        open={catSheetOpen}
        selected={category}
        onSelect={(c) => {
          haptic(6);
          setCategory(c);
          setPages(1);
          setCatSheetOpen(false);
          scroller.current?.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onClose={() => setCatSheetOpen(false)}
      />
    </div>
  );
}

/* Шторка выбора раздела города (Рестораны, Бары, Кофе, Спа, Автомойки, Караоке, Лаунж, Досуг) — ноль лишних рядов на главной! */
function CategorySheet({
  open,
  selected,
  onSelect,
  onClose,
}: {
  open: boolean;
  selected: CategoryId | null;
  onSelect: (c: CategoryId | null) => void;
  onClose: () => void;
}) {
  const countOf = (id: CategoryId) => promos.filter((p) => venueById[p.venueId].category === id).length;

  return (
    <AppPortal>
      <AnimatePresence>
        {open && (
          <motion.div
            className="absolute inset-0 z-[120] flex items-end bg-ink/45 backdrop-blur-[4px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={spring.sheet}
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-[30px] bg-canvas px-5 pt-4 shadow-[0_-22px_56px_-18px_rgb(18_19_22/0.45)]"
              style={{ paddingBottom: "calc(var(--sab) + 24px)" }}
            >
              <div className="mx-auto mb-3.5 h-1 w-9 rounded-full bg-stone-2" />
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="t-title">Разделы города</h3>
                  <p className="t-caption mt-0.5">Еда, отдых, спа и авто в одном месте</p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Закрыть"
                  className="press grid size-9 place-items-center rounded-full bg-stone text-ink-2"
                >
                  <X className="size-4" strokeWidth={2.2} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {categories.map((c) => {
                  const on = selected === c.id;
                  const cnt = countOf(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelect(on ? null : c.id)}
                      className={cx(
                        "press flex items-center gap-3 rounded-[20px] p-3.5 text-left transition-colors",
                        on
                          ? "bg-ink text-white shadow-[0_12px_26px_-14px_rgb(18_19_22/0.6)]"
                          : "bg-surface text-ink shadow-[var(--shadow-hairline)]",
                      )}
                    >
                      <span
                        className={cx(
                          "grid size-10 shrink-0 place-items-center rounded-[13px]",
                          on ? "bg-white/15 text-white" : "bg-paper text-ink",
                        )}
                      >
                        <CategoryIcon id={c.id} className="size-[18px]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-semibold tracking-[-0.012em]">{c.label}</span>
                        <span className={cx("block text-[11.5px] t-num", on ? "text-white/65" : "text-ink-3")}>
                          {plural(cnt, ["акция", "акции", "акций"])}
                        </span>
                      </span>
                      {on && <Check className="size-4 shrink-0 text-[#e5b95c]" strokeWidth={2.4} />}
                    </button>
                  );
                })}
              </div>

              {selected && (
                <button
                  type="button"
                  onClick={() => onSelect(null)}
                  className="press mt-3.5 h-11 w-full rounded-[15px] bg-stone text-[13.5px] font-semibold text-ink"
                >
                  Показать все разделы
                </button>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppPortal>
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

/* Друзья сохраняют (внутри линзы «Друзья») */
function FriendsCard() {
  const navigate = useNavigate();
  const open = useOpen();
  const top = promos.filter((p) => friends.some((x) => x.savedPromoIds.includes(p.id))).slice(0, 4);

  return (
    <section className="px-5 pb-8">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="t-title">Сохранили на этой неделе</h3>
          <div className="t-caption mt-0.5">
            {plural(friends.length, ["друг", "друга", "друзей"])} уже в Hostess
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate("/profile")}
          className="press h-8 rounded-full bg-surface px-3.5 text-[12.5px] font-semibold text-ink shadow-[var(--shadow-hairline)]"
        >
          Позвать
        </button>
      </div>

      <div className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface shadow-[var(--shadow-hairline)]">
        {top.map((p) => {
          const who = friends.filter((x) => x.savedPromoIds.includes(p.id));
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => open.promo(p)}
              className="press flex w-full items-center gap-3 p-3 text-left"
            >
              <Img src={p.photo} w={120} h={120} className="size-12 shrink-0 rounded-[13px] object-cover" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold text-ink">{p.title}</span>
                <span className="block truncate text-[12px] text-ink-3">
                  {who.map((x) => x.name).join(", ")} · {venueById[p.venueId].name}
                </span>
              </span>
              <span className="rounded-full bg-paper px-2.5 py-1 text-[12px] font-semibold text-ink t-num">
                {p.badge}
              </span>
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
        <p className="mt-2.5 text-[14px] leading-relaxed text-ink-2">«{v.why}»</p>
        <div className="mt-3.5 flex">
          <SubscribeButton venue={v} compact />
        </div>
      </div>
    </section>
  );
}
