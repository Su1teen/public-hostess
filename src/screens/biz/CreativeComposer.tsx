import { motion, type MotionValue } from "motion/react";
import { CalendarClock, Check, ChevronLeft, Clock, FileText, Send, ShieldCheck, Sparkles, Tag, X } from "lucide-react";
import { useMemo, useState } from "react";
import { venueById, venues } from "@/data/venues";
import { promosOfVenue } from "@/data/promos";
import { photo, sized, type PhotoKey } from "@/data/images";
import { PALETTES, TEMPLATES, type CreativeSpec, type Format, type PaletteId } from "@/data/creatives";
import { studioFor, type StudioData } from "@/data/studio";
import { CreativeCanvas } from "@/components/studio/CreativeCanvas";
import { Panel, Segmented } from "@/components/studio/kit";
import { AppPortal, ICON_STROKE, spring, toast } from "@/components/ui";
import {
  DURATION_OPTIONS,
  POST_TAGS,
  applyVenueOverride,
  bizActions,
  businessStore,
  formatDuration,
  isoDateOffset,
  type DurationHours,
  type PostKind,
} from "@/lib/businessStore";
import { cx, haptic } from "@/lib/utils";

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

const KINDS: { id: PostKind; label: string }[] = [
  { id: "post", label: "Пост" },
  { id: "story", label: "Сторис" },
];

/**
 * Создание публикации как в Instagram: экран выезжает слева (плюс или свайп),
 * шаг 1 — фото и переключатель «Пост / Сторис», шаг 2 — оформление и публикация.
 */
