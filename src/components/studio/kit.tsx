import { AnimatePresence, motion } from "motion/react";
import { ArrowDownRight, ArrowUpRight, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AppPortal, spring } from "@/components/ui";
import { cx } from "@/lib/utils";

export const fmt = (n: number) => Math.round(n).toLocaleString("ru-RU").replace(/,/g, " ");
export const kzt = (n: number) => `${fmt(n)} ₸`;
export const mln = (n: number) =>
  Math.abs(n) >= 1_000_000 ? `${(n / 1_000_000).toFixed(1).replace(".", ",")} млн ₸` : `${fmt(Math.round(n / 1000))} тыс ₸`;
export const pct = (x: number, d = 0) => `${(x * 100).toFixed(d).replace(".", ",")}%`;

/* ─── Панель ────────────────────────────────────────────── */
export function Panel({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={cx("rounded-[22px] bg-surface p-4 shadow-[var(--shadow-hairline)]", className)}>
      {children}
    </section>
  );
}

export function PanelHead({ title, sub, action }: { title: string; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="t-headline">{title}</h2>
        {sub && <p className="t-caption mt-0.5">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Delta({ value, suffix = "%", invert = false, className }: { value: number; suffix?: string; invert?: boolean; className?: string }) {
  const good = invert ? value < 0 : value >= 0;
  const Icon = value >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cx("inline-flex items-center gap-0.5 text-[12px] font-semibold t-num", good ? "text-live" : "text-[#b4483b]", className)}>
      <Icon className="size-3.5" strokeWidth={2.2} />
      {value > 0 ? "+" : ""}
      {String(value).replace(".", ",")}
      {suffix}
    </span>
  );
}

/* ─── Сегментированный переключатель ────────────────────── */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  layoutId,
  className,
}: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
  layoutId: string;
  className?: string;
}) {
  return (
    <div className={cx("flex rounded-full bg-stone p-[3px]", className)} role="tablist">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="tab"
          aria-selected={value === o.id}
          onClick={() => onChange(o.id)}
          data-group={layoutId}
          className={cx(
            "h-8 flex-1 whitespace-nowrap rounded-full px-3 text-[12.5px] font-semibold transition-[background-color,color,box-shadow] duration-200",
            value === o.id ? "bg-surface text-ink shadow-[var(--shadow-soft)]" : "text-ink-2",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ─── Горизонтальные бары ───────────────────────────────── */
export function Bars({
  rows,
  format = (n: number) => pct(n),
  max,
}: {
  rows: { label: ReactNode; value: number; color?: string; note?: ReactNode }[];
  format?: (n: number) => string;
  max?: number;
}) {
  const m = max ?? Math.max(...rows.map((r) => r.value), 0.0001);
  return (
    <div className="space-y-2.5">
      {rows.map((r, i) => (
        <div key={i}>
          <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
            <span className="min-w-0 truncate text-ink-2">{r.label}</span>
            <span className="shrink-0 font-semibold t-num">
              {format(r.value)}
              {r.note && <span className="ml-1.5 font-normal text-ink-3">{r.note}</span>}
            </span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-paper">
            <motion.div
              className="h-full rounded-full"
              style={{ background: r.color ?? "var(--color-ink)" }}
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(1.5, (r.value / m) * 100)}%` }}
              transition={{ delay: i * 0.05, ...spring.gentle }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─── Колонки (вертикальные бары, с подсветкой выбранного) ─ */
export function Columns({
  values,
  labels,
  highlight,
  stack,
  height = 120,
  onPick,
  format = fmt,
  colors = ["var(--color-ink)", "var(--color-accent)"],
}: {
  values: number[];
  labels: string[];
  highlight?: number;
  stack?: number[];
  height?: number;
  onPick?: (i: number) => void;
  format?: (n: number) => string;
  colors?: [string, string] | string[];
}) {
  const max = Math.max(...values) || 1;
  const [hover, setHover] = useState<number | null>(null);
  const active = hover ?? highlight ?? values.length - 1;
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between text-[12px]">
        <span className="text-ink-3">{labels[active]}</span>
        <span className="font-semibold t-num">
          {format(values[active])}
          {stack && <span className="ml-1.5 font-normal text-accent">из них Hostess {format(stack[active])}</span>}
        </span>
      </div>
      <div className="flex items-end gap-[5px]" style={{ height }} onPointerLeave={() => setHover(null)}>
        {values.map((v, i) => (
          <button
            key={i}
            type="button"
            aria-label={`${labels[i]}: ${format(v)}`}
            onPointerEnter={() => setHover(i)}
            onClick={() => {
              setHover(i);
              onPick?.(i);
            }}
            className="relative flex h-full flex-1 flex-col justify-end"
          >
            <motion.span
              className="relative block w-full overflow-hidden rounded-[5px]"
              style={{ background: i === active ? colors[0] : "var(--color-stone-2)" }}
              initial={{ height: 0 }}
              animate={{ height: `${(v / max) * 100}%` }}
              transition={{ delay: i * 0.025, ...spring.gentle }}
            >
              {stack && (
                <span className="absolute inset-x-0 bottom-0 block" style={{ height: `${(stack[i] / v) * 100}%`, background: colors[1], opacity: i === active ? 1 : 0.55 }} />
              )}
            </motion.span>
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex gap-[5px]">
        {labels.map((l, i) => (
          <span key={i} className={cx("flex-1 text-center text-[10px] t-num", i === active ? "font-semibold text-ink" : "text-ink-3")}>
            {labels.length > 8 && i % 2 && i !== active ? "" : l}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ─── Кольцевая диаграмма ───────────────────────────────── */
export function Donut({ parts, size = 112, center }: { parts: [string, number, string][]; size?: number; center?: ReactNode }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="flex items-center gap-4">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 100 100" className="size-full -rotate-90">
          <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-paper)" strokeWidth="12" />
          {parts.map(([label, share, color]) => {
            const dash = share * c;
            const el = (
              <motion.circle
                key={label}
                cx="50"
                cy="50"
                r={r}
                fill="none"
                stroke={color}
                strokeWidth="12"
                strokeDasharray={`${dash - 1.2} ${c}`}
                strokeDashoffset={-acc}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              />
            );
            acc += dash;
            return el;
          })}
        </svg>
        {center && <div className="absolute inset-0 grid place-items-center text-center">{center}</div>}
      </div>
      <div className="min-w-0 flex-1 space-y-1.5">
        {parts.map(([label, share, color]) => (
          <div key={label} className="flex items-center gap-2 text-[12.5px]">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: color }} />
            <span className="min-w-0 flex-1 truncate text-ink-2">{label}</span>
            <span className="font-semibold t-num">{pct(share)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Тепловая карта загрузки ───────────────────────────── */
export function Heatmap({
  heat,
  days,
  hours,
  mark,
  onPick,
}: {
  heat: number[][];
  days: string[];
  hours: number[];
  mark?: { day: number; from: number; to: number };
  onPick?: (day: number, hour: number) => void;
}) {
  const [sel, setSel] = useState<{ d: number; h: number } | null>(null);
  const cur = sel ? heat[sel.d][sel.h] : null;
  return (
    <div>
      <div className="mb-2 h-4 text-[12px] text-ink-3">
        {sel && cur !== null ? (
          <span>
            {days[sel.d]}, {hours[sel.h]}:00 — загрузка <b className="text-ink t-num">{pct(cur)}</b>
          </span>
        ) : (
          "Нажмите на ячейку"
        )}
      </div>
      <div className="grid gap-[3px]" style={{ gridTemplateColumns: `22px repeat(${hours.length}, 1fr)` }}>
        {heat.map((row, d) => (
          <div key={d} className="contents">
            <span className="self-center text-[10px] text-ink-3">{days[d]}</span>
            {row.map((v, h) => {
              const inMark = mark && mark.day === d && hours[h] >= mark.from && hours[h] < mark.to;
              const on = sel?.d === d && sel?.h === h;
              return (
                <button
                  key={h}
                  type="button"
                  aria-label={`${days[d]} ${hours[h]}:00, ${pct(v)}`}
                  onClick={() => {
                    setSel({ d, h });
                    onPick?.(d, hours[h]);
                  }}
                  className={cx("aspect-square rounded-[3px] transition-transform", on && "scale-125")}
                  style={{
                    background: `rgb(18 19 22 / ${0.06 + v * 0.88})`,
                    boxShadow: inMark ? "0 0 0 1.5px var(--color-accent)" : on ? "0 0 0 1.5px #fff, 0 0 0 3px var(--color-ink)" : undefined,
                  }}
                />
              );
            })}
          </div>
        ))}
        <span />
        {hours.map((h, i) => (
          <span key={h} className="text-center text-[9px] text-ink-3 t-num">
            {i % 3 === 0 && i < hours.length - 1 ? h : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ─── Слайдер ───────────────────────────────────────────── */
export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  format,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  format: (n: number) => string;
  onChange: (n: number) => void;
}) {
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <label className="block">
      <span className="flex items-baseline justify-between text-[12.5px]">
        <span className="text-ink-2">{label}</span>
        <span className="font-semibold t-num">{format(value)}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(+e.target.value)}
        className="studio-range mt-0.5"
        style={{ ["--fill" as string]: `${fill}%` }}
      />
    </label>
  );
}

/* ─── Нижний лист (через AppPortal, z-[120]) ────────────── */
export function Sheet({
  open,
  onClose,
  title,
  children,
  tall = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  tall?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  return (
    <AppPortal>
      <AnimatePresence>
        {open && (
          <motion.div
            className="absolute inset-0 z-[120] flex items-end bg-ink/45 backdrop-blur-[3px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={title}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={spring.sheet}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(_, i) => (i.offset.y > 110 || i.velocity.y > 600) && onClose()}
              onClick={(e) => e.stopPropagation()}
              className={cx(
                "flex w-full flex-col rounded-t-[28px] bg-canvas shadow-[0_-24px_60px_-16px_rgb(0_0_0/0.4)]",
                tall ? "h-[92%]" : "max-h-[90%]",
              )}
            >
              <div className="relative flex shrink-0 items-center justify-between px-5 pb-2 pt-3">
                <span className="absolute left-1/2 top-2 h-1 w-9 -translate-x-1/2 rounded-full bg-stone-2" />
                <h3 className="t-title mt-2">{title}</h3>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Закрыть"
                  className="press mt-2 grid size-9 place-items-center rounded-full bg-stone text-ink"
                >
                  <X className="size-4" strokeWidth={2.2} />
                </button>
              </div>
              <div
                className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-5"
                style={{ paddingBottom: "calc(var(--sab) + 24px)" }}
                onPointerDownCapture={(e) => e.stopPropagation()}
              >
                {children}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppPortal>
  );
}

/* ─── Печать текста (ответы ИИ) ─────────────────────────── */
export function useTypewriter(text: string, enabled: boolean, speed = 14) {
  const [n, setN] = useState(enabled ? 0 : text.length);
  const raf = useRef(0);
  useEffect(() => {
    if (!enabled) {
      setN(text.length);
      return;
    }
    let i = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const step = Math.max(1, Math.floor((t - last) / speed));
      if (t - last >= speed) {
        i = Math.min(text.length, i + step);
        last = t;
        setN(i);
      }
      if (i < text.length) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [text, enabled, speed]);
  return { shown: text.slice(0, n), done: n >= text.length };
}
