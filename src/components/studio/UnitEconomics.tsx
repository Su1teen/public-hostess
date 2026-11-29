import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { promoMath, type PromoMath } from "@/data/studio";
import { cx } from "@/lib/utils";
import { Slider, fmt, kzt, mln, pct } from "./kit";

/**
 * Юнит-экономика акции: скидка × прирост × доп.чек × бюджет → прибыль до/после
 * и точка безубыточности. Используется в чате ИИ и во вкладке «Финансы».
 */
export function UnitEconomics({
  init,
  unitLabel = "чек",
  compact = false,
  onChange,
}: {
  init: PromoMath;
  unitLabel?: string;
  compact?: boolean;
  onChange?: (m: PromoMath, r: ReturnType<typeof promoMath>) => void;
}) {
  const [m, setM] = useState<PromoMath>(init);
  const r = useMemo(() => promoMath(m), [m]);
  const set = (patch: Partial<PromoMath>) => {
    const next = { ...m, ...patch };
    setM(next);
    onChange?.(next, promoMath(next));
  };
  const max = Math.max(Math.abs(r.profitBefore), Math.abs(r.profitAfter), 1);
  const ok = r.delta >= 0;

  return (
    <div>
      <div className="grid grid-cols-3 gap-2 text-center">
        <Cell label={`Цена ${unitLabel}а`} value={kzt(r.promoPrice)} sub={`было ${kzt(m.price)}`} />
        <Cell label="Маржа с единицы" value={kzt(r.marginAfter)} sub={`было ${kzt(r.marginBefore)}`} warn={r.marginAfter < r.marginBefore * 0.5} />
        <Cell label="Продаж в окне" value={fmt(r.units)} sub={`было ${fmt(m.baseUnits)}`} />
      </div>

      <div className="mt-4 space-y-2">
        {[
          ["Прибыль без акции", r.profitBefore, "var(--color-stone-2)"],
          ["Прибыль с акцией", r.profitAfter, ok ? "var(--color-live)" : "#b4483b"],
        ].map(([label, val, color]) => (
          <div key={label as string}>
            <div className="flex justify-between text-[12.5px]">
              <span className="text-ink-2">{label as string}</span>
              <span className="font-semibold t-num">{mln(val as number)}</span>
            </div>
            <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-paper">
              <motion.div
                className="h-full rounded-full"
                style={{ background: color as string }}
                animate={{ width: `${Math.max(2, (Math.abs(val as number) / max) * 100)}%` }}
                transition={{ type: "spring", stiffness: 260, damping: 30 }}
              />
            </div>
          </div>
        ))}
      </div>

      <div
        className={cx(
          "mt-3 rounded-[14px] px-3 py-2.5 text-[13px] leading-snug",
          ok ? "bg-live-soft text-[#0b6b3e]" : "bg-[#fbe9e6] text-[#8f3328]",
        )}
      >
        {ok ? (
          <>
            Акция даёт <b className="t-num">+{mln(r.delta)}</b> прибыли в месяц. Безубыточна уже при приросте продаж{" "}
            <b className="t-num">{pct(Math.max(0, r.breakevenUplift))}</b>.
          </>
        ) : Number.isFinite(r.breakevenUnits) ? (
          <>
            В минус на <b className="t-num">{mln(-r.delta)}</b>. Чтобы выйти в ноль, нужен прирост{" "}
            <b className="t-num">{pct(r.breakevenUplift)}</b> — уменьшите скидку или добавьте допродажу.
          </>
        ) : (
          <>Скидка съедает всю маржу: каждая продажа убыточна. Уменьшите скидку.</>
        )}
      </div>

      <div className={cx("mt-3 grid gap-x-4 gap-y-1", compact ? "grid-cols-1" : "grid-cols-1")}>
        <Slider label="Скидка" value={Math.round(m.discount * 100)} min={0} max={60} step={5} format={(n) => `${n}%`} onChange={(n) => set({ discount: n / 100 })} />
        <Slider label="Ожидаемый прирост продаж" value={Math.round(m.uplift * 100)} min={0} max={250} step={5} format={(n) => `+${n}%`} onChange={(n) => set({ uplift: n / 100 })} />
        <Slider label="Допродажа сверху (напитки, десерты)" value={m.extraSpend} min={0} max={Math.round(m.price * 0.6 / 100) * 100} step={100} format={kzt} onChange={(n) => set({ extraSpend: n })} />
        <Slider label="Бюджет продвижения в месяц" value={m.promoCost} min={0} max={500000} step={10000} format={kzt} onChange={(n) => set({ promoCost: n })} />
      </div>
    </div>
  );
}

function Cell({ label, value, sub, warn }: { label: string; value: string; sub: string; warn?: boolean }) {
  return (
    <div className="rounded-[14px] bg-paper px-2 py-2.5">
      <div className="text-[10.5px] leading-tight text-ink-3">{label}</div>
      <div className={cx("mt-1 text-[15px] font-semibold tracking-[-0.02em] t-num", warn && "text-[#b4483b]")}>{value}</div>
      <div className="text-[10.5px] text-ink-3 t-num">{sub}</div>
    </div>
  );
}
