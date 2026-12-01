import { motion } from "motion/react";
import { ArrowRight, Calendar, Play, Sparkles, TrendingDown, TrendingUp, Lightbulb, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { DAYS_FULL, type Insight } from "@/data/studio";
import { AiMark, ICON_STROKE, Img, RollNumber } from "@/components/ui";
import { useEvents, venueStats } from "@/lib/analytics";
import { studio, useVenueList } from "@/lib/studioStore";
import { cx, timeAgo } from "@/lib/utils";
import { Columns, Delta, Panel, PanelHead, Segmented, fmt, kzt, mln, pct } from "@/components/studio/kit";
import { CreativeCanvas } from "@/components/studio/CreativeCanvas";
import { EVENT_LABEL, Funnel, LineChart } from "@/screens/Business";
import { useStudio } from "./Studio";

const TONE = {
  down: { Icon: TrendingDown, color: "#f0a39a" },
  up: { Icon: TrendingUp, color: "#7fe0a8" },
  idea: { Icon: Lightbulb, color: "#ffd56b" },
} as const;

export function Overview() {
  const { d, go } = useStudio();
  const { v, kpi, months } = d;
  const events = useEvents();
  const stats = useMemo(() => venueStats(v.id, events, v.followers), [v, events]);
  const [range, setRange] = useState<"7" | "30">("30");
  const drafts = useVenueList("drafts", v.id);
  const pubs = useVenueList("publications", v.id);

  const cur = months[months.length - 1];
  const prev = months[months.length - 2];
  const revDelta = Math.round(((cur.revenue - prev.revenue) / prev.revenue) * 1000) / 10;
  const days = stats.days.slice(-Number(range));
  const sum = (k: "views" | "details" | "outbound") => days.reduce((a, x) => a + x[k], 0);
  const views = sum("views");

  return (
    <div className="space-y-3 px-4 pb-16 pt-4">
      {/* Выручка с историей за 12 месяцев: доля Hostess кобальтом */}
      <Panel>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[12.5px] text-ink-2">Выручка за ноябрь</div>
            <div className="mt-1 text-[34px] font-semibold leading-none tracking-[-0.035em]">
              <RollNumber value={Math.round(cur.revenue / 1000)} />
              <span className="ml-1 text-[18px] text-ink-3">тыс ₸</span>
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-[12px] text-ink-3">
              <Delta value={revDelta} /> к октябрю
            </div>
          </div>
          <div className="text-right text-[12px] leading-[1.55] text-ink-2">
            <div>
              <b className="font-semibold text-ink t-num">{fmt(kpi.guestsMonth)}</b> гостей
            </div>
            <div>
              чек <b className="font-semibold text-ink t-num">{kzt(kpi.avgCheck)}</b>
            </div>
            <div>
              Hostess <b className="font-semibold text-accent t-num">{pct(kpi.hostessShare)}</b>
            </div>
          </div>
        </div>
        <div className="mt-4">
          <Columns
            values={months.map((m) => m.revenue)}
            stack={months.map((m) => m.hostess)}
            labels={months.map((m) => m.label)}
            format={mln}
            height={96}
          />
        </div>
      </Panel>

      {/* Инсайты ИИ: сам находит, что поправить */}
      <div>
        <div className="mb-2 mt-5 flex items-center justify-between px-0.5">
          <h2 className="t-headline flex items-center gap-2">
            <AiMark size={16} /> ИИ заметил сегодня
          </h2>
          <button type="button" onClick={() => go("ai")} className="press text-[13px] font-semibold text-accent">
            Спросить
          </button>
        </div>
        <div className="rail -mx-4 gap-2.5 px-4 pb-1">
          {d.insights.map((ins, i) => (
            <InsightCard key={ins.id} ins={ins} i={i} onOpen={() => go("ai", { to: "ai", scenario: ins.scenario, auto: true })} />
          ))}
        </div>
      </div>

      {/* Демо-сценарий: история для показа владельцу */}
      <Panel className="!bg-paper">
        <PanelHead
          title="Демо: пустой вторник → полный зал"
          sub="Пройдите весь цикл Studio за 2 минуты — на данных этого заведения"
        />
        <ol className="mt-3 space-y-2">
          {[
            [`ИИ находит тихое окно: ${DAYS_FULL[d.slowSlot.day]}, ${d.slowSlot.from}:00–${d.slowSlot.to}:00`, "ai"],
            ["Считаете юнит-экономику скидки и точку безубыточности", "ai"],
            ["Собираете креатив по шаблону и публикуете в Instagram и Hostess", "creatives"],
            ["Смотрите результат в маркетинге: брони и загрузка окна", "marketing"],
          ].map(([t], i) => (
            <li key={i} className="flex gap-3 text-[13.5px] leading-snug">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface text-[12px] font-semibold shadow-[var(--shadow-hairline)] t-num">
                {i + 1}
              </span>
              <span className="pt-0.5 text-ink">{t}</span>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={() => go("ai", { to: "ai", scenario: "slot", auto: true })}
          className="press mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[16px] bg-ink text-[14.5px] font-semibold text-white"
        >
          <Play className="size-4 fill-white" strokeWidth={0} /> Запустить сценарий
        </button>
      </Panel>

      {/* Черновики и публикации из Studio */}
      {(drafts.length > 0 || pubs.length > 0) && (
        <Panel>
          <PanelHead title="Ваши акции в работе" sub="Созданы в Studio в этом демо" />
          <div className="mt-3 space-y-2">
            {drafts.map((x) => (
              <div key={x.id} className="flex items-center gap-3 rounded-[16px] bg-paper p-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-semibold">{x.title}</div>
                  <div className="truncate text-[12px] text-ink-3">
                    {x.window} · прогноз {x.forecast.profitDelta >= 0 ? "+" : ""}
                    {mln(x.forecast.profitDelta)} прибыли
                  </div>
                </div>
                <span
                  className={cx(
                    "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                    x.status === "live" ? "bg-live-soft text-live" : x.status === "scheduled" ? "bg-accent-soft text-accent" : "bg-stone text-ink-2",
                  )}
                >
                  {x.status === "live" ? "Идёт" : x.status === "scheduled" ? "Запланирована" : "Черновик"}
                </span>
                {x.status === "draft" && (
                  <button type="button" aria-label="Создать креатив" onClick={() => go("creatives", { to: "creatives", draftId: x.id })} className="press grid size-8 place-items-center rounded-full bg-ink text-white">
                    <ArrowRight className="size-4" />
                  </button>
                )}
                <button type="button" aria-label="Удалить" onClick={() => studio.removeDraft(x.id)} className="press grid size-8 place-items-center rounded-full text-ink-3">
                  <Trash2 className="size-4" strokeWidth={ICON_STROKE} />
                </button>
              </div>
            ))}
            {pubs.slice(0, 4).map((p) => (
              <div key={p.id} className="flex items-center gap-3 rounded-[16px] bg-paper p-2">
                <div className="w-12 shrink-0">
                  <CreativeCanvas spec={p.spec} photoWidth={160} rounded />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13.5px] font-semibold">{p.spec.headline}</div>
                  <div className="truncate text-[12px] text-ink-3">
                    {p.channels.join(", ")} · {p.when}
                  </div>
                </div>
                <span className="pr-2 text-[11.5px] text-ink-3">{timeAgo(p.at)}</span>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {/* Хроника кампаний — история заведения в Hostess */}
      <Panel>
        <PanelHead
          title="Хроника кампаний"
          sub="Что запускали и чему научились"
          action={
            <button type="button" onClick={() => go("history")} className="press text-[13px] font-semibold text-accent">
              Вся история
            </button>
          }
        />
        <div className="relative mt-3">
          <span className="absolute bottom-3 left-[19px] top-3 w-px bg-line-strong" aria-hidden />
          {[...d.campaigns].reverse().map((c) => {
            const roi = c.spend ? (c.revenue - c.spend) / c.spend : 0;
            return (
              <div key={c.id} className="relative flex gap-3 pb-4 last:pb-0">
                <div className="relative z-10 size-10 shrink-0 overflow-hidden rounded-full ring-4 ring-surface">
                  <Img src={c.photo} w={80} h={80} className="size-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-[11.5px] text-ink-3">
                    <Calendar className="size-3" /> {c.period}
                    {c.status === "live" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-live-soft px-1.5 py-px font-semibold text-live">
                        <span className="size-1.5 rounded-full bg-live" /> идёт
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-[14.5px] font-semibold leading-snug tracking-[-0.01em]">{c.title}</div>
                  <div className="text-[12.5px] text-ink-2">{c.mechanic} · {c.channels.join(", ")}</div>
                  <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[12px] t-num">
                    <span>
                      <b className="font-semibold">{fmt(c.guests)}</b> гостей
                    </span>
                    <span>
                      <b className="font-semibold">{mln(c.revenue)}</b> выручки
                    </span>
                    <span className={roi >= 0 ? "text-live" : "text-[#b4483b]"}>ROI {roi.toFixed(1).replace(".", ",")}×</span>
                  </div>
                  <p className="mt-1 text-[12.5px] leading-snug text-ink-3">{c.lesson}</p>
                </div>
              </div>
            );
          })}
        </div>
      </Panel>

      {/* Hostess-метрики (живые события устройства подмешаны) */}
      <Panel>
        <PanelHead
          title="Просмотры в Hostess"
          sub={`${fmt(views)} за ${range} дней · ${fmt(sum("outbound"))} переходов`}
          action={
            <Segmented
              value={range}
              onChange={setRange}
              layoutId="ov-range"
              options={[
                { id: "7", label: "7 дн" },
                { id: "30", label: "30 дн" },
              ]}
            />
          }
        />
        <LineChart days={days} />
      </Panel>

      <Panel>
        <PanelHead title="Воронка интереса" sub="От показа в ленте до визита" />
        <Funnel
          steps={[
            ["Показы в ленте и на карте", Math.round(views * 3.4)],
            ["Открыли страницу", views],
            ["Нажали «Подробнее»", sum("details")],
            ["Перешли по акции", sum("outbound")],
            ["Пришли (по брони и QR)", Math.round(sum("outbound") * 0.31)],
          ]}
        />
      </Panel>

      <Panel>
        <PanelHead title="Живые события" sub="Ваши действия в этом демо в реальном времени" />
        <div className="mt-3 space-y-2">
          {stats.mine.length === 0 && (
            <div className="rounded-[14px] bg-paper p-3 text-[13px] text-ink-3">
              Пока пусто. Откройте акцию этого места в ленте, сохраните её или нажмите «Перейти» — событие появится здесь.
            </div>
          )}
          {[...stats.mine]
            .reverse()
            .slice(0, 10)
            .map((e, i) => (
              <div key={i} className="flex items-center gap-2 text-[13px]">
                <span className="size-1.5 rounded-full bg-accent" />
                <span className="flex-1">{EVENT_LABEL[e.e]}</span>
                <span className="text-[12px] text-ink-3">{timeAgo(e.t)}</span>
              </div>
            ))}
        </div>
      </Panel>
    </div>
  );
}

function InsightCard({ ins, i, onOpen }: { ins: Insight; i: number; onOpen: () => void }) {
  const T = TONE[ins.tone];
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.05 * i, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className={cx("press flex w-[266px] shrink-0 flex-col rounded-[22px] bg-ink p-4 text-left text-white", i === 0 && "border-beam")}
    >
      <span className="flex items-center gap-2">
        <span className="grid size-7 place-items-center rounded-full bg-white/10" style={{ color: T.color }}>
          <T.Icon className="size-4" strokeWidth={2} />
        </span>
        <span className="text-[14.5px] font-semibold leading-tight tracking-[-0.01em]">{ins.title}</span>
      </span>
      <span className="mt-2 line-clamp-4 text-[12.5px] leading-[1.45] text-white/72">{ins.body}</span>
      <span className="mt-auto flex items-center gap-1.5 pt-3 text-[12.5px] font-semibold text-white">
        <Sparkles className="size-3.5" /> Разобрать с ИИ <ArrowRight className="size-3.5" />
      </span>
    </motion.button>
  );
}
