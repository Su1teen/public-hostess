import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Calendar,
  ChevronDown,
  CreditCard,
  FileSpreadsheet,
  Image as ImageIcon,
  Megaphone,
  Sparkles,
  Wand2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { DAYS_FULL, WORDS, type ScenarioId } from "@/data/studio";
import type { CreativeSpec } from "@/data/creatives";
import { ICON_STROKE, Img, TokenCoin } from "@/components/ui";
import { AI_TOKEN_COST, studioStore, useStudioTokens, useVenueList } from "@/lib/studioStore";
import { cx, haptic, timeAgo } from "@/lib/utils";
import { Panel, fmt, kzt, mln } from "@/components/studio/kit";
import { CreativeCanvas } from "@/components/studio/CreativeCanvas";
import { useStudio, type Handoff, type TabId } from "./Studio";

type FilterKind = "all" | "ai" | "promos" | "creatives" | "billing";

type HistoryItem = {
  id: string;
  bucket: Exclude<FilterKind, "all">;
  kind: "ai_analysis" | "ai_creative" | "creative_saved" | "promo_campaign" | "promo_draft" | "publication" | "billing" | "file";
  title: string;
  subtitle: string;
  at: number;
  dateLabel?: string;
  status?: { label: string; tone: "live" | "done" | "scheduled" | "draft" };
  tokensDelta?: number;
  photo?: string;
  spec?: CreativeSpec;
  metrics?: { label: string; value: string; positive?: boolean }[];
  details?: string;
  channels?: string[];
  action?: { label: string; tab: TabId; handoff?: Handoff };
};

function groupLabel(at: number, now: number): "Сегодня" | "На этой неделе" | "Ранее" {
  const diff = now - at;
  if (diff < 1000 * 60 * 60 * 24) return "Сегодня";
  if (diff < 1000 * 60 * 60 * 24 * 7) return "На этой неделе";
  return "Ранее";
}

function formatWhen(at: number, now: number, fallback?: string): string {
  if (fallback) return fallback;
  const diff = now - at;
  if (diff < 1000 * 60 * 60 * 24) return timeAgo(at);
  return new Date(at).toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
}

function inferScenario(label: string): ScenarioId {
  const low = label.toLowerCase();
  if (/окну|окно|вторник|тих|час|загруз/.test(low)) return "slot";
  if (/меню|матриц|марж|комбо|балласт/.test(low)) return "combo";
  if (/декабр|сезон|праздник/.test(low)) return "season";
  if (/цен|чек|прайс/.test(low)) return "price";
  if (/юнит|экономик|прибыл/.test(low)) return "unit";
  if (/конкурент|сосед/.test(low)) return "rivals";
  if (/отзыв|рейтинг/.test(low)) return "reviews";
  return "slot";
}

