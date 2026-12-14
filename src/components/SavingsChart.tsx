import { motion } from "motion/react";
import { ChevronRight, TrendingDown, TrendingUp } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { promos } from "@/data/promos";
import { venueById } from "@/data/venues";
import { dropById } from "@/data/experiences";
import { userStore } from "@/lib/store";
import { cx, haptic, plural, tenge } from "@/lib/utils";
import { Img, VenueAvatar, useOpen } from "./ui";

/** Одна покупка / поход со скидкой Hostess. */
export type SavingEntry = {
  id: string;
  /** День месяца */
  day: number;
  at: number;
  venueId: string;
  title: string;
  original: number;
  paid: number;
  photo: string;
  promoId?: string;
  kind: "promo" | "box" | "booking";
};

const MONTHS_NOM = ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"];
const MONTHS_DAT = ["январю", "февралю", "марту", "апрелю", "маю", "июню", "июлю", "августу", "сентябрю", "октябрю", "ноябрю", "декабрю"];
const MONTHS_GEN = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];

/** Демо-история погашенных купонов за текущий месяц (детерминированная) + реальные действия пользователя. */
function buildEntries(reserved: { dropId: string; reservedAt: number }[], bookings: { id: string; venueId: string; confirmedAt?: number; status: string; guests: number }[]): SavingEntry[] {
  const now = new Date();
  const today = now.getDate();
  const y = now.getFullYear();
  const m = now.getMonth();
  // Реалистичная корзина: обычные чеки до 25 тыс. ₸ (а не разовая крупная покупка)
  const withOld = promos.filter(
    (p) => p.oldPrice && p.oldPrice > p.pricePerPerson && p.oldPrice <= 25000 && venueById[p.venueId],
  );
  const out: SavingEntry[] = [];
  // ~2 визита в неделю, по фиксированному «зерну» — одинаково при каждом открытии
  let seed = 20261 + m;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280), seed / 233280);
  for (let d = 1; d <= today; d++) {
    if (rnd() > 0.38) continue;
    const p = withOld[Math.floor(rnd() * withOld.length)];
    const cat = venueById[p.venueId].category;
    const qty = (cat === "food" || cat === "bar") && (p.moods.includes("date") || p.moods.includes("friends")) ? 2 : 1;
    out.push({
      id: `h-${d}-${p.id}`,
      day: d,
      at: new Date(y, m, d, 19).getTime(),
      venueId: p.venueId,
      title: p.title,
      original: p.oldPrice! * qty,
      paid: p.pricePerPerson * qty,
      photo: p.photo,
      promoId: p.id,
      kind: "promo",
    });
  }
  for (const r of reserved) {
    const drop = dropById[r.dropId];
    const at = new Date(r.reservedAt);
    if (!drop || at.getMonth() !== m || at.getFullYear() !== y) continue;
    out.push({
      id: `box-${r.dropId}`,
      day: at.getDate(),
      at: r.reservedAt,
      venueId: drop.venueId,
      title: drop.title,
      original: drop.originalPrice,
      paid: drop.dropPrice,
      photo: drop.photo,
      kind: "box",
    });
  }
  // Подтверждённая бронь по акции Hostess: −15% от среднего чека на гостя
  for (const b of bookings) {
    if (b.status !== "confirmed" || !b.confirmedAt) continue;
    const v = venueById[b.venueId];
    const at = new Date(b.confirmedAt);
    if (!v || at.getMonth() !== m) continue;
    const original = v.avgCheck * b.guests;
    out.push({
      id: `bk-${b.id}`,
      day: at.getDate(),
      at: b.confirmedAt,
      venueId: v.id,
      title: `Бронь столика · ${plural(b.guests, ["гость", "гостя", "гостей"])}`,
      original,
      paid: Math.round(original * 0.85),
      photo: v.photos[0],
      kind: "booking",
    });
  }
  return out.sort((a, b) => a.at - b.at);
}

const W = 340;
const H = 150;
const PAD = { l: 6, r: 6, t: 14, b: 22 };

/**
 * Сколько сэкономлено в этом месяце: hero-число + накопительный график по дням
 * (каждая покупка или поход прибавляет разницу «было → стало») + список покупок.
 */
/** Экономия за текущий месяц: покупки, накопительный ряд по дням и сравнение с прошлым месяцем на ту же дату. */
export function useMonthSavings() {
  const reserved = userStore.use((s) => s.reservedDrops);
  const bookings = userStore.use((s) => s.bookings);
  const now = new Date();
  const today = now.getDate();
  const entries = useMemo(() => buildEntries(reserved, bookings), [reserved, bookings]);
  const sums = useMemo(() => {
    const byDay = Array.from({ length: today + 1 }, () => 0);
    for (const e of entries) byDay[e.day] += e.original - e.paid;
    const c: number[] = [];
    let acc = 0;
    for (let d = 1; d <= today; d++) c.push((acc += byDay[d]));
    return {
      cum: c,
      total: acc,
      spent: entries.reduce((a, e) => a + e.paid, 0),
      original: entries.reduce((a, e) => a + e.original, 0),
    };
  }, [entries, today]);
  const lastMonth = 24600; // итог прошлого месяца (демо)
  const prevDays = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
  // Честное сравнение: прошлый месяц на ту же дату, а не целиком
  const lastMonthToDate = Math.round((lastMonth * Math.min(today, prevDays)) / prevDays);
  return {
    entries,
    ...sums,
    lastMonth,
    delta: sums.total - lastMonthToDate,
    monthName: MONTHS_NOM[now.getMonth()],
    prevMonthDat: MONTHS_DAT[(now.getMonth() + 11) % 12],
  };
}

