import { motion } from "motion/react";
import { ChevronRight, Info, Package, Send, TrendingUp, Wand2 } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { venueById, venues } from "@/data/venues";
import { promosOfVenue } from "@/data/promos";
import { eveningDrops } from "@/data/experiences";
import { BackButton, PageShell } from "@/components/PageShell";
import { PosterStudioSheet } from "@/components/PosterStudio";
import { ICON_STROKE, RollNumber, VenueAvatar, spring, toast } from "@/components/ui";
import { useEvents, venueStats, type DailyStat, type TrackedEvent } from "@/lib/analytics";
import { cx, shareLink, tenge, timeAgo } from "@/lib/utils";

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
          <div className="t-caption">Аналитика заведений за 30 дней</div>
        </div>
      </div>

      <div className="mx-4 mt-4 flex gap-2.5 rounded-[18px] bg-accent-soft p-3.5 text-[13px] leading-snug text-accent">
        <Info className="mt-0.5 size-4 shrink-0" strokeWidth={ICON_STROKE} />
        <span>
          Живые метрики как аргумент для подключения: сколько гостей видят заведение, открывают акции и переходят по ним.
        </span>
      </div>

      <div className="mt-4 space-y-2 px-4 pb-10">
        {venues.map((v) => {
          const s = venueStats(v.id, events, v.followers);
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => navigate(`/business/${v.id}`)}
              className="press flex w-full items-center gap-3 rounded-[20px] bg-surface p-3 text-left shadow-[var(--shadow-hairline)]"
            >
              <VenueAvatar venue={v} size={42} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14.5px] font-semibold tracking-[-0.012em]">{v.name}</span>
                <span className="block text-[12px] text-ink-3 t-num">
                  {fmt(s.views)} просмотров · {fmt(s.outbound)} переходов
                </span>
              </span>
              <Spark days={s.days} />
              <ChevronRight className="size-4 text-ink-3" strokeWidth={2} />
            </button>
          );
        })}
      </div>
    </PageShell>
  );
}

