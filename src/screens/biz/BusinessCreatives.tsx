import { AnimatePresence, motion } from "motion/react";
import { CalendarClock, Check, Clock, FileText, Image as ImageIcon, Send, ShieldCheck, Sparkles, Tag } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { venueById, venues } from "@/data/venues";
import { promosOfVenue } from "@/data/promos";
import { photo, type PhotoKey } from "@/data/images";
import {
  PALETTES,
  TEMPLATES,
  type CreativeSpec,
  type Format,
  type PaletteId,
} from "@/data/creatives";
import { studioFor, type StudioData } from "@/data/studio";
import { CreativeCanvas } from "@/components/studio/CreativeCanvas";
import { Panel, Segmented } from "@/components/studio/kit";
import { ICON_STROKE, ProgressiveBlur, VenueAvatar, spring, toast } from "@/components/ui";
import { userStore } from "@/lib/store";
import {
  DURATION_OPTIONS,
  POST_TAGS,
  applyVenueOverride,
  bizActions,
  businessStore,
  formatDuration,
  isoDateOffset,
  useVenueScheduledPosts,
  type DurationHours,
} from "@/lib/businessStore";
import { cx, haptic } from "@/lib/utils";
import { BusinessDashboard } from "./BusinessDashboard";

const EXTRA_PHOTOS: Record<StudioData["vertical"], PhotoKey[]> = {
  food: ["pizza", "pasta", "steakFries", "brunchTable", "cocktailsTrio", "terraceHall", "cafeNight"],
  service: ["spaPool", "makeup", "detailing", "carwash3", "barber", "gaming2"],
  retail: ["hoodie1", "blazer1", "nike1", "adidas1", "nb1", "coat1", "denim1"],
};

const TIME_SLOTS = ["11:00", "14:00", "17:00", "19:00", "21:00"] as const;
const WEEKDAYS = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];

function buildDays() {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return {
      iso: isoDateOffset(i),
      label: i === 0 ? "Сегодня" : i === 1 ? "Завтра" : `${WEEKDAYS[d.getDay()]}, ${d.getDate()}`,
    };
  });
}

function makeDefaultSpec(venue: ReturnType<typeof applyVenueOverride>): CreativeSpec {
  const p = promosOfVenue(venue.id)[0];
  return {
    template: "editorial",
    format: "4:5",
    palette: "noir",
    photo: p?.photo ?? venue.photos[0],
    brand: venue.name,
    headline: p?.title ?? `Специально в ${venue.name}`,
    sub: p?.subtitle ?? venue.why,
    badge: p?.badge ?? "−25%",
    meta: p?.schedule ?? venue.hours,
  };
}

/**
 * Креативы для бизнеса (вместо Карты в нижнем баре):
 * — чистый конструктор из Studio без лишних сложностей;
 * — кнопки длительности размещения на Hostess (6 ч / 12 ч / 24 ч / 3 дня / 7 дней);
 * — моментальная отправка в Hostess или постановка в календарь-очередь на дашборде.
 */
