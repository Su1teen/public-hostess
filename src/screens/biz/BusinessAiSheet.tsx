import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, CalendarCheck, Check, Clock, Image as ImageIcon, Layers, PieChart, PlusCircle, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { venueById, venues } from "@/data/venues";
import { DAYS, DAYS_FULL, DISH_CLASS, HOURS, WORDS, promoMath, studioFor, type PromoMath, type ScenarioId, type StudioData } from "@/data/studio";
import { AiWelcome, type AiSkill } from "@/components/AiWelcome";
import { AiMark, AppPortal, VenueAvatar, spring, toast } from "@/components/ui";
import { Bars, Delta, Heatmap, fmt, kzt, mln, pct } from "@/components/studio/kit";
import { UnitEconomics } from "@/components/studio/UnitEconomics";
import { applyVenueOverride, businessStore } from "@/lib/businessStore";
import { cx, haptic } from "@/lib/utils";

type Block =
  | { k: "text"; text: string }
  | { k: "metrics"; items: { label: string; value: string; delta?: number; invert?: boolean }[] }
  | { k: "dishes"; ids: string[] }
  | { k: "heat" }
  | { k: "unit"; title: string; init: PromoMath; badge: string }
  | { k: "trend"; rows: { label: string; value: number; note: string }[] };

/** Что умеет Hostess AI для бизнеса. «create» ведёт в редактор, остальное — разбор на данных. */
const BIZ_SKILLS: (AiSkill & { id: ScenarioId | "create"; chip: string })[] = [
  { id: "slot", label: "Найти пустые часы и потери", chip: "Пустые часы", Icon: Clock },
  { id: "combo", label: "Собрать комбо из слабых позиций", chip: "Комбо", Icon: Layers },
  { id: "unit", label: "Посчитать юнит-экономику", chip: "Юнит-экономика", Icon: PieChart },
  { id: "season", label: "Подсказать акцию на неделю", chip: "Акция недели", Icon: CalendarCheck },
  { id: "create", label: "Создать пост или сторис", chip: "Создать пост", Icon: PlusCircle },
];

type Msg = { id: string; role: "user" | "ai"; blocks: Block[] };

const uid = () => Math.random().toString(36).slice(2, 9);