export function CreativeComposer({
  x,
  initialKind = "post",
  seed,
  onClose,
}: {
  /** Сдвиг экрана: родитель ведёт его за пальцем при свайпе */
  x: MotionValue<number>;
  initialKind?: PostKind;
  /** Готовый заголовок от Hostess AI — сразу открываем оформление */
  seed?: { headline: string; badge?: string };
  onClose: () => void;
}) {
  const activeVenueId = businessStore.use((s) => s.activeVenueId);
  const overrides = businessStore.use((s) => s.overrides);
  const rawVenue = venueById[activeVenueId] ?? venues[0];
  const venue = useMemo(() => applyVenueOverride(rawVenue, overrides), [rawVenue, overrides]);
  const d = useMemo(() => studioFor(venue), [venue]);

  const [step, setStep] = useState<"media" | "edit">(seed ? "edit" : "media");
  const [kind, setKind] = useState<PostKind>(initialKind);
  const isStory = kind === "story";
  const [postFormat, setPostFormat] = useState<Format>("4:5");
  const [draft, setDraft] = useState<CreativeSpec>(() => {
    const base = makeDefaultSpec(venue);
    return seed ? { ...base, headline: seed.headline, badge: seed.badge ?? base.badge } : base;
  });
  const templates = useMemo(
    () => TEMPLATES.filter((t) => t.formats.includes(isStory ? "9:16" : postFormat)),
    [isStory, postFormat],
  );
  // Формат следует за типом публикации; если шаблон его не умеет — берём первый подходящий
  const spec: CreativeSpec = {
    ...draft,
    format: isStory ? "9:16" : postFormat,
    template: templates.some((t) => t.id === draft.template) ? draft.template : templates[0].id,
  };
  const set = (patch: Partial<CreativeSpec>) => setDraft((s) => ({ ...s, ...patch }));

  const [durationHours, setDurationHours] = useState<DurationHours>(24);
  const [mode, setMode] = useState<"now" | "schedule">("now");
  const [dateIso, setDateIso] = useState<string>(() => isoDateOffset(1));
  const [startTime, setStartTime] = useState<string>("18:00");
  const [priceStr, setPriceStr] = useState<string>(() =>
    String(promosOfVenue(venue.id)[0]?.pricePerPerson ?? venue.avgCheck),
  );
  const [tags, setTags] = useState<string[]>(["Акция дня"]);
  const days = useMemo(() => buildDays(), []);

  const photoChoices = useMemo(() => {
    const extra = EXTRA_PHOTOS[d.vertical].map((k) => photo(k));
    return Array.from(
      new Set([draft.photo, ...venue.photos, ...promosOfVenue(venue.id).map((p) => p.photo), ...extra]),
    ).slice(0, 12);
    // Порядок галереи не должен прыгать при выборе другого фото
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [venue, d.vertical]);

  const switchKind = (next: PostKind) => {
    if (next === kind) return;
    haptic(6);
    setKind(next);
  };

  const handlePublish = (asDraft = false) => {
    haptic(14);
    const now = new Date();
    const currentHm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const targetDate = mode === "now" ? isoDateOffset(0) : dateIso;
    const targetTime = mode === "now" ? currentHm : startTime;

    bizActions.addScheduledPost({
      kind,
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
      title: asDraft ? "Черновик сохранён" : isStory ? "Сторис отправлена на проверку" : "Пост отправлен на проверку",
      body: asDraft
        ? "Найдёте его в «Очереди» → Черновики"
        : mode === "now"
          ? `После проверки (~1 мин) сразу ${isStory ? "в сторис" : "в ленте"} на ${formatDuration(durationHours)}`
          : `После проверки встанет в очередь на ${targetDate.split("-").reverse().slice(0, 2).join(".")} ${targetTime}`,
      image: spec.photo,
    });
    onClose();
  };

  return (
    <AppPortal>
      <motion.div
        role="dialog"
        aria-label={isStory ? "Новая сторис" : "Новый пост"}
        style={{ x }}
        className="absolute inset-0 z-[120] flex flex-col bg-canvas shadow-[12px_0_40px_-16px_rgb(18_19_22/0.3)]"
      >
        <header className="grid shrink-0 grid-cols-[92px_1fr_92px] items-center px-4 pb-3 pt-safe">
          <button
            type="button"
            onClick={() => (step === "edit" ? setStep("media") : onClose())}
            aria-label={step === "edit" ? "Назад к фото" : "Закрыть"}
            className="press grid size-10 place-items-center rounded-full bg-stone text-ink"
          >
            {step === "edit" ? (
              <ChevronLeft className="size-5" strokeWidth={2} />
            ) : (
              <X className="size-[18px]" strokeWidth={2} />
            )}
          </button>
          <h2 className="text-center text-[16px] font-semibold tracking-[-0.015em]">
            {isStory ? "Новая сторис" : "Новый пост"}
          </h2>
          {step === "media" ? (
            <button
              type="button"
              onClick={() => {
                haptic(8);
                setStep("edit");
              }}
              className="press ml-auto h-10 rounded-full bg-ink px-4 text-[13.5px] font-semibold text-white"
            >
              Далее
            </button>
          ) : (
            <span />
          )}
        </header>

        {step === "media" ? (
          <>
            {/* Свайп по превью переключает Пост ↔ Сторис */}
            <motion.div
              className="grid min-h-0 flex-1 touch-pan-y place-items-center px-5"
              onPanEnd={(_, i) => {
                if (Math.abs(i.offset.x) < 40 || Math.abs(i.offset.x) < Math.abs(i.offset.y)) return;
                switchKind(i.offset.x < 0 ? "story" : "post");
              }}
            >
              <motion.div
                key={kind}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="w-full"
                style={{ maxWidth: isStory ? "min(230px, 25dvh)" : "min(300px, 35dvh)" }}
              >
                <CreativeCanvas spec={spec} className="shadow-[0_20px_40px_-20px_rgb(18_19_22/0.45)]" />
              </motion.div>
            </motion.div>

            <div className="shrink-0 px-5 pt-4">
              <div className="mb-2.5 text-[13.5px] font-semibold text-ink-2">Фотографии заведения</div>
              <div className="grid grid-cols-4 gap-1.5">
                {photoChoices.map((url, i) => {
                  const on = draft.photo === url;
                  return (
                    <button
                      key={url}
                      type="button"
                      aria-label={`Фото ${i + 1}`}
                      aria-pressed={on}
                      onClick={() => {
                        haptic(4);
                        set({ photo: url });
                      }}
                      className={cx(
                        "press relative h-[76px] overflow-hidden rounded-[14px] bg-stone",
                        on && "ring-2 ring-[#800020] ring-offset-2 ring-offset-canvas",
                      )}
                    >
                      <img src={sized(url, 180, 160)} alt="" className="size-full object-cover" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex shrink-0 justify-center pt-5" style={{ paddingBottom: "calc(var(--sab) + 18px)" }}>
              <div role="tablist" aria-label="Тип публикации" className="flex rounded-full bg-ink p-1">
                {KINDS.map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    role="tab"
                    aria-selected={kind === k.id}
                    onClick={() => switchKind(k.id)}
                    className={cx(
                      "relative h-10 w-[104px] rounded-full text-[13.5px] font-semibold transition-colors",
                      kind === k.id ? "text-ink" : "text-white/70",
                    )}
                  >
                    {kind === k.id && (
                      <motion.span
                        layoutId="composer-kind"
                        transition={spring.snappy}
                        className="absolute inset-0 rounded-full bg-white"
                      />
                    )}
                    <span className="relative">{k.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div
            className="scroll-y no-scrollbar min-h-0 flex-1 space-y-4 px-5"
            style={{ paddingBottom: "calc(var(--sab) + 24px)" }}
          >
            {/* Превью креатива */}
            <Panel className="!p-3">
              <div className="mx-auto" style={{ maxWidth: isStory ? 190 : postFormat === "1:1" ? 276 : 256 }}>
                <CreativeCanvas spec={spec} className="shadow-[0_20px_40px_-20px_rgb(18_19_22/0.45)]" />
              </div>
              {!isStory && (
                <div className="mt-3 flex items-center justify-between gap-2 px-1">
                  <span className="text-[12.5px] font-semibold text-ink-2">Формат</span>
                  <Segmented
                    value={postFormat}
                    onChange={(f: Format) => setPostFormat(f)}
                    layoutId="biz-cr-format"
                    options={(["4:5", "1:1"] as Format[]).map((f) => ({ id: f, label: f }))}
                  />
                </div>
              )}
            </Panel>

            {/* Шаблоны */}
            <div>
              <h2 className="t-headline mb-2">Шаблон</h2>
              <div className="rail -mx-5 gap-2 px-5 pb-1">
                {templates.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      haptic(5);
                      set({ template: t.id });
                    }}
                    className="press w-[84px] shrink-0 text-left"
                  >
                    <div
                      className={cx(
                        "overflow-hidden rounded-[12px] ring-2 ring-offset-2 ring-offset-canvas transition-shadow",
                        spec.template === t.id ? "ring-ink" : "ring-transparent",
                      )}
                    >
                      <CreativeCanvas
                        spec={{ ...spec, template: t.id, format: isStory ? "9:16" : "4:5" }}
                        photoWidth={180}
                        rounded={false}
                      />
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
                  <label className="mb-1 block text-[12px] font-semibold text-ink-2">Цена (₸)</label>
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
                        setTags((cur) =>
                          on ? cur.filter((x) => x !== t) : cur.length >= 3 ? [...cur.slice(1), t] : [...cur, t],
                        );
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
                  {isStory ? "Сколько висит сторис" : "Сколько пост висит в Hostess"}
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
                        on ? "bg-[#800020] text-white shadow-[0_8px_18px_-8px_rgb(128_0_32/0.6)]" : "bg-paper text-ink",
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
              {[
                "Черновик",
                "Проверка",
                mode === "now" ? (isStory ? "Сторис" : "Сразу в ленту") : "Очередь",
                "Завершён",
              ].map((st, i, arr) => (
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
                {mode === "now" ? (
                  <Send className="size-4 shrink-0" strokeWidth={2.1} />
                ) : (
                  <Sparkles className="size-4 shrink-0" strokeWidth={2.1} />
                )}
                <span className="truncate">
                  {mode === "now" ? "Опубликовать" : "Запланировать"} · {formatDuration(durationHours)}
                </span>
              </button>
            </div>
            <p className="flex items-center justify-center gap-1 text-center text-[11.5px] text-ink-3">
              <ShieldCheck className="size-3.5" strokeWidth={ICON_STROKE} /> Каждая публикация проходит быструю проверку
              Hostess (~1 мин)
            </p>
          </div>
        )}
      </motion.div>
    </AppPortal>
  );
}