/** Компактная карточка для профиля: одна главная цифра месяца + переход в историю. */
export function SavingsSummaryCard({ onOpen }: { onOpen: () => void }) {
  const { total, delta, entries, monthName, prevMonthDat, cum } = useMonthSavings();
  const max = Math.max(1, cum[cum.length - 1] ?? 1);
  const spark = cum.map((v, i) => `${(i / Math.max(1, cum.length - 1)) * 100},${28 - (v / max) * 26}`).join(" ");
  return (
    <button
      type="button"
      onClick={() => {
        haptic(6);
        onOpen();
      }}
      className="press w-full rounded-[22px] bg-surface p-4 text-left shadow-[var(--shadow-soft)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[12.5px] font-semibold text-ink-3">Сэкономлено за {monthName}</div>
          <div className="mt-1 text-[28px] font-semibold leading-none tracking-[-0.035em] text-ink t-num">{tenge(total)}</div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[12px] t-num">
            <span className={cx("font-semibold", delta >= 0 ? "text-live" : "text-ink-2")}>
              {delta >= 0 ? "+" : "−"}
              {tenge(Math.abs(delta))} к {prevMonthDat}
            </span>
            <span className="text-ink-3">· {plural(entries.length, ["покупка", "покупки", "покупок"])}</span>
          </div>
        </div>
        <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="mt-1 h-10 w-24 shrink-0" aria-hidden>
          <polyline points={spark} fill="none" stroke="#800020" strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-[12.5px] font-semibold text-ink">
        История покупок, брони и подписки
        <ChevronRight className="size-4 text-ink-3" strokeWidth={2} />
      </div>
    </button>
  );
}

/**
 * Сколько сэкономлено в этом месяце: hero-число + накопительный график по дням
 * (каждая покупка или поход прибавляет разницу «было → стало») + список покупок.
 */