function buildBusinessReply(id: ScenarioId, d: StudioData): { ask: string; blocks: Block[] } {
  const { v, kpi, slowSlot: s, peakSlot: pk, menu, vertical } = d;
  const W = WORDS[vertical];
  const byPop = [...menu].sort((a, b) => b.sold30 - a.sold30);
  const hero = menu.filter((x) => x.cls === "star").sort((a, b) => b.sold30 - a.sold30)[0] ?? byPop[0];
  const weak = menu.filter((x) => x.cls === "dog" || x.cls === "puzzle").sort((a, b) => a.sold30 - b.sold30)[0] ?? byPop[byPop.length - 1];
  const perHour = kpi.guestsMonth / 30 / 10;

  if (id === "slot") {
    const base = Math.max(24, Math.round(perHour * 2 * 4.3 * (s.load / 0.55)));
    const lost = Math.round((pk.load - s.load) * perHour * 2 * 4.3 * kpi.avgCheck);
    return {
      ask: `Где мы теряем выручку по часам?`,
      blocks: [
        {
          k: "text",
          text: `Самое пустое окно в «${v.name}» — ${DAYS_FULL[s.day]} с ${s.from}:00 до ${s.to}:00 (загрузка ${pct(s.load)} против ${pct(pk.load)} в пик). Недобор около ${mln(lost)} в месяц:`,
        },
        { k: "heat" },
        {
          k: "unit",
          title: `Тихий ${DAYS_FULL[s.day]} −25%`,
          badge: "−25%",
          init: {
            price: kpi.avgCheck,
            cost: Math.round(kpi.avgCheck * kpi.foodCost),
            discount: 0.25,
            baseUnits: base,
            uplift: 1.3,
            extraSpend: Math.round((kpi.avgCheck * 0.14) / 100) * 100,
            promoCost: 60000,
          },
        },
      ],
    };
  }

  if (id === "combo") {
    const comboPrice = Math.round(((hero.price + weak.price) * 0.85) / 100) * 100;
    return {
      ask: `Какие ${W.items} продаются хуже всего?`,
      blocks: [
        {
          k: "text",
          text: `Проверил ${menu.length} позиций по матрице маржа × спрос. Свяжите хит «${hero.name}» с «${weak.name}» в комбо за ${kzt(comboPrice)}:`,
        },
        { k: "dishes", ids: [hero.id, weak.id] },
        {
          k: "unit",
          title: `Комбо: ${hero.name} + ${weak.name}`,
          badge: "−15%",
          init: {
            price: hero.price + weak.price,
            cost: hero.cost + weak.cost,
            discount: 0.15,
            baseUnits: Math.max(20, Math.round(weak.sold30 * 0.9)),
            uplift: 1.6,
            extraSpend: 0,
            promoCost: 40000,
          },
        },
      ],
    };
  }

  if (id === "season") {
    return {
      ask: "Какая акция лучше зайдёт на этой неделе?",
      blocks: [
        {
          k: "text",
          text: "Спрос в Астане растёт на вечерние сеты и подарки. Вот запросы с максимальным ростом:",
        },
        {
          k: "trend",
          rows:
            vertical === "food"
              ? [
                  { label: "«ужин с видом»", value: 2.9, note: "×2,9" },
                  { label: "«сет на компанию»", value: 2.4, note: "×2,4" },
                  { label: "«бронь столика»", value: 2.1, note: "×2,1" },
                ]
              : [
                  { label: "«сезонная скидка»", value: 2.7, note: "×2,7" },
                  { label: "«подарочный сертификат»", value: 2.3, note: "×2,3" },
                  { label: "«новинки коллекции»", value: 1.9, note: "×1,9" },
                ],
        },
        {
          k: "text",
          text: `Рекомендую запустить пост в Hostess на 3 дня с чёткой выгодой и поставить его в очередь на ${DAYS[s.day]} ${s.from}:00.`,
        },
      ],
    };
  }

  return {
    ask: "Покажи юнит-экономику заведения",
    blocks: [
      { k: "text", text: `Ключевые цифры «${v.name}» за последний месяц:` },
      {
        k: "metrics",
        items: [
          { label: "Средний чек", value: kzt(kpi.avgCheck) },
          { label: "Себестоимость", value: pct(kpi.foodCost), invert: true },
          { label: "EBITDA", value: pct(kpi.ebitdaPct) },
          { label: "LTV / CAC", value: `${(kpi.ltv / Math.max(1, kpi.cac)).toFixed(1).replace(".", ",")}×` },
        ],
      },
      {
        k: "text",
        text: `Безубыточность — ${fmt(Math.ceil(kpi.breakevenGuests / 30))} ${W.guests}/день. Доля Hostess сейчас ${pct(kpi.hostessShare)} с ROMI ${kpi.romi.toFixed(1)}×.`,
      },
    ],
  };
}

/**
 * Глобальный ИИ-аналитик для бизнеса (открывается по центральной кнопке ИИ в BusinessNav).
 * Переносит аналитический ИИ из Studio прямо в рабочий поток владельца.
 */
