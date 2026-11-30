import { motion } from "motion/react";
import { ChevronRight, Info } from "lucide-react";
import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { venues } from "@/data/venues";
import { BackButton, PageShell } from "@/components/PageShell";
import { ICON_STROKE, RollNumber, VenueAvatar, spring } from "@/components/ui";
import { useEvents, venueStats, type DailyStat, type TrackedEvent } from "@/lib/analytics";

const fmt = (n: number) => n.toLocaleString("ru-RU");

export function BusinessList() {
  const events = useEvents();
  const navigate = useNavigate();

  return (
    <PageShell>
      <div className="flex items-center gap-3 px-4 pt-safe">
        <BackButton glass={false} />
        <div>
          <h1 className="t-title">Hostess Studio</h1>
          <div className="t-caption">Кабинеты заведений · демо</div>
        </div>
      </div>

      <div className="mx-4 mt-4 flex gap-2.5 rounded-[18px] bg-accent-soft p-3.5 text-[13px] leading-snug text-accent">
        <Info className="mt-0.5 size-4 shrink-0" strokeWidth={ICON_STROKE} />
        <span className="min-w-0 flex-1 break-words">
          Кабинет заведения: ИИ-аналитик, креативы для соцсетей, меню, финансы и маркетинг. Откройте любое место — данные демо построены на его реальном меню.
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

export const EVENT_LABEL: Record<TrackedEvent["e"], string> = {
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

export function Kpi({ label, value, sub, suffix }: { label: string; value: number; sub?: string; suffix?: string }) {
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

export function LineChart({ days }: { days: DailyStat[] }) {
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

export function Funnel({ steps }: { steps: [string, number][] }) {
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