export function SavingsChart() {
  const open = useOpen();
  const [hover, setHover] = useState<number | null>(null);
  const [showAll, setShowAll] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);

  const now = new Date();
  const today = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const { entries, cum, total, spent, original, lastMonth, delta } = useMonthSavings();
  const max = Math.max(lastMonth, total, 1) * 1.12;
  const x = (d: number) => PAD.l + ((d - 1) / Math.max(1, daysInMonth - 1)) * (W - PAD.l - PAD.r);
  const yv = (v: number) => PAD.t + (1 - v / max) * (H - PAD.t - PAD.b);

  // Ступенчатая линия: экономия прибавляется в день покупки
  const pts = cum.map((v, i) => [x(i + 1), yv(v)] as const);
  const line = pts.map(([px, py], i) => (i === 0 ? `M${px},${py}` : `H${px}V${py}`)).join("");
  const area = pts.length ? `${line}V${yv(0)}H${x(1)}Z` : "";
  const hd = hover ?? today;
  const hoverEntries = entries.filter((e) => e.day === hd);
  const ticks = [1, 8, 15, 22, daysInMonth].filter((d, i, a) => a.indexOf(d) === i);

  const onMove = (clientX: number) => {
    const r = svgRef.current?.getBoundingClientRect();
    if (!r) return;
    const rel = ((clientX - r.left) / r.width) * W;
    const d = Math.round(((rel - PAD.l) / (W - PAD.l - PAD.r)) * (daysInMonth - 1)) + 1;
    const clamped = Math.min(today, Math.max(1, d));
    if (clamped !== hover) {
      setHover(clamped);
      haptic(2);
    }
  };

  const list = [...entries].reverse();
  const visible = showAll ? list : list.slice(0, 4);

  return (
    <section className="rounded-[24px] bg-surface p-4 shadow-[var(--shadow-soft)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[12.5px] font-semibold text-ink-3">
            Сэкономлено за {MONTHS_NOM[now.getMonth()]}
          </div>
          <div className="mt-1 text-[30px] font-semibold leading-none tracking-[-0.035em] text-ink t-num">
            {tenge(total)}
          </div>
          <div className="mt-1.5 text-[12px] text-ink-3 t-num">
            {plural(entries.length, ["покупка", "покупки", "покупок"])} · без Hostess было бы {tenge(original)}
          </div>
        </div>
        <span
          className={cx(
            "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-semibold t-num",
            delta >= 0 ? "bg-live-soft text-live" : "bg-stone text-ink-2",
          )}
        >
          {delta >= 0 ? <TrendingUp className="size-3.5" strokeWidth={2.2} /> : <TrendingDown className="size-3.5" strokeWidth={2.2} />}
          {delta >= 0 ? "+" : "−"}
          {tenge(Math.abs(delta))} к {MONTHS_DAT[(now.getMonth() + 11) % 12]}
        </span>
      </div>

      {/* Накопительный график по дням месяца (наведение / палец — детали дня) */}
      <div className="relative mt-3">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="w-full touch-pan-y select-none"
          role="img"
          aria-label={`Экономия за месяц: ${tenge(total)}`}
          onPointerMove={(e) => onMove(e.clientX)}
          onPointerDown={(e) => onMove(e.clientX)}
          onPointerLeave={() => setHover(null)}
        >
          <defs>
            <linearGradient id="sv-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#800020" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#800020" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {/* Ориентир: итог прошлого месяца */}
          <line x1={PAD.l} x2={W - PAD.r} y1={yv(lastMonth)} y2={yv(lastMonth)} stroke="#121316" strokeOpacity="0.18" strokeDasharray="3 4" />
          <text x={W - PAD.r} y={yv(lastMonth) - 4} textAnchor="end" className="fill-ink-3 text-[9.5px]">
            {MONTHS_NOM[(now.getMonth() + 11) % 12]} · итог
          </text>
          <line x1={PAD.l} x2={W - PAD.r} y1={yv(0)} y2={yv(0)} stroke="#121316" strokeOpacity="0.1" />
          <motion.path
            d={area}
            fill="url(#sv-fill)"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          />
          <motion.path
            d={line}
            fill="none"
            stroke="#800020"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          />
          {/* Точки покупок */}
          {entries.map((e) => (
            <circle key={e.id} cx={x(e.day)} cy={yv(cum[e.day - 1])} r={2.6} fill="#800020" stroke="#fff" strokeWidth={1.5} />
          ))}
          {/* Курсор */}
          <line x1={x(hd)} x2={x(hd)} y1={PAD.t - 4} y2={yv(0)} stroke="#121316" strokeOpacity={hover ? 0.35 : 0} />
          <circle cx={x(hd)} cy={yv(cum[hd - 1] ?? 0)} r={4.5} fill="#800020" stroke="#fff" strokeWidth={2} />
          {ticks.map((d) => (
            <text key={d} x={x(d)} y={H - 6} textAnchor={d === 1 ? "start" : d === daysInMonth ? "end" : "middle"} className="fill-ink-3 text-[9.5px] t-num">
              {d}
            </text>
          ))}
        </svg>

        {/* Подсказка дня */}
        <div className="mt-1 flex min-h-[34px] items-center justify-between gap-2 rounded-[12px] bg-paper px-3 py-1.5 text-[12px]">
          <span className="font-semibold text-ink t-num">
            {hd} {MONTHS_GEN[now.getMonth()]} · {tenge(cum[hd - 1] ?? 0)}
          </span>
          <span className="truncate text-right text-ink-3">
            {hoverEntries.length
              ? hoverEntries.map((e) => `${venueById[e.venueId]?.name} −${tenge(e.original - e.paid)}`).join(", ")
              : "в этот день без покупок"}
          </span>
        </div>
      </div>

      {/* Табличный вид: было → стало по каждой покупке */}
      <div className="mt-3 divide-y divide-line">
        {visible.map((e) => {
          const v = venueById[e.venueId];
          return (
            <button
              key={e.id}
              type="button"
              onClick={() => {
                haptic(5);
                setHover(e.day);
                if (e.promoId) open.promo(promos.find((p) => p.id === e.promoId)!);
                else if (v) open.venue(v);
              }}
              className="press flex w-full items-center gap-3 py-2.5 text-left"
            >
              <span className="relative shrink-0">
                <Img src={e.photo} w={88} h={88} className="size-11 rounded-[12px] object-cover" />
                {v && (
                  <span className="absolute -bottom-1 -right-1 rounded-full ring-2 ring-surface">
                    <VenueAvatar venue={v} size={18} />
                  </span>
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-semibold text-ink">{e.title}</span>
                <span className="block truncate text-[11.5px] text-ink-3 t-num">
                  {e.day} {MONTHS_GEN[now.getMonth()]} · {v?.name}
                </span>
              </span>
              <span className="shrink-0 text-right t-num">
                <span className="block text-[13px] font-semibold text-live">−{tenge(e.original - e.paid)}</span>
                <span className="block text-[11px] text-ink-3">
                  <span className="line-through">{tenge(e.original)}</span> → {tenge(e.paid)}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {list.length > 4 && (
        <button
          type="button"
          onClick={() => {
            haptic(5);
            setShowAll((v) => !v);
          }}
          className="press mt-1 h-9 w-full rounded-[12px] bg-paper text-[12.5px] font-semibold text-ink"
        >
          {showAll ? "Свернуть" : `Все покупки месяца · ${list.length}`}
        </button>
      )}
      <p className="mt-2.5 text-[11px] leading-snug text-ink-3">
        Потрачено {tenge(spent)}. Каждая погашенная акция, бокс и бронь по акции прибавляются к графику автоматически.
      </p>
    </section>
  );
}