export default function History() {
  const { d, go } = useStudio();
  const W = WORDS[d.vertical];
  const [filter, setFilter] = useState<FilterKind>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { logs, usedThisMonth } = useStudioTokens(d.v.id);
  const drafts = useVenueList("drafts", d.v.id);
  const creatives = useVenueList("creatives", d.v.id);
  const pubs = useVenueList("publications", d.v.id);
  const files = useVenueList("files", d.v.id);
  const rawLogs = studioStore.use((s) => s.tokenLogs);

  const now = useMemo(() => Date.now(), [drafts.length, creatives.length, pubs.length, files.length, rawLogs.length]);

  const items = useMemo<HistoryItem[]>(() => {
    const out: HistoryItem[] = [];
    const topItem = d.menu[0]?.name ?? W.item;
    const secondItem = d.menu[1]?.name ?? W.items;
    const menuGen = d.vertical === "retail" ? "каталога" : d.vertical === "service" ? "прайса" : "меню";
    const slowDay = DAYS_FULL[d.slowSlot.day];
    const slowWindow = `${d.slowSlot.from}:00–${d.slowSlot.to}:00`;

    // 1. Живые публикации (вышли в соцсети и Hostess в этой сессии)
    pubs.forEach((p) => {
      out.push({
        id: `pub-${p.id}`,
        bucket: "promos",
        kind: "publication",
        title: p.spec.headline,
        subtitle: `Публикация · ${p.channels.join(", ")}`,
        at: p.at,
        status: { label: "Опубликовано", tone: "live" },
        spec: p.spec,
        channels: p.channels,
        details: p.caption || `Креатив формата ${p.spec.format} опубликован в ${p.channels.join(", ")} (${p.when}).`,
        action: { label: "Открыть в креативах", tab: "creatives" },
      });
    });

    // 2. Живые черновики и запланированные акции
    drafts.forEach((dr) => {
      out.push({
        id: `draft-${dr.id}`,
        bucket: "promos",
        kind: "promo_draft",
        title: dr.title,
        subtitle: `${dr.mechanic} · ${dr.window}`,
        at: dr.createdAt,
        status:
          dr.status === "live"
            ? { label: "Идёт", tone: "live" }
            : dr.status === "scheduled"
              ? { label: "Запланирована", tone: "scheduled" }
              : { label: "Черновик", tone: "draft" },
        metrics: [
          { label: "Скидка", value: `−${dr.discount}%` },
          { label: "Прогноз гостей", value: `+${fmt(dr.forecast.guests)}` },
          {
            label: "Прогноз прибыли",
            value: `${dr.forecast.profitDelta >= 0 ? "+" : ""}${mln(dr.forecast.profitDelta)}`,
            positive: dr.forecast.profitDelta >= 0,
          },
        ],
        details: `Собрано в Studio на основе юнит-экономики. Точка безубыточности: +${Math.round(dr.forecast.breakevenUplift * 100)}% трафика.`,
        action: { label: "Собрать креатив", tab: "creatives", handoff: { to: "creatives", draftId: dr.id } },
      });
    });

    // 3. Сохранённые креативы пользователя
    creatives.forEach((c) => {
      out.push({
        id: `cr-${c.id}`,
        bucket: "creatives",
        kind: "creative_saved",
        title: c.spec.headline,
        subtitle: `Сохранённый креатив · ${c.spec.format}`,
        at: c.createdAt,
        spec: c.spec,
        details: `${c.spec.sub || c.spec.meta} · шаблон «${c.spec.template}». Готов к экспорту PNG и авто-публикации.`,
        action: { label: "Редактировать", tab: "creatives" },
      });
    });

    // 4. Загруженные файлы (POS, меню, выгрузки)
    files.forEach((f) => {
      out.push({
        id: `file-${f.id}`,
        bucket: "billing",
        kind: "file",
        title: f.name,
        subtitle: `Импорт данных · ${f.kind}`,
        at: f.at,
        details: f.found,
        action: { label: "К данным", tab: "data" },
      });
    });

    // 5. Лог генераций ИИ и операций с токенами (включая живые + сидированные под заведение)
    logs.forEach((tx) => {
      if (tx.category === "topup" || tx.category === "plan") {
        out.push({
          id: `tx-${tx.id}`,
          bucket: "billing",
          kind: "billing",
          title: tx.label,
          subtitle: tx.category === "plan" ? "Подписка Hostess Studio" : "Пополнение баланса токенов",
          at: tx.at,
          tokensDelta: tx.delta,
          details: `На баланс ${d.v.name} зачислено +${fmt(tx.delta)} токенов для генераций ИИ-аналитика и креативов.`,
          action: { label: "Управление подпиской", tab: "billing" },
        });
        return;
      }

      if (tx.category === "creative") {
        const isSeed = tx.id.startsWith("seed-");
        const isPhoto = /фото/i.test(tx.label);
        out.push({
          id: `tx-${tx.id}`,
          bucket: "creatives",
          kind: "ai_creative",
          title: isSeed ? (isPhoto ? `ИИ-обложка: «${topItem}»` : `ИИ-варианты баннера 4:5 · ${d.v.name}`) : tx.label,
          subtitle: isPhoto ? "Генерация фото для обложки акции" : "Генерация вариантов макета и текстов",
          at: tx.at,
          tokensDelta: tx.delta,
          photo: d.v.photos[isPhoto ? 0 : Math.min(1, d.v.photos.length - 1)],
          details: isPhoto
            ? `Подобрана студийная сцена и освещение под стиль ${d.v.name} с акцентом на «${topItem}».`
            : `Сгенерировано 3 варианта заголовков, бейджей и композиции для запуска в ленте Hostess и Instagram Stories.`,
          action: { label: "Открыть в креативах", tab: "creatives" },
        });
        return;
      }

      const isSeed = tx.id.startsWith("seed-");
      const scenarioId = inferScenario(tx.label);
      out.push({
        id: `tx-${tx.id}`,
        bucket: "ai",
        kind: "ai_analysis",
        title: isSeed
          ? tx.category === "menu"
            ? `Матрица ${menuGen}: маржа «${topItem}»`
            : `Разбор тихого окна: ${slowDay}, ${slowWindow}`
          : tx.label.replace(/^ИИ-аналитик:\s*/i, ""),
        subtitle: tx.category === "menu" ? "ИИ-разбор маржинальности и хитов" : "ИИ-аналитик Studio",
        at: tx.at,
        tokensDelta: tx.delta,
        details:
          tx.category === "menu"
            ? `Проанализированы позиции «${topItem}» и «${secondItem}»: выделены звёзды с высокой маржой и кандидаты в комбо-сеты.`
            : `Найдено окно низкой загрузки (${slowDay}, ${slowWindow}, ${Math.round(d.slowSlot.load * 100)}%) и рассчитана акция без просадки маржи.`,
        action: { label: "Повторить в ИИ", tab: "ai", handoff: { to: "ai", scenario: scenarioId, auto: true } },
      });
    });

    // 6. Исторические и текущие запущенные акции конкретного заведения (d.campaigns)
    d.campaigns.forEach((c, idx) => {
      const roi = c.spend ? (c.revenue - c.spend) / c.spend : 0;
      const daysBack = c.status === "live" ? 2 : 12 + idx * 14;
      const at = now - 1000 * 60 * 60 * 24 * daysBack;
      out.push({
        id: `camp-${c.id}`,
        bucket: "promos",
        kind: "promo_campaign",
        title: c.title,
        subtitle: `${c.mechanic} · ${c.channels.join(", ")}`,
        at,
        dateLabel: c.period,
        status: c.status === "live" ? { label: "Идёт", tone: "live" } : { label: "Завершена", tone: "done" },
        photo: c.photo,
        channels: c.channels,
        metrics: [
          { label: "Гостей", value: fmt(c.guests) },
          { label: "Выручка", value: mln(c.revenue) },
          { label: "ROI", value: `${roi.toFixed(1).replace(".", ",")}×`, positive: roi >= 1 },
        ],
        details: c.lesson,
        action: { label: "Смотреть в маркетинге", tab: "marketing" },
      });
    });

    // 7. Детерминированная запись авто-синка данных под заведение
    out.push({
      id: `sync-seed-${d.v.id}`,
      bucket: "billing",
      kind: "file",
      title: `Синхронизация кассы и ${menuGen} · ${d.v.name}`,
      subtitle: "Автообновление POS и чеков",
      at: now - 1000 * 60 * 60 * 24 * 3,
      details: `Загружено ${fmt(d.kpi.guestsMonth)} чеков за месяц, средний чек ${kzt(d.kpi.avgCheck)}, обновлена тепловая карта загрузки.`,
      action: { label: "Открыть данные", tab: "data" },
    });

    return out.sort((a, b) => b.at - a.at);
  }, [d, W, pubs, drafts, creatives, files, logs, now]);

  const counts = useMemo(() => {
    const aiGens = items.filter((x) => x.kind === "ai_analysis" || x.kind === "ai_creative").length;
    const promoEvents = items.filter((x) => x.bucket === "promos").length;
    return {
      all: items.length,
      ai: items.filter((x) => x.bucket === "ai" || x.kind === "ai_creative").length,
      promos: promoEvents,
      creatives: items.filter((x) => x.bucket === "creatives").length,
      billing: items.filter((x) => x.bucket === "billing").length,
      aiGens,
    };
  }, [items]);

  const filtered = useMemo(() => {
    if (filter === "all") return items;
    if (filter === "ai") return items.filter((x) => x.bucket === "ai" || x.kind === "ai_creative");
    return items.filter((x) => x.bucket === filter);
  }, [items, filter]);

  const grouped = useMemo(() => {
    const groups: { label: "Сегодня" | "На этой неделе" | "Ранее"; items: HistoryItem[] }[] = [
      { label: "Сегодня", items: [] },
      { label: "На этой неделе", items: [] },
      { label: "Ранее", items: [] },
    ];
    filtered.forEach((it) => {
      const g = groupLabel(it.at, now);
      groups.find((x) => x.label === g)!.items.push(it);
    });
    return groups.filter((g) => g.items.length > 0);
  }, [filtered, now]);

  const FILTERS: { id: FilterKind; label: string; count: number }[] = [
    { id: "all", label: "Всё", count: counts.all },
    { id: "ai", label: "Генерации ИИ", count: counts.ai },
    { id: "promos", label: "Акции", count: counts.promos },
    { id: "creatives", label: "Креативы", count: counts.creatives },
    { id: "billing", label: "Операции", count: counts.billing },
  ];

  return (
    <div className="space-y-3 px-4 pb-16 pt-4">
      {/* Сводка активности аккаунта */}
      <Panel>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[16px] font-semibold tracking-[-0.02em]">История {d.v.name}</div>
            <div className="mt-0.5 text-[12.5px] text-ink-3">Все генерации ИИ, запущенные акции и операции</div>
          </div>
          <button
            type="button"
            onClick={() => go("ai")}
            className="press inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-ink px-3 text-[12px] font-semibold text-white"
          >
            <Sparkles className="size-3.5" /> Новый разбор
          </button>
        </div>

        <div className="mt-3.5 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              haptic(5);
              setFilter("ai");
            }}
            className="press rounded-[14px] bg-paper p-2.5 text-left"
          >
            <div className="text-[11px] text-ink-3">Генераций ИИ</div>
            <div className="mt-1 text-[20px] font-semibold leading-none tracking-[-0.02em] t-num">{counts.aiGens}</div>
          </button>
          <button
            type="button"
            onClick={() => {
              haptic(5);
              setFilter("promos");
            }}
            className="press rounded-[14px] bg-paper p-2.5 text-left"
          >
            <div className="text-[11px] text-ink-3">Акций и постов</div>
            <div className="mt-1 text-[20px] font-semibold leading-none tracking-[-0.02em] t-num">{counts.promos}</div>
          </button>
          <button
            type="button"
            onClick={() => go("billing")}
            className="press rounded-[14px] bg-[#f9ebef]/65 p-2.5 text-left"
          >
            <div className="text-[11px] text-[#800020]/75">Токенов за мес.</div>
            <div className="mt-1 inline-flex items-center gap-1 text-[20px] font-semibold leading-none tracking-[-0.02em] text-[#800020] t-num">
              <TokenCoin size={15} /> {fmt(usedThisMonth)}
            </div>
          </button>
        </div>
      </Panel>

      {/* Фильтры по типам событий */}
      <div className="rail -mx-4 gap-1.5 px-4 py-0.5" role="tablist" aria-label="Фильтр истории">
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                haptic(5);
                setFilter(f.id);
              }}
              className={cx(
                "press flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-colors",
                active ? "bg-ink text-white" : "bg-surface text-ink-2 shadow-[var(--shadow-hairline)]",
              )}
            >
              <span>{f.label}</span>
              <span className={cx("text-[11.5px] t-num", active ? "text-white/70" : "text-ink-3")}>{f.count}</span>
            </button>
          );
        })}
      </div>

      {/* Хронологическая лента */}
      {grouped.length === 0 ? (
        <Panel>
          <div className="py-6 text-center">
            <div className="text-[15px] font-semibold">В этом разделе пока пусто</div>
            <p className="mt-1 text-[13px] text-ink-3">Запустите разбор в ИИ-аналитике или соберите креатив — запись появится здесь.</p>
          </div>
        </Panel>
      ) : (
        grouped.map((group) => (
          <div key={group.label} className="space-y-2">
            <div className="px-1 pt-1 text-[12px] font-semibold uppercase tracking-[0.04em] text-ink-3">{group.label}</div>
            <Panel className="!p-2">
              <div className="divide-y divide-line">
                {group.items.map((item) => {
                  const open = expandedId === item.id;
                  return (
                    <div key={item.id} className="py-1 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => {
                          haptic(5);
                          setExpandedId(open ? null : item.id);
                        }}
                        className="flex w-full items-start gap-3 rounded-[16px] p-2.5 text-left transition-colors active:bg-paper"
                      >
                        <HistoryThumb item={item} />

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="line-clamp-2 text-[14px] font-semibold leading-snug tracking-[-0.01em] text-ink">
                              {item.title}
                            </div>
                            <ChevronDown
                              className={cx(
                                "mt-0.5 size-4 shrink-0 text-ink-3 transition-transform duration-200",
                                open && "rotate-180 text-ink",
                              )}
                              strokeWidth={ICON_STROKE}
                            />
                          </div>

                          <div className="mt-0.5 truncate text-[12px] text-ink-2">{item.subtitle}</div>

                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 text-[11.5px] text-ink-3">
                              <Calendar className="size-3" /> {formatWhen(item.at, now, item.dateLabel)}
                            </span>

                            {item.status && (
                              <span
                                className={cx(
                                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
                                  item.status.tone === "live"
                                    ? "bg-live-soft text-live"
                                    : item.status.tone === "scheduled"
                                      ? "bg-accent-soft text-accent"
                                      : "bg-stone text-ink-2",
                                )}
                              >
                                {item.status.tone === "live" && <span className="size-1.5 rounded-full bg-live" />}
                                {item.status.label}
                              </span>
                            )}

                            {typeof item.tokensDelta === "number" && (
                              <span
                                className={cx(
                                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold t-num",
                                  item.tokensDelta > 0 ? "bg-live-soft text-live" : "bg-[#f9ebef] text-[#800020]",
                                )}
                              >
                                {item.tokensDelta < 0 && <TokenCoin size={11} />}
                                {item.tokensDelta > 0 ? `+${fmt(item.tokensDelta)}` : fmt(item.tokensDelta)}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>

                      <AnimatePresence initial={false}>
                        {open && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                            className="overflow-hidden"
                          >
                            <div className="mx-2.5 mb-2.5 mt-1 rounded-[16px] bg-paper p-3">
                              {item.metrics && item.metrics.length > 0 && (
                                <div className="mb-2.5 grid grid-cols-3 gap-2">
                                  {item.metrics.map((m) => (
                                    <div key={m.label} className="rounded-[12px] bg-surface px-2.5 py-2 shadow-[var(--shadow-hairline)]">
                                      <div className="text-[10.5px] text-ink-3">{m.label}</div>
                                      <div className={cx("mt-0.5 text-[13.5px] font-semibold t-num", m.positive && "text-live")}>
                                        {m.value}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {item.details && <p className="text-[12.5px] leading-relaxed text-ink-2">{item.details}</p>}

                              {item.kind === "ai_analysis" && (
                                <div className="mt-2 inline-flex items-center gap-1 text-[11.5px] text-ink-3">
                                  Стоимость разбора: <TokenCoin size={12} /> <span className="font-semibold text-[#800020] t-num">{AI_TOKEN_COST}</span>
                                </div>
                              )}

                              {item.action && (
                                <button
                                  type="button"
                                  onClick={() => go(item.action!.tab, item.action!.handoff ?? null)}
                                  className="press mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-[12px] bg-ink text-[12.5px] font-semibold text-white"
                                >
                                  <span>{item.action.label}</span>
                                  <ArrowUpRight className="size-3.5" strokeWidth={2.2} />
                                </button>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </Panel>
          </div>
        ))
      )}
    </div>
  );
}

function HistoryThumb({ item }: { item: HistoryItem }) {
  if (item.spec) {
    return (
      <div className="w-11 shrink-0 overflow-hidden rounded-[12px] shadow-[var(--shadow-hairline)]">
        <CreativeCanvas spec={item.spec} photoWidth={140} rounded />
      </div>
    );
  }
  if (item.photo) {
    return (
      <div className="size-11 shrink-0 overflow-hidden rounded-[12px] bg-stone shadow-[var(--shadow-hairline)]">
        <Img src={item.photo} w={100} h={100} className="size-full object-cover" />
      </div>
    );
  }

  const iconMap: Record<HistoryItem["kind"], { Icon: typeof Sparkles; bg: string; fg: string }> = {
    ai_analysis: { Icon: Sparkles, bg: "bg-ink", fg: "text-white" },
    ai_creative: { Icon: Wand2, bg: "bg-ink", fg: "text-white" },
    creative_saved: { Icon: ImageIcon, bg: "bg-paper", fg: "text-ink" },
    promo_campaign: { Icon: Megaphone, bg: "bg-paper", fg: "text-ink" },
    promo_draft: { Icon: Megaphone, bg: "bg-paper", fg: "text-ink" },
    publication: { Icon: Megaphone, bg: "bg-live-soft", fg: "text-live" },
    billing: { Icon: CreditCard, bg: "bg-[#f9ebef]", fg: "text-[#800020]" },
    file: { Icon: FileSpreadsheet, bg: "bg-paper", fg: "text-ink-2" },
  };
  const { Icon, bg, fg } = iconMap[item.kind];

  return (
    <div className={cx("grid size-11 shrink-0 place-items-center rounded-[12px]", bg, fg)}>
      <Icon className="size-[18px]" strokeWidth={ICON_STROKE} />
    </div>
  );
}
