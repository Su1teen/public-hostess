import { motion } from "motion/react";
import { ChevronRight, Info, Send } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { venueById, venues } from "@/data/venues";
import { promosOfVenue } from "@/data/promos";
import { BackButton, PageShell } from "@/components/PageShell";
import { RollNumber, VenueAvatar, spring, toast } from "@/components/ui";
import { useEvents, venueStats, type DailyStat, type TrackedEvent } from "@/lib/analytics";
import { cx, shareLink, timeAgo } from "@/lib/utils";

const fmt = (n: number) => n.toLocaleString("ru-RU");

export function BusinessList() {
  const events = useEvents();
  const navigate = useNavigate();
  return (
    <PageShell>
      <div className="flex items-center gap-3 px-4 pt-safe">
        <BackButton glass={false} />
        <div>
          <h1 className="t-title">Hostess для бизнеса</h1>
          <div className="t-caption">Статистика заведений за 30 дней</div>
        </div>
      </div>
      <div className="mx-4 mt-4 flex gap-2.5 rounded-[18px] bg-accent-soft p-3.5 text-[13.5px] leading-snug text-accent">
        <Info className="mt-0.5 size-[18px] shrink-0" />
        Эти цифры — аргумент для подключения: сколько людей видят заведение, открывают акции и переходят по ним.
      </div>
      <div className="mt-4 space-y-2 px-4 pb-10">
        {venues.map((v, i) => {
          const s = venueStats(v.id, events, v.followers);
          return (
            <motion.button
              key={v.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              onClick={() => navigate(`/business/${v.id}`)}
              className="press flex w-full items-center gap-3 rounded-[20px] bg-white p-3 text-left shadow-[var(--shadow-soft)]"
            >
              <VenueAvatar venue={v} size={44} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold">{v.name}</span>
                <span className="block text-[12.5px] text-ink-3 t-num">
                  {fmt(s.views)} просмотров · {fmt(s.outbound)} переходов
                </span>
              </span>
              <Spark days={s.days} />
              <ChevronRight className="size-5 text-ink-3" />
            </motion.button>
          );
        })}
      </div>
    </PageShell>
  );
}

function Spark({ days }: { days: DailyStat[] }) {
  const max = Math.max(...days.map((d) => d.views));
  const pts = days.map((d, i) => `${(i / (days.length - 1)) * 64},${22 - (d.views / max) * 20}`).join(" ");
  return (
    <svg width="64" height="24" className="shrink-0" aria-hidden>
      <polyline points={pts} fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function BusinessVenue() {
  const { id = "" } = useParams();
  const v = venueById[id];
  const events = useEvents();
  const [range, setRange] = useState<7 | 30>(30);
  const stats = useMemo(() => (v ? venueStats(v.id, events, v.followers) : null), [v, events]);
  if (!v || !stats) return null;
  const days = stats.days.slice(-range);
  const sum = (k: "views" | "details" | "outbound" | "saves") => days.reduce((a, d) => a + d[k], 0);
  const views = sum("views");
  const details = sum("details");
  const outbound = sum("outbound");
  const saves = sum("saves");
  const impressions = Math.round(views * 3.4);
  const promos = promosOfVenue(v.id);

  return (
    <PageShell>
      <div className="flex items-center gap-3 px-4 pt-safe">
        <BackButton glass={false} />
        <VenueAvatar venue={v} size={40} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[19px] font-bold tracking-tight">{v.name}</h1>
          <div className="t-caption">Статистика в Hostess</div>
        </div>
        <button
          onClick={async () => {
            const txt = `${v.name} в Hostess за ${range} дней:\n• ${fmt(views)} просмотров\n• ${fmt(details)} нажали «Подробнее»\n• ${fmt(outbound)} переходов по акциям\n• ${stats.avgDwell} с — среднее время на странице`;
            const r = await shareLink(`Отчёт: ${v.name}`, txt, `${location.origin}/business/${v.id}`);
            if (r === "copied") toast({ title: "Отчёт скопирован" });
          }}
          aria-label="Отправить отчёт"
          className="press grid size-11 place-items-center rounded-full bg-stone"
        >
          <Send className="size-5" />
        </button>
      </div>

      {/* фильтр периода — одной строкой над графиками */}
      <div className="mt-4 flex items-center gap-2 px-4">
        {([7, 30] as const).map((r) => (
          <button key={r} onClick={() => setRange(r)} className={cx("relative h-9 shrink-0 whitespace-nowrap rounded-full px-4 text-[13.5px] font-semibold", range === r ? "text-white" : "bg-stone text-ink-2")}>
            {range === r && <motion.span layoutId="range" className="absolute inset-0 rounded-full bg-ink" transition={spring.base} />}
            <span className="relative">{r} дней</span>
          </button>
        ))}
        <span className="ml-auto min-w-0 text-right text-[11.5px] leading-tight text-ink-3">демо-история +<br />события устройства</span>
      </div>

      {/* KPI */}
      <div className="mt-4 grid grid-cols-2 gap-2 px-4">
        <Kpi label="Просмотры страницы" value={views} hero />
        <Kpi label="Нажали «Подробнее»" value={details} sub={`${Math.round((details / views) * 100)}% от просмотров`} />
        <Kpi label="Переходы по акциям" value={outbound} sub="Instagram, сайт, бронь" />
        <Kpi label="Среднее время" value={stats.avgDwell} suffix=" с" sub="на странице заведения" />
        <Kpi label="Сохранения акций" value={saves} />
        <Kpi label="Новые подписчики" value={Math.round(stats.subscribersGained * (range / 30))} />
      </div>

      {/* график просмотров */}
      <div className="mt-6 px-4">
        <h2 className="t-headline">Просмотры по дням</h2>
        <LineChart days={days} />
      </div>

      {/* воронка */}
      <div className="mt-6 px-4">
        <h2 className="t-headline">Воронка</h2>
        <p className="t-caption mt-0.5">От показа в ленте до перехода к заведению</p>
        <Funnel
          steps={[
            ["Показы в ленте и на карте", impressions],
            ["Открыли страницу", views],
            ["Нажали «Подробнее»", details],
            ["Перешли по акции", outbound],
          ]}
        />
      </div>

      {/* акции */}
      <div className="mt-6 px-4">
        <h2 className="t-headline">Акции</h2>
        <table className="mt-2 w-full text-[13.5px]">
          <thead>
            <tr className="text-left text-[12px] text-ink-3">
              <th className="py-2 font-medium">Акция</th>
              <th className="py-2 text-right font-medium">Просм.</th>
              <th className="py-2 text-right font-medium">Перех.</th>
              <th className="py-2 text-right font-medium">Сохр.</th>
            </tr>
          </thead>
          <tbody>
            {promos.map((p, i) => {
              const share = [0.58, 0.28, 0.14][i] ?? 0.1;
              const mine = (e: TrackedEvent["e"]) => stats.mine.filter((x) => x.p === p.id && x.e === e).length;
              return (
                <tr key={p.id} className="border-t border-line">
                  <td className="max-w-[160px] truncate py-2.5 pr-2 font-medium">{p.title}</td>
                  <td className="py-2.5 text-right t-num">{fmt(Math.round(views * share) + mine("promo_view"))}</td>
                  <td className="py-2.5 text-right t-num">{fmt(Math.round(outbound * share) + mine("outbound_click"))}</td>
                  <td className="py-2.5 text-right t-num">{fmt(Math.round(saves * share) + mine("save"))}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* живые события */}
      <div className="mt-6 px-4 pb-12">
        <h2 className="t-headline">Живые события</h2>
        <p className="t-caption mt-0.5">Что вы сделали в демо — так это видит заведение</p>
        <div className="mt-3 space-y-1.5">
          {stats.mine.length === 0 && <div className="rounded-[16px] bg-stone p-3 text-[13.5px] text-ink-3">Пока пусто. Откройте акцию или нажмите «Подписаться» — событие появится здесь.</div>}
          {[...stats.mine].reverse().slice(0, 12).map((e, i) => (
            <div key={i} className="flex items-center gap-2 text-[13.5px]">
              <span className="size-1.5 rounded-full bg-accent" />
              <span className="flex-1">{EVENT_LABEL[e.e]}{e.value ? ` · ${Math.round(e.value / 1000)} с` : ""}</span>
              <span className="text-ink-3">{timeAgo(e.t)}</span>
            </div>
          ))}
        </div>
      </div>
    </PageShell>
  );
}

const EVENT_LABEL: Record<TrackedEvent["e"], string> = {
  impression: "Показ карточки",
  venue_view: "Открыли страницу заведения",
  promo_view: "Открыли акцию",
  details_click: "Нажали «Подробнее»",
  outbound_click: "Перешли по акции",
  save: "Сохранили акцию",
  favorite: "Добавили в избранное",
  subscribe: "Подписались",
  share: "Поделились",
  map_pin_click: "Нажали метку на карте",
  ai_suggested: "ИИ предложил место",
  dwell: "Время на странице",
};

function Kpi({ label, value, sub, suffix, hero }: { label: string; value: number; sub?: string; suffix?: string; hero?: boolean }) {
  return (
    <div className={cx("rounded-[20px] p-3.5", hero ? "col-span-2 bg-ink text-white" : "bg-stone")}>
      <div className={cx("text-[12.5px]", hero ? "text-white/60" : "text-ink-3")}>{label}</div>
      <div className={cx("mt-1 font-bold tracking-tight", hero ? "text-[40px] leading-none" : "text-[24px]")}>
        <RollNumber value={value} />
        {suffix}
      </div>
      {sub && <div className={cx("mt-0.5 text-[12px]", hero ? "text-white/60" : "text-ink-3")}>{sub}</div>}
    </div>
  );
}

/* Линия: одна серия, 2px, приглушённая сетка, перекрестие + подсказка */
function LineChart({ days }: { days: DailyStat[] }) {
  const W = 360;
  const Hh = 170;
  const pad = { l: 34, r: 8, t: 12, b: 22 };
  const max = Math.ceil(Math.max(...days.map((d) => d.views)) / 100) * 100;
  const x = (i: number) => pad.l + (i / (days.length - 1)) * (W - pad.l - pad.r);
  const yv = (v: number) => pad.t + (1 - v / max) * (Hh - pad.t - pad.b);
  const path = days.map((d, i) => `${i ? "L" : "M"}${x(i)},${yv(d.views)}`).join(" ");
  const area = `${path} L${x(days.length - 1)},${yv(0)} L${x(0)},${yv(0)} Z`;
  const [hover, setHover] = useState<number | null>(null);
  const ref = useRef<SVGSVGElement>(null);
  const onMove = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect();
    const rel = ((clientX - r.left) / r.width) * W;
    const i = Math.round(((rel - pad.l) / (W - pad.l - pad.r)) * (days.length - 1));
    setHover(Math.max(0, Math.min(days.length - 1, i)));
  };
  const h = hover !== null ? days[hover] : null;
  return (
    <div className="relative mt-2">
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${Hh}`}
        className="w-full touch-none"
        onPointerMove={(e) => onMove(e.clientX)}
        onPointerDown={(e) => onMove(e.clientX)}
        onPointerLeave={() => setHover(null)}
        role="img"
        aria-label="Просмотры по дням"
      >
        <defs>
          <linearGradient id="area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#2f5be0" stopOpacity="0.18" />
            <stop offset="1" stopColor="#2f5be0" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={yv(max * t)} y2={yv(max * t)} stroke="#ececef" strokeWidth="1" />
            <text x={pad.l - 6} y={yv(max * t) + 3.5} textAnchor="end" fontSize="10" fill="#9599a1">
              {Math.round(max * t)}
            </text>
          </g>
        ))}
        {[0, Math.floor((days.length - 1) / 2), days.length - 1].map((i) => (
          <text key={i} x={x(i)} y={Hh - 5} textAnchor={i === 0 ? "start" : i === days.length - 1 ? "end" : "middle"} fontSize="10" fill="#9599a1">
            {days[i].date.toLocaleDateString("ru-RU", { day: "numeric", month: "short" })}
          </text>
        ))}
        <motion.path d={area} fill="url(#area)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }} />
        <motion.path key={days.length} d={path} fill="none" stroke="#2f5be0" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }} />
        {h && hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={yv(0)} stroke="#111214" strokeOpacity="0.25" strokeWidth="1" />
            <circle cx={x(hover)} cy={yv(h.views)} r="5" fill="#2f5be0" stroke="#fff" strokeWidth="2" />
          </g>
        )}
      </svg>
      {h && hover !== null && (
        <div
          className="pointer-events-none absolute top-0 rounded-[12px] bg-ink px-2.5 py-1.5 text-[12px] text-white shadow-[var(--shadow-float)]"
          style={{ left: `${(x(hover) / W) * 100}%`, transform: `translateX(${hover > days.length * 0.6 ? "-105%" : "8px"})` }}
        >
          <div className="text-white/60">{h.date.toLocaleDateString("ru-RU", { weekday: "short", day: "numeric", month: "long" })}</div>
          <div className="font-semibold t-num">{fmt(h.views)} просмотров</div>
          <div className="text-white/70 t-num">{fmt(h.outbound)} переходов</div>
        </div>
      )}
    </div>
  );
}

function Funnel({ steps }: { steps: [string, number][] }) {
  const max = steps[0][1];
  return (
    <div className="mt-3 space-y-2.5">
      {steps.map(([label, n], i) => (
        <div key={label} className="group">
          <div className="flex justify-between text-[13px]">
            <span className="text-ink-2">{label}</span>
            <span className="font-semibold t-num">
              {fmt(n)}
              {i > 0 && <span className="ml-1.5 font-normal text-ink-3">{Math.round((n / steps[i - 1][1]) * 100)}%</span>}
            </span>
          </div>
          <div className="mt-1 h-3 rounded-[4px] bg-stone">
            <motion.div
              className="h-full rounded-[4px] bg-accent"
              initial={{ width: 0 }}
              whileInView={{ width: `${Math.max(2, (n / max) * 100)}%` }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, ...spring.gentle }}
              title={`${label}: ${fmt(n)}`}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