function Spark({ days }: { days: DailyStat[] }) {
  const max = Math.max(...days.map((d) => d.views));
  const pts = days.map((d, i) => `${(i / (days.length - 1)) * 60},${20 - (d.views / max) * 18}`).join(" ");
  return (
    <svg width="60" height="22" className="shrink-0" aria-hidden>
      <polyline
        points={pts}
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BusinessVenue() {
  const { id = "" } = useParams();
  const v = venueById[id];
  const events = useEvents();
  const [range, setRange] = useState<7 | 30>(30);
  const [studioOpen, setStudioOpen] = useState(false);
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
  const subs = Math.round(stats.subscribersGained * (range / 30));
  // Оценка потенциальной выручки: ~28% переходов конвертируются в визит × средний чек на двоих
  const estimatedRevenue = Math.round(outbound * 0.28 * v.avgCheck * 1.6);
  const drop = eveningDrops.find((d) => d.venueId === v.id);
  const dropsSold = drop ? Math.round((range / 30) * 118) : Math.round((range / 30) * 64);
  const savedDropRevenue = dropsSold * (drop ? drop.dropPrice : 2490);

  return (
    <PageShell>
      <div className="flex items-center gap-3 px-4 pt-safe">
        <BackButton glass={false} />
        <VenueAvatar venue={v} size={38} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[18px] font-semibold tracking-[-0.02em]">{v.name}</h1>
          <div className="t-caption">Аналитика в Hostess</div>
        </div>
        <button
          type="button"
          onClick={async () => {
            const txt = `${v.name} в Hostess за ${range} дней:\n• ${fmt(views)} просмотров\n• ${fmt(details)} нажали «Подробнее»\n• ${fmt(outbound)} переходов по акциям\n• ${stats.avgDwell} с — среднее время на странице\n• Оценка выручки: ~${tenge(estimatedRevenue)}`;
            const r = await shareLink(`Отчёт: ${v.name}`, txt, `${location.origin}/business/${v.id}`);
            if (r === "copied") toast({ title: "Отчёт для владельца скопирован" });
          }}
          aria-label="Отправить отчёт"
          className="press grid size-10 place-items-center rounded-full bg-surface text-ink shadow-[var(--shadow-soft)]"
        >
          <Send className="size-4" strokeWidth={ICON_STROKE} />
        </button>
      </div>

      {/* Период */}
      <div className="mt-4 flex items-center gap-2 px-4">
        {([7, 30] as const).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRange(r)}
            className={cx(
              "relative h-8 shrink-0 rounded-full px-3.5 text-[13px] font-semibold transition-colors",
              range === r ? "text-white" : "bg-stone text-ink-2",
            )}
          >
            {range === r && (
              <motion.span layoutId="range" className="absolute inset-0 rounded-full bg-ink" transition={spring.base} />
            )}
            <span className="relative">{r} дней</span>
          </button>
        ))}
        <span className="ml-auto text-right text-[11px] leading-tight text-ink-3">
          демо + ваши
          <br />
          живые клики
        </span>
      </div>

      {/* Главная карточка продаж (Pitch KPI + Оценка выручки) */}
      <div className="mt-4 px-4">
        <div className="rounded-[24px] bg-ink p-4 text-white shadow-[0_18px_38px_-18px_rgb(18_19_22/0.55)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] text-white/60">Просмотры страницы · {range} дн.</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-live/20 px-2 py-0.5 text-[11px] font-semibold text-[#4ade80]">
              <TrendingUp className="size-3" /> Топ-15% района
            </span>
          </div>
          <div className="mt-1.5 text-[38px] font-semibold leading-none tracking-[-0.035em]">
            <RollNumber value={views} />
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-white/12 pt-3 text-[12.5px]">
            <span className="text-white/65">Потенциал выручки от Hostess</span>
            <span className="t-mono font-semibold text-white">~{tenge(estimatedRevenue)}</span>
          </div>
        </div>
      </div>

      {/* Ровная 2×2 сетка KPI (никаких одиноких карточек!) */}
      <div className="mt-2.5 grid grid-cols-2 gap-2.5 px-4">
        <Kpi label="Нажали «Подробнее»" value={details} sub={`${Math.round((details / views) * 100)}% от просмотров`} />
        <Kpi label="Переходы по акциям" value={outbound} sub="Instagram, сайт, бронь" />
        <Kpi label="Среднее время" value={stats.avgDwell} suffix=" с" sub="на странице места" />
        <Kpi label="Подписчики / сохр." value={subs} sub={`+${fmt(saves)} сохранений`} />
      </div>

      {/* Спасённая выручка с Вечерних дропов + AI Poster Studio */}
      <div className="mt-4 grid grid-cols-1 gap-2.5 px-4">
        <div className="flex items-center justify-between gap-3 rounded-[22px] bg-surface p-4 shadow-[var(--shadow-hairline)]">
          <div className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-[#fef3c7] text-[#b45309]">
              <Package className="size-5" strokeWidth={ICON_STROKE} />
            </span>
            <div>
              <div className="text-[12px] text-ink-3">Спасённая выручка · Вечерние дропы ({range} дн.)</div>
              <div className="mt-0.5 text-[20px] font-semibold tracking-[-0.02em] text-ink t-num">
                +{tenge(savedDropRevenue)}
              </div>
              <div className="text-[11.5px] text-live">{dropsSold} боксов разобрано · 0% списаний</div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setStudioOpen(true)}
          className="obsidian-gold press flex items-center justify-between gap-3 rounded-[22px] p-4 text-left text-white"
        >
          <div className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-[#e5b95c]/18 text-[#e5b95c]">
              <Wand2 className="size-5" strokeWidth={ICON_STROKE} />
            </span>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#e5b95c]">
                AI Poster Studio
              </div>
              <div className="mt-0.5 text-[15.5px] font-semibold text-white">
                Собрать постер 4:5 и Stories за 10 сек
              </div>
              <div className="text-[12px] text-white/65">1 фото → фирменная афиша Hostess + экспорт в Instagram</div>
            </div>
          </div>
          <ChevronRight className="size-4 shrink-0 text-[#e5b95c]" />
        </button>
      </div>

      {/* График просмотров */}
      <div className="mt-5 px-4">
        <div className="rounded-[22px] bg-surface p-4 shadow-[var(--shadow-hairline)]">
          <h2 className="t-headline">Просмотры по дням</h2>
          <LineChart days={days} />
        </div>
      </div>

      {/* Воронка */}
      <div className="mt-4 px-4">
        <div className="rounded-[22px] bg-surface p-4 shadow-[var(--shadow-hairline)]">
          <h2 className="t-headline">Воронка интереса</h2>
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
      </div>

      {/* Таблица акций */}
      <div className="mt-4 px-4">
        <div className="rounded-[22px] bg-surface p-4 shadow-[var(--shadow-hairline)]">
          <h2 className="t-headline">Эффективность акций</h2>
          <table className="mt-2 w-full text-[13px]">
            <thead>
              <tr className="text-left text-[11.5px] text-ink-3">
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
                    <td className="max-w-[155px] truncate py-2.5 pr-2 font-medium">{p.title}</td>
                    <td className="py-2.5 text-right t-mono text-[12px]">
                      {fmt(Math.round(views * share) + mine("promo_view"))}
                    </td>
                    <td className="py-2.5 text-right t-mono text-[12px]">
                      {fmt(Math.round(outbound * share) + mine("outbound_click"))}
                    </td>
                    <td className="py-2.5 text-right t-mono text-[12px]">
                      {fmt(Math.round(saves * share) + mine("save"))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Живые события устройства */}
      <div className="mt-4 px-4 pb-12">
        <div className="rounded-[22px] bg-surface p-4 shadow-[var(--shadow-hairline)]">
          <h2 className="t-headline">Живые события</h2>
          <p className="t-caption mt-0.5">Ваши действия в этом демо в реальном времени</p>
          <div className="mt-3 space-y-2">
            {stats.mine.length === 0 && (
              <div className="rounded-[14px] bg-paper p-3 text-[13px] text-ink-3">
                Пока пусто. Откройте акцию, подпишитесь или нажмите «Перейти» — событие сразу появится здесь.
              </div>
            )}
            {[...stats.mine]
              .reverse()
              .slice(0, 12)
              .map((e, i) => (
                <div key={i} className="flex items-center gap-2 text-[13px]">
                  <span className="size-1.5 rounded-full bg-accent" />
                  <span className="flex-1">
                    {EVENT_LABEL[e.e]}
                    {e.value ? ` · ${Math.round(e.value / 1000)} с` : ""}
                  </span>
                  <span className="text-[12px] text-ink-3">{timeAgo(e.t)}</span>
                </div>
              ))}
          </div>
        </div>
      </div>

      <PosterStudioSheet venue={v} open={studioOpen} onClose={() => setStudioOpen(false)} />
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

function Kpi({ label, value, sub, suffix }: { label: string; value: number; sub?: string; suffix?: string }) {
  return (
    <div className="rounded-[20px] bg-surface p-3.5 shadow-[var(--shadow-hairline)]">
      <div className="text-[12px] text-ink-3">{label}</div>
      <div className="mt-1 text-[23px] font-semibold tracking-[-0.025em]">
        <RollNumber value={value} />
        {suffix}
      </div>
      {sub && <div className="mt-0.5 truncate text-[11.5px] text-ink-3">{sub}</div>}
    </div>
  );
}

function LineChart({ days }: { days: DailyStat[] }) {
  const W = 340;
  const Hh = 160;
  const pad = { l: 32, r: 8, t: 12, b: 22 };
  const max = Math.ceil(Math.max(...days.map((d) => d.views)) / 100) * 100;
  const x = (i: number) => pad.l + (i / (days.length - 1)) * (W - pad.l - pad.r);
  const yv = (v: number) => pad.t + (1 - v / max) * (Hh - pad.t - pad.b);
  const path = days.map((d, i) => `${i ? "L" : "M"}${x(i)},${yv(d.views)}`).join(" ");
  const area = `${path} L${x(days.length - 1)},${yv(0)} L${x(0)},${yv(0)} Z`;
  const [hover, setHover] = useState<number | null>(null);
  const ref = useRef<SVGSVGElement>(null);

  const onMove = (clientX: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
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
            <stop offset="0" stopColor="#2754d4" stopOpacity="0.16" />
            <stop offset="1" stopColor="#2754d4" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={yv(max * t)} y2={yv(max * t)} stroke="#eeebe5" strokeWidth="1" />
            <text x={pad.l - 6} y={yv(max * t) + 3.5} textAnchor="end" fontSize="10" fill="#8c9099">
              {Math.round(max * t)}
            </text>
          </g>
        ))}
        {[0, Math.floor((days.length - 1) / 2), days.length - 1].map((i) => (
          <text
            key={i}
            x={x(i)}
            y={Hh - 5}
            textAnchor={i === 0 ? "start" : i === days.length - 1 ? "end" : "middle"}
            fontSize="10"
            fill="#8c9099"
          >
            {days[i].date.toLocaleDateString("ru-RU", { day: "numeric", month: "short" })}
          </text>
        ))}
        <motion.path d={area} fill="url(#area)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }} />
        <motion.path
          key={days.length}
          d={path}
          fill="none"
          stroke="#2754d4"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
        {h && hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={yv(0)} stroke="#121316" strokeOpacity="0.2" strokeWidth="1" />
            <circle cx={x(hover)} cy={yv(h.views)} r="4.5" fill="#2754d4" stroke="#fff" strokeWidth="2" />
          </g>
        )}
      </svg>
      {h && hover !== null && (
        <div
          className="pointer-events-none absolute top-0 rounded-[12px] bg-ink px-2.5 py-1.5 text-[11.5px] text-white shadow-[var(--shadow-float)]"
          style={{ left: `${(x(hover) / W) * 100}%`, transform: `translateX(${hover > days.length * 0.6 ? "-105%" : "8px"})` }}
        >
          <div className="text-white/60">
            {h.date.toLocaleDateString("ru-RU", { weekday: "short", day: "numeric", month: "long" })}
          </div>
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
        <div key={label}>
          <div className="flex justify-between text-[12.5px]">
            <span className="text-ink-2">{label}</span>
            <span className="font-semibold t-num">
              {fmt(n)}
              {i > 0 && <span className="ml-1.5 font-normal text-ink-3">{Math.round((n / steps[i - 1][1]) * 100)}%</span>}
            </span>
          </div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-paper">
            <motion.div
              className="h-full rounded-full bg-accent"
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(2, (n / max) * 100)}%` }}
              transition={{ delay: i * 0.08, ...spring.gentle }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
