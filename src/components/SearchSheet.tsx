import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Calendar, Check, ChevronRight, MapPin, Package, Search, SlidersHorizontal, Star, UtensilsCrossed, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { venues, venueById } from "@/data/venues";
import { promos, promosOfVenue } from "@/data/promos";
import { eveningDrops, upcomingEvents } from "@/data/experiences";
import { categoryById, districtById, moodMeta } from "@/data/meta";
import type { CityEvent, EveningDrop, Promo, Venue } from "@/data/types";
import { cx, distanceKm, haptic, kmLabel, plural, tenge } from "@/lib/utils";
import { AiMark, AppPortal, ICON_STROKE, Img, VenueAvatar, useOpen } from "./ui";

export type FeedSortMode = "recommended" | "newest" | "nearest" | "discount";

const SORT_OPTIONS: { id: FeedSortMode; label: string }[] = [
  { id: "recommended", label: "Рекомендуемые" },
  { id: "newest", label: "Сначала новые" },
  { id: "nearest", label: "Рядом" },
  { id: "discount", label: "Больше скидка" },
];

const MOOD_OPTIONS = ["date", "friends", "budget", "view", "party", "breakfast", "family", "late"] as const;

const QUICK_QUERIES = [
  "Техника",
  "Sulpak",
  "Pech",
  "Кофе",
  "Автомойка",
  "PS5",
  "Суши",
  "Кроссовки",
];

type DishHit = { venue: Venue; section: string; name: string; price: number };

/**
 * Единый мгновенный поиск + фильтры ленты внутри одного чистого окна:
 * 213 заведений, 235 акций, 192 меню с блюдами и ценами, вечерние боксы и афиша.
 */