export function BusinessAiSheet({
  open,
  initialScenario,
  onClose,
  onCreateCreative,
  onOpenComposer,
}: {
  open: boolean;
  initialScenario?: string;
  onClose: () => void;
  onCreateCreative: (headline: string, badge: string) => void;
  onOpenComposer: () => void;
}) {
  const activeVenueId = businessStore.use((s) => s.activeVenueId);
  const overrides = businessStore.use((s) => s.overrides);
  const rawVenue = venueById[activeVenueId] ?? venues[0];
  const venue = useMemo(() => applyVenueOverride(rawVenue, overrides), [rawVenue, overrides]);
  const d = useMemo(() => studioFor(venue), [venue]);

  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  const runScenario = (id: ScenarioId, customAsk?: string) => {
    const reply = buildBusinessReply(id, d);
    const userMsg: Msg = { id: uid(), role: "user", blocks: [{ k: "text", text: customAsk ?? reply.ask }] };
    setMessages((m) => [...m, userMsg]);
    setThinking(true);
    setTimeout(() => {
      setThinking(false);
      setMessages((m) => [...m, { id: uid(), role: "ai", blocks: reply.blocks }]);
      setTimeout(() => scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" }), 50);
    }, 520);
  };

  useEffect(() => {
    setMessages([]);
  }, [venue.id]);

  useEffect(() => {
    if (open && initialScenario) {
      const valid: ScenarioId[] = ["slot", "combo", "season", "unit"];
      const sc = valid.includes(initialScenario as ScenarioId) ? (initialScenario as ScenarioId) : "slot";
      runScenario(sc);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialScenario]);

  const pickSkill = (id: ScenarioId | "create") => {
    if (id !== "create") return runScenario(id);
    onClose();
    onOpenComposer();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q || thinking) return;
    haptic(6);
    setInput("");
    const l = q.toLowerCase();
    const sc: ScenarioId =
      l.includes("комбо") || l.includes("блюд") || l.includes("товар") || l.includes("меню")
        ? "combo"
        : l.includes("юнит") || l.includes("марж") || l.includes("эконом") || l.includes("прибыл")
          ? "unit"
          : l.includes("тренд") || l.includes("недел") || l.includes("акци")
            ? "season"
            : "slot";
    runScenario(sc, q);
  };

  return (
    <AppPortal>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[120] flex flex-col justify-end bg-ink/45 backdrop-blur-xs"
            onClick={onClose}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={spring.sheet}
              onClick={(e) => e.stopPropagation()}
              className="flex h-[88%] flex-col overflow-hidden rounded-t-[30px] bg-canvas shadow-2xl"
            >
              {/* Шапка шторки */}
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#800020] text-white">
                    <AiMark size={18} tone="dark" thinking={thinking} />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[15.5px] font-semibold tracking-[-0.015em] text-ink">
                      Hostess AI
                    </div>
                    <div className="flex items-center gap-1.5 text-[12px] text-ink-3">
                      <VenueAvatar venue={venue} size={14} />
                      <span className="truncate">{venue.name}</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Закрыть"
                  className="press grid size-9 place-items-center rounded-full bg-paper text-ink"
                >
                  <X className="size-4" strokeWidth={2} />
                </button>
              </div>

              {/* Быстрые аналитические запросы */}
              {messages.length > 0 && (
                <div className="rail gap-1.5 border-b border-line px-5 py-2.5">
                  {BIZ_SKILLS.map((sk) => (
                    <button
                      key={sk.id}
                      type="button"
                      disabled={thinking}
                      onClick={() => {
                        haptic(5);
                        pickSkill(sk.id);
                      }}
                      className="press inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-surface px-3 text-[12px] font-semibold text-ink shadow-[var(--shadow-hairline)]"
                    >
                      <Sparkles className="size-3 text-[#800020]" />
                      {sk.chip}
                    </button>
                  ))}
                </div>
              )}

              {/* Сообщения */}
              <div ref={scroller} className="scroll-y no-scrollbar flex-1 space-y-3.5 px-4 py-4">
                {messages.length === 0 && (
                  <AiWelcome
                    skills={BIZ_SKILLS}
                    note={`Уже изучил «${venue.name}»: выручка ${mln(d.kpi.revenueMonth)} за месяц, загрузка по часам и все позиции.`}
                    onPick={(s) => pickSkill(s.id)}
                  />
                )}
                {messages.map((m) => (
                  <div key={m.id} className={cx("flex flex-col gap-2", m.role === "user" ? "items-end" : "items-start")}>
                    {m.blocks.map((b, i) => {
                      if (b.k === "text") {
                        return (
                          <div
                            key={i}
                            className={cx(
                              "max-w-[92%] rounded-[20px] px-4 py-3 text-[14px] leading-relaxed text-pretty",
                              m.role === "user"
                                ? "bg-ink text-white"
                                : "bg-surface text-ink shadow-[var(--shadow-hairline)]",
                            )}
                          >
                            {b.text}
                          </div>
                        );
                      }
                      if (b.k === "metrics") {
                        return (
                          <div key={i} className="grid w-full grid-cols-2 gap-2">
                            {b.items.map((it) => (
                              <div key={it.label} className="rounded-[16px] bg-surface p-3 shadow-[var(--shadow-hairline)]">
                                <div className="text-[11.5px] text-ink-3">{it.label}</div>
                                <div className="mt-1 flex items-baseline gap-1.5 text-[18px] font-semibold text-ink t-num">
                                  {it.value}
                                  {it.delta !== undefined && <Delta value={it.delta} invert={it.invert} />}
                                </div>
                              </div>
                            ))}
                          </div>
                        );
                      }
                      if (b.k === "heat") {
                        return (
                          <div key={i} className="w-full rounded-[20px] bg-surface p-3.5 shadow-[var(--shadow-hairline)]">
                            <Heatmap heat={d.heat} days={DAYS} hours={HOURS} mark={d.slowSlot} />
                          </div>
                        );
                      }
                      if (b.k === "dishes") {
                        return (
                          <div key={i} className="w-full space-y-1.5">
                            {b.ids.map((did) => {
                              const item = d.menu.find((x) => x.id === did);
                              if (!item) return null;
                              const cls = DISH_CLASS[item.cls];
                              return (
                                <div
                                  key={did}
                                  className="flex items-center justify-between gap-2 rounded-[16px] bg-surface p-3 shadow-[var(--shadow-hairline)]"
                                >
                                  <div className="min-w-0">
                                    <div className="truncate text-[13.5px] font-semibold text-ink">{item.name}</div>
                                    <div className="text-[11.5px] text-ink-3 t-num">
                                      {kzt(item.price)} · {item.sold30} шт/мес · маржа {item.marginPct}%
                                    </div>
                                  </div>
                                  <span
                                    className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                                    style={{ background: `${cls.color}18`, color: cls.color }}
                                  >
                                    {cls.label}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        );
                      }
                      if (b.k === "trend") {
                        return (
                          <div key={i} className="w-full rounded-[20px] bg-surface p-3.5 shadow-[var(--shadow-hairline)]">
                            <Bars rows={b.rows} />
                          </div>
                        );
                      }
                      if (b.k === "unit") {
                        const res = promoMath(b.init);
                        return (
                          <div key={i} className="w-full space-y-2 rounded-[20px] bg-surface p-3.5 shadow-[var(--shadow-hairline)]">
                            <div className="text-[14px] font-semibold text-ink">{b.title}</div>
                            <UnitEconomics init={b.init} compact />
                            <button
                              type="button"
                              onClick={() => {
                                haptic(8);
                                onClose();
                                onCreateCreative(b.title, b.badge);
                                toast({
                                  title: "Передали расчёт в Креативы",
                                  body: `Прогноз прибыли: ${res.delta >= 0 ? "+" : ""}${mln(res.delta)}`,
                                });
                              }}
                              className="press flex h-11 w-full items-center justify-center gap-2 rounded-[15px] bg-[#800020] text-[13.5px] font-semibold text-white"
                            >
                              <ImageIcon className="size-4" strokeWidth={2} />
                              Собрать креатив по этой акции
                            </button>
                          </div>
                        );
                      }
                      return null;
                    })}
                  </div>
                ))}

                {thinking && (
                  <div className="inline-flex items-center gap-2 rounded-full bg-surface px-3.5 py-2 text-[12.5px] text-ink-2 shadow-[var(--shadow-hairline)]">
                    <Check className="size-3.5 animate-pulse text-[#800020]" />
                    Считаю метрики «{venue.name}»…
                  </div>
                )}
              </div>

              {/* Поле ввода */}
              <form
                onSubmit={handleSubmit}
                className="flex items-center gap-2 border-t border-line bg-canvas px-4 py-3"
                style={{ paddingBottom: "calc(var(--sab) + 12px)" }}
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Спросите про выручку, часы или скидку…"
                  className="h-11 flex-1 rounded-full bg-surface px-4 text-[14px] text-ink shadow-[var(--shadow-hairline)] placeholder:text-ink-3"
                />
                <button
                  type="submit"
                  aria-label="Отправить"
                  className="press grid size-11 shrink-0 place-items-center rounded-full bg-ink text-white"
                >
                  <ArrowUp className="size-4" strokeWidth={2.2} />
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppPortal>
  );
}
