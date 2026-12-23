import { useMemo, useRef, useState } from "react";
import { venueById, venues } from "@/data/venues";
import { DAYS, DISH_CLASS, HOURS, studioFor, WORDS } from "@/data/studio";
import { useEvents, venueStats } from "@/lib/analytics";
import { liveFollowersCount, userStore } from "@/lib/store";
import { applyVenueOverride, businessStore } from "@/lib/businessStore";
import { Columns, Delta, Heatmap, Panel, PanelHead, Segmented, fmt, kzt, mln, pct } from "@/components/studio/kit";
import { Funnel } from "@/screens/Business";
import { ProgressiveBlur, RollNumber, VenueAvatar } from "@/components/ui";
import { useHideOnScroll } from "@/lib/useHideOnScroll";
import { compact, cx } from "@/lib/utils";

/**
 * Раздел «Аналитика» для бизнеса (вместо Кошелька в нижнем баре):
 * выручка, доля Hostess, подписчики, воронка просмотров, загрузка по часам и каналы.
 */
export function BusinessAnalytics() {
  const scroller = useRef<HTMLDivElement>(null);
  const headerHidden = useHideOnScroll(scroller);
  const activeVenueId = businessStore.use((s) => s.activeVenueId);
  const overrides = businessStore.use((s) => s.overrides);
  const subs = userStore.use((s) => s.subscriptions);
  const events = useEvents();
  const [range, setRange] = useState<"7" | "30">("30");

  const rawVenue = venueById[activeVenueId] ?? venues[0];
  const venue = useMemo(() => applyVenueOverride(rawVenue, overrides), [rawVenue, overrides]);
  const d = useMemo(() => studioFor(venue), [venue]);
  const followers = liveFollowersCount(venue, subs);
  const stats = useMemo(() => venueStats(venue.id, events, followers), [venue.id, events, followers]);
  const W = WORDS[d.vertical];

  const cur = d.months[d.months.length - 1];
  const prev = d.months[d.months.length - 2];
  const revDelta = Math.round(((cur.revenue - prev.revenue) / prev.revenue) * 1000) / 10;

  const days = stats.days.slice(-Number(range));
  const sum = (k: "views" | "details" | "outbound") => days.reduce((a, x) => a + x[k], 0);
  const views = sum("views");
  const details = sum("details");
  const outbound = sum("outbound");

  return (
    <div ref={scroller} className="scroll-y no-scrollbar h-full bg-canvas pb-nav">
      <header
        className={cx(
          "sticky top-0 z-20 transition-transform duration-300 ease-[var(--ease-out-quint)]",
          headerHidden && "-translate-y-[130%]",
        )}
      >
        <ProgressiveBlur edge="top" height={88} tint="#faf9f6" />
        <div className="relative flex items-center justify-between gap-2 px-5 pb-3 pt-safe">
          <div>
            <h1 className="t-display">Аналитика</h1>
            <div className="text-[12px] text-ink-3">{venue.name} · живые метрики</div>
          </div>
          <VenueAvatar venue={venue} size={36} ring />
        </div>
      </header>

      <div className="space-y-4 px-5 pt-1">
        {/* Выручка и доля Hostess */}
        <Panel>
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[12.5px] text-ink-2">Выручка за месяц</div>
              <div className="mt-1 text-[32px] font-semibold leading-none tracking-[-0.035em]">
                <RollNumber value={Math.round(cur.revenue / 1000)} />
                <span className="ml-1 text-[16px] text-ink-3">тыс ₸</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-[12px] text-ink-3">
                <Delta value={revDelta} /> к прошлому месяцу
              </div>
            </div>
            <div className="text-right text-[12px] leading-[1.6] text-ink-2">
              <div>
                <b className="font-semibold text-ink t-num">{fmt(d.kpi.guestsMonth)}</b> {W.guests}
              </div>
              <div>
                подписчиков <b className="font-semibold text-[#800020] t-num">{compact(followers)}</b>
              </div>
              <div>
                Hostess <b className="font-semibold text-accent t-num">{pct(d.kpi.hostessShare)}</b>
              </div>
            </div>
          </div>
          <div className="mt-4">
            <Columns
              values={d.months.map((m) => m.revenue)}
              stack={d.months.map((m) => m.hostess)}
              labels={d.months.map((m) => m.label)}
              format={mln}
              height={92}
            />
          </div>
        </Panel>

        {/* Воронка Hostess */}
        <Panel>
          <PanelHead
            title="Воронка в Hostess"
            sub={`За последние ${range} дней`}
            action={
              <Segmented
                value={range}
                onChange={setRange}
                layoutId="biz-an-range"
                options={[
                  { id: "7", label: "7 дн" },
                  { id: "30", label: "30 дн" },
                ]}
              />
            }
          />
          <div className="mt-3">
            <Funnel
              steps={[
                ["Показы в ленте", Math.round(views * 3.1)],
                ["Просмотры карточки", views],
                ["Открыли акцию", details],
                ["Переходы / брони", outbound],
              ]}
            />
          </div>
        </Panel>

        {/* Загрузка по дням и часам */}
        <Panel>
          <PanelHead
            title="Загрузка по часам"
            sub="Синим отмечено тихое окно — лучший слот для акции"
          />
          <div className="mt-3">
            <Heatmap heat={d.heat} days={DAYS} hours={HOURS} mark={d.slowSlot} />
          </div>
        </Panel>

        {/* Каналы привлечения */}
        <Panel>
          <PanelHead title="Каналы трафика" sub="Визиты, брони и окупаемость" />
          <div className="mt-3 divide-y divide-line">
            {d.channels.map((ch) => {
              const rev = ch.bookings * d.kpi.avgCheck;
              const cac = ch.spend > 0 && ch.bookings > 0 ? Math.round(ch.spend / ch.bookings) : 0;
              const romi = ch.spend > 0 ? (rev - ch.spend) / ch.spend : 0;
              return (
                <div key={ch.id} className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[14px] font-semibold text-ink">
                      <span className="size-2 rounded-full" style={{ background: ch.color }} />
                      {ch.name}
                    </div>
                    <div className="text-[12px] text-ink-3 t-num">
                      {fmt(ch.visits)} визитов · {fmt(ch.bookings)} броней · {cac ? `CAC ${kzt(cac)}` : "органика"}
                    </div>
                  </div>
                  <div className="text-right t-num">
                    <div className="text-[14px] font-semibold text-ink">{mln(rev)}</div>
                    <div className="text-[11.5px] font-semibold text-live">
                      {romi > 0 ? `ROMI ${romi.toFixed(1)}×` : "бесплатно"}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>

        {/* Топ позиций */}
        <Panel>
          <PanelHead title={`Топ позиций (${W.menu})`} sub="По продажам и маржинальности" />
          <div className="mt-3 space-y-2">
            {[...d.menu]
              .sort((a, b) => b.sold30 - a.sold30)
              .slice(0, 5)
              .map((item) => {
                const cls = DISH_CLASS[item.cls];
                return (
                  <div key={item.id} className="flex items-center justify-between gap-3 rounded-[14px] bg-paper px-3 py-2.5">
                    <div className="min-w-0">
                      <div className="truncate text-[13.5px] font-semibold text-ink">{item.name}</div>
                      <div className="text-[11.5px] text-ink-3 t-num">
                        {item.sold30} шт/мес · маржа {item.marginPct}%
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
        </Panel>
      </div>
    </div>
  );
}