export function SearchSheet({
  open,
  onClose,
  onOpenAi,
  onOpenDrop,
  onPickMapVenue,
  selectedMood,
  sort,
  onSelectMood,
  onSelectSort,
  onResetFilters,
}: {
  open: boolean;
  onClose: () => void;
  onOpenAi?: (prefill?: string) => void;
  onOpenDrop?: (d: EveningDrop) => void;
  onPickMapVenue?: (venueId: string) => void;
  selectedMood?: string | null;
  sort?: FeedSortMode;
  onSelectMood?: (m: string | null) => void;
  onSelectSort?: (s: FeedSortMode) => void;
  onResetFilters?: () => void;
}) {
  const [query, setQuery] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const openPage = useOpen();
  const navigate = useNavigate();

  const hasFilterControls = Boolean(onSelectMood && onSelectSort);
  const activeFilterCount = (selectedMood ? 1 : 0) + (sort && sort !== "recommended" ? 1 : 0);

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => inputRef.current?.focus(), 200);
      return () => clearTimeout(t);
    } else {
      setFiltersOpen(false);
    }
  }, [open]);

  const q = query.trim().toLowerCase().replace(/ё/g, "е");

  const nearest = useMemo(
    () => [...venues].sort((a, b) => distanceKm(a.coords) - distanceKm(b.coords)).slice(0, 6),
    [],
  );

  const results = useMemo(() => {
    if (!q) return null;

    const matchText = (s?: string) => Boolean(s && s.toLowerCase().replace(/ё/g, "е").includes(q));

    const matchedVenues: Venue[] = venues
      .filter(
        (v) =>
          matchText(v.name) ||
          matchText(v.cuisine) ||
          matchText(v.address) ||
          matchText(districtById[v.districtId]?.name) ||
          matchText(categoryById[v.category]?.label) ||
          v.features.some((f) => matchText(f)),
      )
      .sort((a, b) => {
        const aName = matchText(a.name) ? 0 : 1;
        const bName = matchText(b.name) ? 0 : 1;
        if (aName !== bName) return aName - bName;
        return distanceKm(a.coords) - distanceKm(b.coords);
      })
      .slice(0, 8);

    const matchedPromos: Promo[] = promos
      .filter((p) => {
        const v = venueById[p.venueId];
        return matchText(p.title) || matchText(p.subtitle) || matchText(p.badge) || matchText(v?.name);
      })
      .slice(0, 8);

    const matchedDishes: DishHit[] = [];
    for (const v of venues) {
      if (!v.menu) continue;
      for (const sec of v.menu) {
        for (const item of sec.items) {
          if (matchText(item.name) || matchText(item.desc)) {
            matchedDishes.push({ venue: v, section: sec.title, name: item.name, price: item.price });
            if (matchedDishes.length >= 6) break;
          }
        }
        if (matchedDishes.length >= 6) break;
      }
      if (matchedDishes.length >= 6) break;
    }

    const matchedDrops: EveningDrop[] = eveningDrops.filter((d) => {
      const v = venueById[d.venueId];
      return matchText(d.title) || matchText(d.contentsHint) || matchText(v?.name);
    });

    const matchedEvents: CityEvent[] = upcomingEvents
      .filter((e) => matchText(e.title) || matchText(e.subtitle) || matchText(e.category) || matchText(e.venueName))
      .slice(0, 4);

    const total =
      matchedVenues.length + matchedPromos.length + matchedDishes.length + matchedDrops.length + matchedEvents.length;

    return { matchedVenues, matchedPromos, matchedDishes, matchedDrops, matchedEvents, total };
  }, [q]);

  const goVenue = (v: Venue) => {
    haptic(6);
    onClose();
    if (onPickMapVenue) onPickMapVenue(v.id);
    else openPage.venue(v);
  };

  const goPromo = (p: Promo) => {
    haptic(6);
    onClose();
    openPage.promo(p);
  };

  return (
    <AppPortal>
      <AnimatePresence>
        {open && (
          <motion.div
            className="absolute inset-0 z-[125] flex flex-col bg-canvas"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 14 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Шапка поиска */}
            <div className="border-b border-line bg-canvas px-4 pb-3 pt-safe">
              <div className="mt-1 flex items-center gap-2">
                <div className="flex h-11 flex-1 items-center gap-2.5 rounded-full bg-surface px-3.5 shadow-[var(--shadow-soft)] focus-within:ring-2 focus-within:ring-accent/25">
                  <Search className="size-[18px] shrink-0 text-ink-3" strokeWidth={ICON_STROKE} />
                  <input
                    ref={inputRef}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Место, блюдо, акция или район…"
                    className="min-w-0 flex-1 bg-transparent text-[15px] text-ink placeholder:text-ink-3"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("");
                        inputRef.current?.focus();
                      }}
                      aria-label="Очистить"
                      className="press grid size-6 shrink-0 place-items-center rounded-full bg-stone text-ink-2"
                    >
                      <X className="size-3.5" strokeWidth={2.2} />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="press shrink-0 px-2 py-2 text-[14px] font-semibold text-ink-2 hover:text-ink"
                >
                  Отмена
                </button>
              </div>
            </div>

            {/* Контент результатов */}
            <div className="scroll-y no-scrollbar flex-1 px-4 pb-10 pt-4">
              {/* Встроенные фильтры ленты прямо внутри Поиска (сортировка + настроение) */}
              {hasFilterControls && !results && (
                <section className="mb-6 rounded-[22px] bg-surface p-3.5 shadow-[var(--shadow-hairline)]">
                  <button
                    type="button"
                    onClick={() => {
                      haptic(5);
                      setFiltersOpen((v) => !v);
                    }}
                    className="flex w-full items-center justify-between gap-2 text-left"
                  >
                    <span className="flex items-center gap-2 text-[14px] font-semibold text-ink">
                      <SlidersHorizontal className="size-4 text-ink-2" strokeWidth={ICON_STROKE} />
                      Фильтры ленты
                      {activeFilterCount > 0 && (
                        <span className="grid size-5 place-items-center rounded-full bg-ink text-[11px] font-semibold text-white t-num">
                          {activeFilterCount}
                        </span>
                      )}
                    </span>
                    <span className="text-[12.5px] font-semibold text-ink-2">
                      {filtersOpen ? "Свернуть" : "Настроить"}
                    </span>
                  </button>

                  {!filtersOpen && activeFilterCount > 0 && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      {sort && sort !== "recommended" && (
                        <span className="rounded-full bg-paper px-2.5 py-1 text-[12px] font-medium text-ink">
                          {SORT_OPTIONS.find((x) => x.id === sort)?.label}
                        </span>
                      )}
                      {selectedMood && (
                        <span className="rounded-full bg-paper px-2.5 py-1 text-[12px] font-medium text-ink">
                          {moodMeta[selectedMood as keyof typeof moodMeta]?.label}
                        </span>
                      )}
                      {onResetFilters && (
                        <button
                          type="button"
                          onClick={onResetFilters}
                          className="ml-auto text-[12px] font-semibold text-ink-2 underline underline-offset-4"
                        >
                          Сбросить
                        </button>
                      )}
                    </div>
                  )}

                  {filtersOpen && (
                    <div className="mt-3.5 space-y-4 border-t border-line pt-3.5">
                      <div>
                        <div className="mb-2 text-[12px] font-semibold text-ink-3">Сортировка</div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {SORT_OPTIONS.map((opt) => {
                            const on = (sort ?? "recommended") === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => {
                                  haptic(5);
                                  onSelectSort?.(opt.id);
                                }}
                                className={cx(
                                  "press rounded-[13px] px-2 py-2 text-center text-[12px] font-semibold transition-colors",
                                  on ? "bg-ink text-white" : "bg-paper text-ink",
                                )}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <div className="mb-2 text-[12px] font-semibold text-ink-3">Настроение и повод</div>
                        <div className="flex flex-wrap gap-1.5">
                          {MOOD_OPTIONS.map((m) => {
                            const on = selectedMood === m;
                            return (
                              <button
                                key={m}
                                type="button"
                                onClick={() => {
                                  haptic(5);
                                  onSelectMood?.(on ? null : m);
                                }}
                                className={cx(
                                  "press inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-semibold transition-colors",
                                  on ? "bg-ink text-white" : "bg-paper text-ink",
                                )}
                              >
                                {on && <Check className="size-3.5 text-[#e5b95c]" strokeWidth={2.5} />}
                                {moodMeta[m].label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex gap-2">
                        {activeFilterCount > 0 && onResetFilters && (
                          <button
                            type="button"
                            onClick={() => {
                              onResetFilters();
                            }}
                            className="press h-10 rounded-[13px] bg-stone px-3.5 text-[13px] font-semibold text-ink"
                          >
                            Сбросить
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={onClose}
                          className="press h-10 flex-1 rounded-[13px] bg-ink text-[13.5px] font-semibold text-white"
                        >
                          Показать ленту
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {!results ? (
                <div className="space-y-7">
                  {/* Быстрые запросы */}
                  <section>
                    <h2 className="mb-2.5 text-[13px] font-semibold text-ink-2">Часто ищут</h2>
                    <div className="flex flex-wrap gap-2">
                      {QUICK_QUERIES.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => {
                            haptic(5);
                            setQuery(tag);
                          }}
                          className="press rounded-full bg-surface px-3.5 py-2 text-[13.5px] font-medium text-ink shadow-[var(--shadow-hairline)]"
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </section>

                  {/* Подсказка перехода в ИИ-консьерж */}
                  {onOpenAi && (
                    <button
                      type="button"
                      onClick={() => {
                        haptic(8);
                        onClose();
                        onOpenAi();
                      }}
                      className="press flex w-full items-center gap-3 rounded-[22px] bg-ink p-3.5 text-left text-white shadow-[0_14px_30px_-16px_rgb(18_19_22/0.6)]"
                    >
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/14">
                        <AiMark size={18} tone="dark" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14.5px] font-semibold">Не знаете, куда пойти?</span>
                        <span className="block text-[12.5px] text-white/65">
                          Опишите бюджет и компанию — ИИ подберёт 3 варианта
                        </span>
                      </span>
                      <ArrowRight className="size-4 shrink-0 text-white/70" />
                    </button>
                  )}

                  {/* Ближайшие места */}
                  <section>
                    <div className="mb-2.5 flex items-baseline justify-between">
                      <h2 className="text-[13px] font-semibold text-ink-2">Рядом с вами</h2>
                      <span className="text-[12px] text-ink-3 t-num">{venues.length} мест в базе</span>
                    </div>
                    <div className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface shadow-[var(--shadow-hairline)]">
                      {nearest.map((v) => {
                        const cnt = promosOfVenue(v.id).length;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => goVenue(v)}
                            className="press flex w-full items-center gap-3 p-3 text-left"
                          >
                            <VenueAvatar venue={v} size={40} />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[14.5px] font-semibold text-ink">{v.name}</span>
                              <span className="block truncate text-[12px] text-ink-3">
                                {categoryById[v.category].label} · {kmLabel(distanceKm(v.coords))} · ★ {v.rating}
                              </span>
                            </span>
                            {cnt > 0 && (
                              <span className="shrink-0 rounded-full bg-paper px-2.5 py-1 text-[11.5px] font-semibold text-ink t-num">
                                {plural(cnt, ["акция", "акции", "акций"])}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                </div>
              ) : results.total === 0 ? (
                <div className="flex flex-col items-center px-4 pt-12 text-center">
                  <span className="grid size-14 place-items-center rounded-[20px] bg-surface text-ink-2 shadow-[var(--shadow-soft)]">
                    <SlidersHorizontal className="size-6" strokeWidth={ICON_STROKE} />
                  </span>
                  <h2 className="t-title mt-4">Ничего не нашли по «{query}»</h2>
                  <p className="t-caption mt-1.5 max-w-[260px]">
                    Попробуйте название заведения, категорию (например, «кофе» или «мойка») или спросите ИИ-консьержа
                  </p>
                  <div className="mt-5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      className="press h-10 rounded-full bg-stone px-4 text-[13.5px] font-semibold text-ink"
                    >
                      Сбросить
                    </button>
                    {onOpenAi && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenAi(query);
                        }}
                        className="press inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-[13.5px] font-semibold text-white"
                      >
                        <AiMark size={15} tone="dark" /> Спросить ИИ
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* 1. Заведения */}
                  {results.matchedVenues.length > 0 && (
                    <section>
                      <h2 className="mb-2.5 text-[13px] font-semibold text-ink-2">
                        Заведения · {results.matchedVenues.length}
                      </h2>
                      <div className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface shadow-[var(--shadow-hairline)]">
                        {results.matchedVenues.map((v) => (
                          <div key={v.id} className="flex items-center gap-2.5 p-3">
                            <button
                              type="button"
                              onClick={() => goVenue(v)}
                              className="press flex min-w-0 flex-1 items-center gap-3 text-left"
                            >
                              <VenueAvatar venue={v} size={42} />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[14.5px] font-semibold text-ink">{v.name}</span>
                                <span className="mt-0.5 flex items-center gap-1.5 truncate text-[12px] text-ink-3">
                                  <span className="inline-flex items-center gap-0.5 font-semibold text-ink t-num">
                                    <Star className="size-3 fill-ink text-ink" /> {v.rating}
                                  </span>
                                  <span>·</span>
                                  <span className="truncate">{v.cuisine}</span>
                                </span>
                                <span className="block truncate text-[11.5px] text-ink-3">
                                  {districtById[v.districtId].name} · {kmLabel(distanceKm(v.coords))}
                                </span>
                              </span>
                            </button>
                            {!onPickMapVenue && (
                              <button
                                type="button"
                                onClick={() => {
                                  haptic(6);
                                  onClose();
                                  navigate(`/map?venue=${v.id}`);
                                }}
                                aria-label="Показать на карте"
                                className="press grid size-9 shrink-0 place-items-center rounded-full bg-paper text-ink-2"
                              >
                                <MapPin className="size-4" strokeWidth={ICON_STROKE} />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* 2. Акции */}
                  {results.matchedPromos.length > 0 && (
                    <section>
                      <h2 className="mb-2.5 text-[13px] font-semibold text-ink-2">
                        Акции · {results.matchedPromos.length}
                      </h2>
                      <div className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface shadow-[var(--shadow-hairline)]">
                        {results.matchedPromos.map((p) => {
                          const v = venueById[p.venueId];
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => goPromo(p)}
                              className="press flex w-full items-center gap-3 p-3 text-left"
                            >
                              <Img src={p.photo} w={112} h={112} className="size-12 shrink-0 rounded-[13px] object-cover" />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[14px] font-semibold text-ink">{p.title}</span>
                                <span className="block truncate text-[12px] text-ink-3">
                                  {v.name} · {tenge(p.pricePerPerson)}
                                </span>
                              </span>
                              <span className="shrink-0 rounded-full bg-ink px-2.5 py-1 text-[11.5px] font-semibold text-white t-num">
                                {p.badge}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* 3. Блюда и позиции меню */}
                  {results.matchedDishes.length > 0 && (
                    <section>
                      <h2 className="mb-2.5 flex items-center gap-1.5 text-[13px] font-semibold text-ink-2">
                        <UtensilsCrossed className="size-3.5" /> В меню и прайсах
                      </h2>
                      <div className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface shadow-[var(--shadow-hairline)]">
                        {results.matchedDishes.map((d, i) => (
                          <button
                            key={`${d.venue.id}-${i}`}
                            type="button"
                            onClick={() => goVenue(d.venue)}
                            className="press flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                          >
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[14px] font-semibold text-ink">{d.name}</span>
                              <span className="block truncate text-[12px] text-ink-3">
                                {d.venue.name} · {d.section}
                              </span>
                            </span>
                            <span className="shrink-0 text-[13.5px] font-semibold text-ink t-num">
                              {tenge(d.price)}
                            </span>
                          </button>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* 4. Вечерние боксы */}
                  {results.matchedDrops.length > 0 && (
                    <section>
                      <h2 className="mb-2.5 flex items-center gap-1.5 text-[13px] font-semibold text-ink-2">
                        <Package className="size-3.5 text-[#d97706]" /> Вечерние боксы −65%
                      </h2>
                      <div className="space-y-2">
                        {results.matchedDrops.map((d) => {
                          const v = venueById[d.venueId];
                          return (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() => {
                                haptic(6);
                                onClose();
                                if (onOpenDrop) onOpenDrop(d);
                                else openPage.venue(v);
                              }}
                              className="press flex w-full items-center gap-3 rounded-[20px] bg-surface p-3 text-left shadow-[var(--shadow-hairline)]"
                            >
                              <Img src={d.photo} w={112} h={112} className="size-12 shrink-0 rounded-[13px] object-cover" />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[14px] font-semibold text-ink">{d.title}</span>
                                <span className="block truncate text-[12px] text-ink-3">
                                  {v.name} · {tenge(d.dropPrice)} вместо {tenge(d.originalPrice)}
                                </span>
                              </span>
                              <ChevronRight className="size-4 shrink-0 text-ink-3" />
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* 5. Афиша */}
                  {results.matchedEvents.length > 0 && (
                    <section>
                      <h2 className="mb-2.5 flex items-center gap-1.5 text-[13px] font-semibold text-ink-2">
                        <Calendar className="size-3.5 text-accent" /> Афиша
                      </h2>
                      <div className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface shadow-[var(--shadow-hairline)]">
                        {results.matchedEvents.map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => {
                              haptic(6);
                              onClose();
                              navigate("/?tab=events");
                            }}
                            className="press flex w-full items-center gap-3 p-3 text-left"
                          >
                            <Img src={ev.photo} w={112} h={112} className="size-12 shrink-0 rounded-[13px] object-cover" />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[14px] font-semibold text-ink">{ev.title}</span>
                              <span className="block truncate text-[12px] text-ink-3">
                                {ev.dayLabel} · {ev.time} · {ev.price === 0 ? "Бесплатно" : `от ${tenge(ev.price)}`}
                              </span>
                            </span>
                            <ChevronRight className="size-4 shrink-0 text-ink-3" />
                          </button>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppPortal>
  );
}