export function BusinessCreatives({
  onOpenAi,
  seedHeadline,
  seedBadge,
  onClearSeed,
}: {
  onOpenAi: (scenario?: string) => void;
  seedHeadline?: string;
  seedBadge?: string;
  onClearSeed?: () => void;
}) {
  const [params, setParams] = useSearchParams();
  const scroller = useRef<HTMLDivElement>(null);
  const [subTab, setSubTab] = useState<"create" | "queue">(() =>
    params.get("view") === "queue" ? "queue" : "create",
  );
  const activeVenueId = businessStore.use((s) => s.activeVenueId);
  const overrides = businessStore.use((s) => s.overrides);
  const allBookings = userStore.use((s) => s.bookings);
  const rawVenue = venueById[activeVenueId] ?? venues[0];
  const venue = useMemo(() => applyVenueOverride(rawVenue, overrides), [rawVenue, overrides]);
  const d = useMemo(() => studioFor(venue), [venue]);
  const promos = useMemo(() => promosOfVenue(venue.id), [venue.id]);
  const queueCount = useVenueScheduledPosts(venue.id).filter((p) => p.status !== "ended").length;
  const pendingBookings = useMemo(
    () => allBookings.filter((b) => b.venueId === venue.id && b.status === "whatsapp_sent").length,
    [allBookings, venue.id],
  );

  useEffect(() => {
    if (params.get("view") === "queue") {
      setSubTab("queue");
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  const [spec, setSpec] = useState<CreativeSpec>(() => makeDefaultSpec(venue));
  const [durationHours, setDurationHours] = useState<DurationHours>(24);
  const [mode, setMode] = useState<"now" | "schedule">("now");
  const [dateIso, setDateIso] = useState<string>(() => isoDateOffset(1));
  const [startTime, setStartTime] = useState<string>("18:00");
  const [priceStr, setPriceStr] = useState<string>(String(promos[0]?.pricePerPerson ?? venue.avgCheck));
  const [tags, setTags] = useState<string[]>(["Акция дня"]);

  // Демо-модерация: посты «На проверке» через несколько секунд одобряются и уходят в ленту/очередь
  useEffect(() => {
    const t = setInterval(() => {
      const approved = bizActions.processReviews();
      approved.forEach((p) =>
        toast({
          title: p.status === "live" ? "Пост прошёл проверку и уже в ленте" : "Пост прошёл проверку · в очереди",
          body: p.spec.headline,
          image: p.spec.photo,
        }),
      );
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const days = useMemo(() => buildDays(), []);

  useEffect(() => {
    setSpec(makeDefaultSpec(venue));
    setPriceStr(String(promos[0]?.pricePerPerson ?? venue.avgCheck));
  }, [venue.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (seedHeadline) {
      setSpec((s) => ({
        ...s,
        headline: seedHeadline,
        badge: seedBadge ?? s.badge,
      }));
      onClearSeed?.();
    }
  }, [seedHeadline, seedBadge, onClearSeed]);

  const set = (patch: Partial<CreativeSpec>) => setSpec((s) => ({ ...s, ...patch }));

  const photoChoices = useMemo(() => {
    const extra = EXTRA_PHOTOS[d.vertical].map((k) => photo(k));
    return Array.from(new Set([...venue.photos, ...extra])).slice(0, 8);
  }, [venue.photos, d.vertical]);

  const handlePublish = (asDraft = false) => {
    haptic(14);
    const now = new Date();
    const currentHm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const targetDate = mode === "now" ? isoDateOffset(0) : dateIso;
    const targetTime = mode === "now" ? currentHm : startTime;

    bizActions.addScheduledPost({
      venueId: venue.id,
      spec: { ...spec, brand: venue.name },
      price: Number(priceStr) || venue.avgCheck,
      durationHours,
      dateIso: targetDate,
      startTime: targetTime,
      status: asDraft ? "draft" : "review",
      reviewAt: asDraft ? undefined : Date.now(),
      publishNow: mode === "now",
      tags,
      caption: `${spec.headline} — ${spec.sub}`,
    });

    toast({
      title: asDraft ? "Черновик сохранён" : "Пост отправлен на проверку",
      body: asDraft
        ? "Найдёте его в «Очереди» → Черновики"
        : mode === "now"
          ? `После проверки (~1 мин) сразу в ленте на ${formatDuration(durationHours)}`
          : `После проверки встанет в очередь на ${targetDate.split("-").reverse().slice(0, 2).join(".")} ${targetTime}`,
      image: spec.photo,
    });
    setSubTab("queue");
    scroller.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div ref={scroller} className="scroll-y no-scrollbar h-full bg-canvas pb-nav">
      <header className="sticky top-0 z-20">
        <ProgressiveBlur edge="top" height={126} tint="#faf9f6" />
        <div className="relative px-5 pb-3 pt-safe">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="t-display">Креативы</h1>
              <div className="text-[12px] text-ink-3">{venue.name} · посты, очередь и брони</div>
            </div>
            <VenueAvatar venue={venue} size={36} ring />
          </div>

          <div className="mt-3 flex rounded-[16px] bg-stone/90 p-1 backdrop-blur-md">
            {(
              [
                { id: "create", label: "Создать пост" },
                { id: "queue", label: "Очередь и брони", count: queueCount + pendingBookings },
              ] as const
            ).map((t) => {
              const on = subTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    haptic(5);
                    setSubTab(t.id);
                    scroller.current?.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className={cx(
                    "relative flex-1 rounded-[12px] py-2 text-[12.5px] font-semibold transition-colors",
                    on ? "text-ink" : "text-ink-3",
                  )}
                >
                  {on && (
                    <motion.span
                      layoutId="biz-cr-subtab"
                      transition={spring.base}
                      className="absolute inset-0 rounded-[12px] bg-surface shadow-[var(--shadow-soft)]"
                    />
                  )}
                  <span className="relative inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
                    {t.label}
                    {"count" in t && t.count > 0 && (
                      <span className={cx("text-[11px] t-num", on ? "text-[#800020]" : "text-ink-3")}>
                        {t.count}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <div className="px-5 pt-1">
        <AnimatePresence mode="wait">
          {subTab === "queue" ? (
            <motion.div
              key="queue"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              <BusinessDashboard
                embedded
                onOpenAi={onOpenAi}
                onCreatePost={() => {
                  setSubTab("create");
                  scroller.current?.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            </motion.div>
          ) : (
            <motion.div
              key="create"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
        {/* Превью креатива */}
        <Panel className="!p-3">
          <div
            className="mx-auto"
            style={{ maxWidth: spec.format === "9:16" ? 210 : spec.format === "1:1" ? 276 : 256 }}
          >
            <motion.div
              key={spec.template + spec.format + spec.palette}
              initial={{ opacity: 0.5, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            >
              <CreativeCanvas spec={spec} className="shadow-[0_20px_40px_-20px_rgb(18_19_22/0.45)]" />
            </motion.div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 px-1">
            <span className="text-[12.5px] font-semibold text-ink-2">Формат</span>
            <Segmented
              value={spec.format}
              onChange={(f: Format) => set({ format: f })}
              layoutId="biz-cr-format"
              options={(["4:5", "9:16", "1:1"] as Format[]).map((f) => ({ id: f, label: f }))}
            />
          </div>
        </Panel>

        {/* Шаблоны */}
        <div>
          <h2 className="t-headline mb-2">Шаблон</h2>
          <div className="rail -mx-5 gap-2 px-5 pb-1">
            {TEMPLATES.slice(0, 7).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  haptic(5);
                  set({ template: t.id, format: t.formats.includes(spec.format) ? spec.format : t.formats[0] });
                }}
                className="press w-[84px] shrink-0 text-left"
              >
                <div
                  className={cx(
                    "overflow-hidden rounded-[12px] ring-2 ring-offset-2 ring-offset-canvas transition-shadow",
                    spec.template === t.id ? "ring-ink" : "ring-transparent",
                  )}
                >
                  <CreativeCanvas spec={{ ...spec, template: t.id, format: "4:5" }} photoWidth={180} rounded={false} />
                </div>
                <div
                  className={cx(
                    "mt-1 truncate text-[11.5px]",
                    spec.template === t.id ? "font-semibold text-ink" : "text-ink-3",
                  )}
                >
                  {t.name}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Текст, бейдж выгоды, палитра и фото */}
        <Panel className="space-y-3.5">
          <div>
            <label className="mb-1 block text-[12px] font-semibold text-ink-2">Заголовок акции</label>
            <input
              value={spec.headline}
              onChange={(e) => set({ headline: e.target.value })}
              placeholder="Например: Скидка −25% на всё меню"
              className="h-11 w-full rounded-[14px] bg-paper px-3.5 text-[14px] font-medium text-ink"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-ink-2">Выгода (бейдж)</label>
              <input
                value={spec.badge}
                onChange={(e) => set({ badge: e.target.value })}
                placeholder="−30% / 1+1"
                className="h-11 w-full rounded-[14px] bg-paper px-3.5 text-[14px] font-semibold text-ink t-num"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-ink-2">Цена в ленте (₸)</label>
              <input
                type="number"
                value={priceStr}
                onChange={(e) => setPriceStr(e.target.value)}
                className="h-11 w-full rounded-[14px] bg-paper px-3.5 text-[14px] font-semibold text-ink t-num"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-semibold text-ink-2">Короткое описание</label>
            <input
              value={spec.sub}
              onChange={(e) => set({ sub: e.target.value })}
              placeholder="Что входит и кому подойдёт"
              className="h-10 w-full rounded-[14px] bg-paper px-3.5 text-[13.5px] text-ink"
            />
          </div>

          {/* Палитра */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-[12px]">
              <span className="font-semibold text-ink-2">Палитра</span>
              <span className="text-ink-3">{PALETTES[spec.palette].name}</span>
            </div>
            <div className="flex gap-2">
              {(Object.keys(PALETTES) as PaletteId[]).map((k) => {
                const pal = PALETTES[k];
                const on = spec.palette === k;
                return (
                  <button
                    key={k}
                    type="button"
                    aria-label={pal.name}
                    onClick={() => {
                      haptic(4);
                      set({ palette: k });
                    }}
                    className={cx(
                      "press grid size-8 place-items-center rounded-full ring-2 ring-offset-2 ring-offset-surface",
                      on ? "ring-ink" : "ring-transparent",
                    )}
                    style={{ background: pal.bg }}
                  >
                    {on && <Check className="size-3.5" style={{ color: pal.ink }} strokeWidth={2.6} />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Фото */}
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-ink-2">
              <ImageIcon className="size-3.5 text-ink-3" strokeWidth={ICON_STROKE} /> Фотография
            </div>
            <div className="rail -mx-4 gap-2 px-4">
              {photoChoices.map((url, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    haptic(4);
                    set({ photo: url });
                  }}
                  className={cx(
                    "press size-14 shrink-0 overflow-hidden rounded-[12px] ring-2 ring-offset-1 ring-offset-surface",
                    spec.photo === url ? "ring-ink" : "ring-transparent",
                  )}
                >
                  <img src={`${url}?auto=format&fit=crop&w=140&h=140&q=70`} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </Panel>

        {/* Метки поста */}
        <Panel className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[14px] font-semibold text-ink">
              <Tag className="size-4 text-[#800020]" strokeWidth={ICON_STROKE} />
              Метки
            </div>
            <span className="text-[12px] text-ink-3">до 3 · видны гостям в фильтрах</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {POST_TAGS.map((t) => {
              const on = tags.includes(t);
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    haptic(4);
                    setTags((cur) => (on ? cur.filter((x) => x !== t) : cur.length >= 3 ? [...cur.slice(1), t] : [...cur, t]));
                  }}
                  className={cx(
                    "press inline-flex h-8 items-center gap-1 rounded-full px-3 text-[12px] font-semibold transition-colors",
                    on ? "bg-ink text-white" : "bg-paper text-ink-2",
                  )}
                >
                  {on && <Check className="size-3" strokeWidth={2.8} />}
                  {t}
                </button>
              );
            })}
          </div>
        </Panel>

        {/* Кнопки длительности: сколько пост будет висеть в Hostess */}
        <Panel className="space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[14px] font-semibold text-ink">
              <Clock className="size-4 text-[#800020]" strokeWidth={ICON_STROKE} />
              Сколько пост висит в Hostess
            </div>
            <span className="text-[12px] font-semibold text-[#800020] t-num">{formatDuration(durationHours)}</span>
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {DURATION_OPTIONS.map((opt) => {
              const on = durationHours === opt.hours;
              return (
                <button
                  key={opt.hours}
                  type="button"
                  onClick={() => {
                    haptic(5);
                    setDurationHours(opt.hours);
                  }}
                  className={cx(
                    "press flex flex-col items-center justify-center rounded-[14px] py-2.5 text-center transition-colors",
                    on
                      ? "bg-[#800020] text-white shadow-[0_8px_18px_-8px_rgb(128_0_32/0.6)]"
                      : "bg-paper text-ink",
                  )}
                >
                  <span className="text-[13px] font-semibold leading-none t-num">{opt.short}</span>
                </button>
              );
            })}
          </div>

          {/* Когда отправить: сейчас или в очередь-календарь */}
          <div className="border-t border-line pt-3">
            <div className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-ink">
              <CalendarClock className="size-4 text-ink-2" strokeWidth={ICON_STROKE} />
              Когда опубликовать
            </div>
            <div className="flex rounded-[14px] bg-paper p-1">
              <button
                type="button"
                onClick={() => {
                  haptic(5);
                  setMode("now");
                }}
                className={cx(
                  "flex-1 rounded-[10px] py-2 text-[12.5px] font-semibold transition-colors",
                  mode === "now" ? "bg-surface text-ink shadow-[var(--shadow-soft)]" : "text-ink-3",
                )}
              >
                Отправить сейчас
              </button>
              <button
                type="button"
                onClick={() => {
                  haptic(5);
                  setMode("schedule");
                }}
                className={cx(
                  "flex-1 rounded-[10px] py-2 text-[12.5px] font-semibold transition-colors",
                  mode === "schedule" ? "bg-surface text-ink shadow-[var(--shadow-soft)]" : "text-ink-3",
                )}
              >
                В очередь (календарь)
              </button>
            </div>

            {mode === "schedule" && (
              <div className="mt-3 space-y-2.5">
                <div className="rail -mx-4 gap-1.5 px-4">
                  {days.map((day) => (
                    <button
                      key={day.iso}
                      type="button"
                      onClick={() => {
                        haptic(4);
                        setDateIso(day.iso);
                      }}
                      className={cx(
                        "press shrink-0 rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors",
                        dateIso === day.iso ? "bg-ink text-white" : "bg-paper text-ink-2",
                      )}
                    >
                      {day.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {TIME_SLOTS.map((tm) => (
                    <button
                      key={tm}
                      type="button"
                      onClick={() => {
                        haptic(4);
                        setStartTime(tm);
                      }}
                      className={cx(
                        "press rounded-[11px] py-2 text-center text-[12px] font-semibold t-num transition-colors",
                        startTime === tm ? "bg-ink text-white" : "bg-paper text-ink",
                      )}
                    >
                      {tm}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Panel>

        {/* Путь поста — чтобы было понятно, что произойдёт после нажатия */}
        <div className="flex items-center justify-between gap-1 rounded-[16px] bg-surface px-3 py-2.5 text-[11px] font-semibold text-ink-3 shadow-[var(--shadow-hairline)]">
          {["Черновик", "Проверка", mode === "now" ? "Сразу в ленту" : "Очередь", "Завершён"].map((st, i, arr) => (
            <span key={st} className="flex items-center gap-1">
              <span
                className={cx(
                  "grid size-4 place-items-center rounded-full text-[9.5px] t-num",
                  i === 0 ? "bg-ink text-white" : "bg-paper text-ink-2",
                )}
              >
                {i + 1}
              </span>
              <span className={i === 0 ? "text-ink" : undefined}>{st}</span>
              {i < arr.length - 1 && <span className="ml-0.5 text-ink-3/60">→</span>}
            </span>
          ))}
        </div>

        {/* Главные кнопки: черновик и отправка на проверку */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => handlePublish(true)}
            className="press flex h-[54px] shrink-0 items-center justify-center gap-1.5 rounded-[18px] bg-stone px-4 text-[14px] font-semibold text-ink"
          >
            <FileText className="size-4" strokeWidth={2} />
            Черновик
          </button>
          <button
            type="button"
            onClick={() => handlePublish(false)}
            className="press flex h-[54px] min-w-0 flex-1 items-center justify-center gap-2 rounded-[18px] bg-ink text-[14.5px] font-semibold text-white shadow-[0_16px_32px_-16px_rgb(18_19_22/0.75)]"
          >
            {mode === "now" ? <Send className="size-4 shrink-0" strokeWidth={2.1} /> : <Sparkles className="size-4 shrink-0" strokeWidth={2.1} />}
            <span className="truncate">{mode === "now" ? "Опубликовать" : "Запланировать"} · {formatDuration(durationHours)}</span>
          </button>
        </div>
        <p className="flex items-center justify-center gap-1 text-center text-[11.5px] text-ink-3">
          <ShieldCheck className="size-3.5" strokeWidth={ICON_STROKE} /> Каждый пост проходит быструю проверку Hostess (~1 мин)
        </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
