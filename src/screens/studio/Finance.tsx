import { motion } from "motion/react";
import { FileDown } from "lucide-react";
import { useState } from "react";
import { WORDS } from "@/data/studio";
import { toast } from "@/components/ui";
import { cx } from "@/lib/utils";
import { Columns, Donut, Panel, PanelHead, Segmented, fmt, kzt, mln, pct } from "@/components/studio/kit";
import { UnitEconomics } from "@/components/studio/UnitEconomics";
import { useStudio } from "./Studio";

type Metric = "revenue" | "profit" | "guests";

export default function Finance() {
  const { d } = useStudio();
  const { months, kpi, vertical } = d;
  const W = WORDS[vertical];
  const [metric, setMetric] = useState<Metric>("revenue");
  const [withAi, setWithAi] = useState(true);
  const cur = months[months.length - 1];
  const tax = Math.round(cur.revenue * 0.04);
  const net = kpi.ebitda - tax;
  const rows: [string, number, "in" | "out" | "sum"][] = [
    ["Выручка", cur.revenue, "in"],
    [vertical === "food" ? "Продукты (фудкост)" : vertical === "retail" ? "Закупка товара" : "Материалы", -cur.cogs, "out"],
    ["ФОТ", -cur.payroll, "out"],
    ["Аренда", -cur.rent, "out"],
    ["Маркетинг", -cur.marketing, "out"],
    ["Коммуналка и прочее", -cur.other, "out"],
    ["EBITDA", kpi.ebitda, "sum"],
    ["Налоги и сборы", -tax, "out"],
    ["Чистая прибыль", net, "sum"],
  ];
  const profitOf = (m: (typeof months)[number]) => m.revenue - m.cogs - m.payroll - m.rent - m.marketing - m.other;
  const series = months.map((m) => (metric === "revenue" ? m.revenue : metric === "profit" ? Math.max(0, profitOf(m)) : Math.round(m.revenue / kpi.avgCheck)));

  // Прогноз декабря: сезонный ×1,24 и эффект акций ИИ
  const decBase = Math.round(months[0].revenue * 1.06);
  const decAi = Math.round(decBase * 1.11);
  const forecast = withAi ? decAi : decBase;
  const hostessSpend = d.channels[0].spend;

  return (
    <div className="space-y-3 px-4 pb-16 pt-4">
      <Panel>
        <PanelHead
          title="P&L за ноябрь"
          sub="Из iiko, Kaspi и банковской выписки"
          action={
            <button
              type="button"
              onClick={() => toast({ title: "Отчёт готовится", body: "PDF для бухгалтера придёт на почту владельца (демо)" })}
              className="press grid size-9 shrink-0 place-items-center rounded-full bg-paper"
              aria-label="Скачать PDF"
            >
              <FileDown className="size-4" />
            </button>
          }
        />
        <div className="mt-3 space-y-0.5">
          {rows.map(([label, val, kind], i) => (
            <div key={label} className={cx("flex items-center gap-3 py-1.5", kind === "sum" && "mt-1 border-t border-line pt-2.5")}>
              <span className={cx("w-[44%] shrink-0 text-[13px]", kind === "sum" ? "font-semibold" : "text-ink-2")}>{label}</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-paper">
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: kind === "in" ? "var(--color-ink)" : kind === "sum" ? (val >= 0 ? "var(--color-live)" : "#b4483b") : "var(--color-stone-2)" }}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(2, (Math.abs(val) / cur.revenue) * 100)}%` }}
                  transition={{ delay: i * 0.04, type: "spring", stiffness: 180, damping: 26 }}
                />
              </div>
              <span className={cx("w-[78px] shrink-0 text-right text-[12.5px] t-num", kind === "sum" ? "font-semibold" : "text-ink-2")}>{mln(val)}</span>
            </div>
          ))}
        </div>
      </Panel>

      <div className="grid grid-cols-2 gap-2">
        <Kpi label={vertical === "food" ? "Фудкост" : "Себестоимость"} value={pct(kpi.foodCost)} note={vertical === "food" ? "норма 28–32%" : "по прайсу"} bad={vertical === "food" && kpi.foodCost > 0.33} />
        <Kpi label="Prime cost" value={pct(kpi.prime)} note="себест. + ФОТ, норма ≤ 62%" bad={kpi.prime > 0.62} />
        <Kpi label="EBITDA" value={pct(kpi.ebitdaPct)} note={mln(kpi.ebitda)} bad={kpi.ebitdaPct < 0.1} />
        <Kpi label="Безубыточность" value={`${fmt(Math.ceil(kpi.breakevenGuests / 30))}/день`} note={`${W.guests} при чеке ${kzt(kpi.avgCheck)}`} />
        <Kpi label="LTV гостя" value={kzt(kpi.ltv)} note="маржа за 12 мес" />
        <Kpi label="CAC" value={kzt(kpi.cac)} note={`LTV/CAC ${(kpi.ltv / Math.max(1, kpi.cac)).toFixed(1).replace(".", ",")}×`} bad={kpi.ltv / Math.max(1, kpi.cac) < 3} />
      </div>

      <Panel>
        <PanelHead title="12 месяцев" sub="Синим — доля, которую привёл Hostess" />
        <Segmented
          className="mt-3"
          value={metric}
          onChange={setMetric}
          layoutId="fin-metric"
          options={[
            { id: "revenue", label: "Выручка" },
            { id: "profit", label: "Прибыль" },
            { id: "guests", label: W.guests.charAt(0).toUpperCase() + W.guests.slice(1) },
          ]}
        />
        <div className="mt-4">
          <Columns
            key={metric}
            values={series}
            stack={metric === "revenue" ? months.map((m) => m.hostess) : undefined}
            labels={months.map((m) => m.label)}
            format={metric === "guests" ? (n) => `${fmt(n)}` : mln}
            height={110}
          />
        </div>
      </Panel>

      <Panel>
        <PanelHead title="Как платят" sub="Ноябрь, по сумме" />
        <div className="mt-3">
          <Donut parts={d.payments} center={<span className="text-[11px] leading-tight text-ink-3">Kaspi<br /><b className="text-[15px] text-ink t-num">{pct(d.payments[0][1])}</b></span>} />
        </div>
        <p className="mt-3 text-[12px] leading-snug text-ink-3">
          Комиссия эквайринга в месяц: ~{mln(cur.revenue * (d.payments[0][1] * 0.0095 + d.payments[1][1] * 0.018 + d.payments[2][1] * 0.015))}. Перевод картового трафика на Kaspi QR сэкономит ~{mln(cur.revenue * d.payments[1][1] * 0.006)}.
        </p>
      </Panel>

      <Panel className="!bg-ink text-white">
        <h2 className="text-[16.5px] font-semibold tracking-[-0.015em]">Отдача от Hostess</h2>
        <p className="mt-0.5 text-[13px] text-white/60">Ноябрь · по броням и QR-кодам акций</p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[
            ["Привёл выручки", mln(cur.hostess)],
            ["Комиссия 8%", mln(hostessSpend)],
            ["ROMI", `${kpi.romi.toFixed(1).replace(".", ",")}×`],
          ].map(([l, v]) => (
            <div key={l} className="rounded-[14px] bg-white/8 p-2.5">
              <div className="text-[11px] text-white/55">{l}</div>
              <div className="mt-1 text-[16px] font-semibold t-num">{v}</div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel>
        <PanelHead
          title="Прогноз на декабрь"
          sub="Сезон корпоративов и подарков"
          action={
            <Segmented
              value={withAi ? "ai" : "base"}
              onChange={(x) => setWithAi(x === "ai")}
              layoutId="fin-fc"
              className="shrink-0"
              options={[
                { id: "base", label: "Как есть" },
                { id: "ai", label: "С ИИ" },
              ]}
            />
          }
        />
        <div className="mt-3 flex items-baseline gap-2">
          <motion.span key={forecast} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="text-[30px] font-semibold tracking-[-0.03em] t-num">
            {mln(forecast)}
          </motion.span>
          {withAi && <span className="text-[13px] font-semibold text-live">+{mln(decAi - decBase)}</span>}
        </div>
        <p className="mt-1 text-[12.5px] leading-snug text-ink-3">
          {withAi
            ? "С тремя акциями ИИ: тихое окно, комбо для «балласта» и сезонный пакет. Расчёт — по эффекту прошлых кампаний."
            : "Без новых акций: только сезонный рост декабря к ноябрю."}
        </p>
      </Panel>

      <Panel>
        <PanelHead title="Калькулятор акции" sub="Проверьте любую скидку до запуска" />
        <div className="mt-3">
          <UnitEconomics
            unitLabel={vertical === "service" ? "визит" : "чек"}
            init={{ price: kpi.avgCheck, cost: Math.round(kpi.avgCheck * kpi.foodCost), discount: 0.2, baseUnits: Math.round(kpi.guestsMonth * 0.12), uplift: 0.5, extraSpend: Math.round((kpi.avgCheck * 0.1) / 100) * 100, promoCost: 120000 }}
          />
        </div>
      </Panel>
    </div>
  );
}

function Kpi({ label, value, note, bad }: { label: string; value: string; note?: string; bad?: boolean }) {
  return (
    <div className="rounded-[18px] bg-surface p-3.5 shadow-[var(--shadow-hairline)]">
      <div className="text-[12px] text-ink-3">{label}</div>
      <div className={cx("mt-1 text-[20px] font-semibold tracking-[-0.025em] t-num", bad && "text-[#b4483b]")}>{value}</div>
      {note && <div className="mt-0.5 truncate text-[11.5px] text-ink-3">{note}</div>}
    </div>
  );
}
