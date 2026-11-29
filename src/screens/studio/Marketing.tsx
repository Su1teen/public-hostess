import { Check, MessageSquareReply, Sparkles, Star, Zap } from "lucide-react";
import { useState } from "react";
import { DAYS, DAYS_FULL, HOURS, WORDS } from "@/data/studio";
import { toast } from "@/components/ui";
import { useVenueList } from "@/lib/studioStore";
import { cx } from "@/lib/utils";
import { Bars, Donut, Heatmap, Panel, PanelHead, fmt, kzt, pct } from "@/components/studio/kit";
import { CreativeCanvas } from "@/components/studio/CreativeCanvas";
import { useStudio } from "./Studio";

export default function Marketing() {
  const { d, go } = useStudio();
  const W = WORDS[d.vertical];
  const pubs = useVenueList("publications", d.v.id);
  const [sent, setSent] = useState<string[]>([]);
  const ch = d.channels;
  const totalBook = ch.reduce((a, c) => a + c.bookings, 0);

  // Контент-план недели: ваши публикации + рекомендации ИИ на пустые дни
  const today = new Date();
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    const dow = (date.getDay() + 6) % 7;
    return { date, dow };
  });

  return (
    <div className="space-y-3 px-4 pb-16 pt-4">
      <Panel>
        <PanelHead title="Откуда приходят" sub={`${fmt(totalBook)} броней и визитов за ноябрь`} />
        <div className="mt-3 overflow-hidden">
          <table className="w-full text-[12.5px]">
            <thead>
              <tr className="text-left text-[11px] text-ink-3">
                <th className="pb-2 font-medium">Канал</th>
                <th className="pb-2 text-right font-medium">Визиты</th>
                <th className="pb-2 text-right font-medium">Брони</th>
                <th className="pb-2 text-right font-medium">Цена брони</th>
              </tr>
            </thead>
            <tbody>
              {[...ch].sort((a, b) => b.bookings - a.bookings).map((c) => (
                <tr key={c.id} className="border-t border-line">
                  <td className="py-2.5">
                    <span className="flex items-center gap-2 font-medium">
                      <span className="size-2.5 rounded-full" style={{ background: c.color }} />
                      {c.name}
                    </span>
                  </td>
                  <td className="py-2.5 text-right t-num">{fmt(c.visits)}</td>
                  <td className="py-2.5 text-right font-semibold t-num">{fmt(c.bookings)}</td>
                  <td className={cx("py-2.5 text-right t-num", c.id === "hostess" && "font-semibold text-live")}>
                    {c.spend ? kzt(c.spend / Math.max(1, c.bookings)) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel>
        <PanelHead
          title="Загрузка по часам"
          sub={`Тихое окно: ${DAYS_FULL[d.slowSlot.day]} ${d.slowSlot.from}:00–${d.slowSlot.to}:00 · ${pct(d.slowSlot.load)}`}
        />
        <div className="mt-3">
          <Heatmap heat={d.heat} days={DAYS} hours={HOURS} mark={d.slowSlot} />
        </div>
        <button
          type="button"
          onClick={() => go("ai", { to: "ai", scenario: "slot", auto: true })}
          className="press mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-[14px] bg-ink text-[14px] font-semibold text-white"
        >
          <Zap className="size-4" /> Заполнить окно акцией
        </button>
      </Panel>

      <Panel>
        <PanelHead title="Контент-план" sub="7 дней · ваши публикации и подсказки ИИ" />
        <div className="mt-3 space-y-1.5">
          {week.map(({ date, dow }, i) => {
            const mine = i === 0 ? pubs.slice(0, 2) : [];
            const isPeak = dow === d.peakSlot.day;
            const isSlow = dow === d.slowSlot.day;
            return (
              <div key={i} className="flex items-center gap-3 rounded-[14px] bg-paper px-3 py-2.5">
                <div className="w-10 shrink-0 text-center">
                  <div className="text-[10.5px] uppercase text-ink-3">{DAYS[dow]}</div>
                  <div className="text-[17px] font-semibold leading-tight t-num">{date.getDate()}</div>
                </div>
                <div className="min-w-0 flex-1">
                  {mine.length > 0 ? (
                    mine.map((p) => (
                      <div key={p.id} className="flex items-center gap-2 text-[13px]">
                        <Check className="size-3.5 shrink-0 text-live" strokeWidth={2.6} />
                        <span className="truncate font-semibold">{p.spec.headline}</span>
                      </div>
                    ))
                  ) : isSlow ? (
                    <div className="text-[13px]">
                      <span className="font-semibold">Сторис к тихому окну</span>
                      <span className="block text-[11.5px] text-ink-3">ИИ: опубликовать в {d.slowSlot.from - 2}:30, за 2 ч до окна</span>
                    </div>
                  ) : isPeak ? (
                    <div className="text-[13px]">
                      <span className="font-semibold">Пост с хитом меню</span>
                      <span className="block text-[11.5px] text-ink-3">ИИ: пик спроса, лучше бронь заранее</span>
                    </div>
                  ) : (
                    <span className="text-[12.5px] text-ink-3">Свободно</span>
                  )}
                </div>
                {mine.length === 0 && (isSlow || isPeak) && (
                  <button type="button" onClick={() => go("creatives")} className="press shrink-0 rounded-full bg-surface px-3 py-1.5 text-[12px] font-semibold shadow-[var(--shadow-hairline)]">
                    Создать
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </Panel>

      {pubs.length > 0 && (
        <Panel>
          <PanelHead title="Ваши публикации" sub="Первые часы после выхода" />
          <div className="mt-3 space-y-2">
            {pubs.slice(0, 5).map((p, i) => {
              const reach = 1800 + ((p.at / 1000) % 900) * 6 + i * 400;
              return (
                <div key={p.id} className="flex items-center gap-3">
                  <div className="w-12 shrink-0">
                    <CreativeCanvas spec={p.spec} photoWidth={160} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13.5px] font-semibold">{p.spec.headline}</div>
                    <div className="truncate text-[11.5px] text-ink-3">{p.channels.join(" · ")}</div>
                  </div>
                  <div className="text-right text-[12px] t-num">
                    <div className="font-semibold">{fmt(reach)}</div>
                    <div className="text-ink-3">охват</div>
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      )}

      <Panel>
        <PanelHead title="Аудитория" sub={`${pct(1 - d.audience.newShare)} возвращаются · ${pct(d.audience.women)} женщины`} />
        <div className="mt-3">
          <Donut
            size={96}
            parts={[
              ["Новые " + W.guests, d.audience.newShare, "var(--color-accent)"],
              ["Постоянные", 1 - d.audience.newShare, "var(--color-ink)"],
            ]}
          />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4">
          <div>
            <h3 className="mb-2 text-[12.5px] font-semibold">Возраст</h3>
            <Bars rows={d.audience.ages.map(([l, v]) => ({ label: l, value: v }))} />
          </div>
          <div>
            <h3 className="mb-2 text-[12.5px] font-semibold">Откуда едут</h3>
            <Bars rows={d.audience.districts.map(([l, v]) => ({ label: l, value: v, color: "var(--color-ink-2)" }))} />
          </div>
        </div>
      </Panel>

      <Panel>
        <PanelHead
          title="Отзывы"
          sub={
            <span className="inline-flex items-center gap-1">
              <Star className="size-3 fill-ink" strokeWidth={0} /> {d.reviews.rating.toFixed(1).replace(".", ",")} · {fmt(d.reviews.count)} отзывов на 2ГИС, Google, Instagram
            </span>
          }
        />
        <div className="mt-3">
          <Bars rows={d.reviews.themes.map(([l, v, t]) => ({ label: l, value: v, color: t === "up" ? "var(--color-live)" : "#b4483b" }))} />
        </div>
        <div className="mt-4 space-y-2.5">
          {d.reviews.items.map((r) => {
            const done = sent.includes(r.author);
            return (
              <div key={r.author} className="rounded-[16px] bg-paper p-3">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-semibold text-ink">{r.author}</span>
                  <span className="text-ink-3">
                    {"★".repeat(r.rating)}
                    <span className="text-stone-2">{"★".repeat(5 - r.rating)}</span> · {r.source} · {r.ago}
                  </span>
                </div>
                <p className="mt-1 text-[13px] leading-snug">{r.text}</p>
                <div className={cx("mt-2 rounded-[12px] p-2.5 text-[12.5px] leading-snug", done ? "bg-live-soft text-[#0b6b3e]" : "bg-surface text-ink-2")}>
                  <span className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-accent">
                    {done ? <Check className="size-3 text-live" /> : <Sparkles className="size-3" />} {done ? "Ответ отправлен" : "Ответ от ИИ в вашем тоне"}
                  </span>
                  {r.reply}
                </div>
                {!done && (
                  <button
                    type="button"
                    onClick={() => {
                      setSent((x) => [...x, r.author]);
                      toast({ title: `Ответ ${r.author} отправлен`, body: `${r.source} · демо` });
                    }}
                    className="press mt-2 flex h-9 items-center gap-1.5 rounded-full bg-ink px-3.5 text-[12.5px] font-semibold text-white"
                  >
                    <MessageSquareReply className="size-3.5" /> Отправить
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </Panel>

      <Panel>
        <PanelHead title="Конкуренты рядом" sub="Просмотры в Hostess за 30 дней" />
        <div className="mt-3">
          <Bars
            rows={d.rivals.map((r) => ({
              label: r.you ? `${r.name} — вы` : r.name,
              value: r.views,
              color: r.you ? "var(--color-accent)" : "var(--color-stone-2)",
              note: `${r.promos} акц.`,
            }))}
            format={fmt}
          />
        </div>
      </Panel>
    </div>
  );
}
