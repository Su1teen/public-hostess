import { motion } from "motion/react";
import { Plus, RefreshCw, Sparkles, Wand2, Image as ImageIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { DISH_CLASS, HOURS, WORDS, type DishClass, type DishStat, type StudioData } from "@/data/studio";
import { ICON_STROKE, toast } from "@/components/ui";
import { studio } from "@/lib/studioStore";
import { cx, haptic } from "@/lib/utils";
import { Columns, Delta, Panel, PanelHead, Segmented, Sheet, Slider, fmt, kzt, mln, pct } from "@/components/studio/kit";
import { useStudio } from "./Studio";

type Sort = "sold" | "margin" | "trend";

export default function MenuLab() {
  const { d, go } = useStudio();
  const W = WORDS[d.vertical];
  const [extra, setExtra] = useState<DishStat[]>([]);
  const menu = useMemo(() => [...d.menu, ...extra], [d.menu, extra]);
  const [sort, setSort] = useState<Sort>("sold");
  const [cls, setCls] = useState<DishClass | null>(null);
  const [open, setOpen] = useState<DishStat | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const revenue = menu.reduce((a, x) => a + x.revenue30, 0);
  const margin = menu.reduce((a, x) => a + x.margin * x.sold30, 0) / Math.max(1, revenue);
  const counts = (Object.keys(DISH_CLASS) as DishClass[]).map((c) => [c, menu.filter((x) => x.cls === c).length] as const);
  const list = menu
    .filter((x) => !cls || x.cls === cls)
    .sort((a, b) => (sort === "sold" ? b.sold30 - a.sold30 : sort === "margin" ? b.marginPct - a.marginPct : b.trendPct - a.trendPct));

  const dishDraft = (x: DishStat) => {
    const dr = studio.addDraft({
      venueId: d.v.id,
      title: `Хит недели: ${x.name}`,
      mechanic: x.cls === "puzzle" || x.cls === "dog" ? "Подача + скидка 15%" : "Сторис + сет",
      window: "Эта неделя",
      scenario: "price",
      discount: x.cls === "puzzle" || x.cls === "dog" ? 0.15 : 0,
      forecast: { guests: Math.round(x.sold30 * 0.4), profitDelta: Math.round(x.margin * x.sold30 * 0.25), breakevenUplift: 0.2 },
    });
    setOpen(null);
    go("creatives", { to: "creatives", draftId: dr.id });
  };

  return (
    <div className="space-y-3 px-4 pb-16 pt-4">
      <div className="flex items-center gap-2.5 rounded-[16px] bg-paper px-3.5 py-2.5 text-[12.5px]">
        <RefreshCw className="size-3.5 shrink-0 text-live" strokeWidth={2.2} />
        <span className="min-w-0 flex-1 text-ink-2">
          Синхронизировано с iiko · {menu.length} {W.items === "блюда" ? "позиций" : "позиций"} · 2 ч назад
        </span>
        <button type="button" onClick={() => go("data")} className="press shrink-0 font-semibold text-accent">
          Загрузить файл
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Stat label="Выручка 30 дн" value={mln(revenue)} />
        <Stat label="Средняя маржа" value={pct(margin)} />
        <Stat label="В «Балласте»" value={`${counts.find((c) => c[0] === "dog")?.[1] ?? 0} поз.`} />
      </div>

      <Panel>
        <PanelHead title="Матрица меню" sub="Популярность × маржа с единицы. Нажмите точку." />
        <Matrix menu={menu} onPick={setOpen} focus={cls} />
        <div className="mt-3 grid grid-cols-2 gap-1.5">
          {counts.map(([c, n]) => (
            <button
              key={c}
              type="button"
              onClick={() => setCls(cls === c ? null : c)}
              className={cx(
                "press flex items-start gap-2 rounded-[14px] p-2.5 text-left transition-colors",
                cls === c ? "bg-ink text-white" : "bg-paper",
              )}
            >
              <span className="mt-1 size-2.5 shrink-0 rounded-full" style={{ background: DISH_CLASS[c].color }} />
              <span className="min-w-0">
                <span className="block text-[13px] font-semibold">
                  {DISH_CLASS[c].label} <span className={cx("font-normal t-num", cls === c ? "text-white/60" : "text-ink-3")}>{n}</span>
                </span>
                <span className={cx("block text-[11px] leading-snug", cls === c ? "text-white/65" : "text-ink-3")}>{DISH_CLASS[c].hint}</span>
              </span>
            </button>
          ))}
        </div>
      </Panel>

      <div className="flex items-center justify-between gap-2 pt-3">
        <h2 className="t-headline">{cls ? DISH_CLASS[cls].label : `Все ${W.items}`}</h2>
        <button type="button" onClick={() => setAddOpen(true)} className="press flex h-9 items-center gap-1.5 rounded-full bg-ink px-3.5 text-[13px] font-semibold text-white">
          <Plus className="size-4" strokeWidth={2.4} /> Добавить
        </button>
      </div>
      <Segmented
        value={sort}
        onChange={setSort}
        layoutId="menu-sort"
        options={[
          { id: "sold", label: "Продажи" },
          { id: "margin", label: "Маржа" },
          { id: "trend", label: "Тренд" },
        ]}
      />
      <div className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface shadow-[var(--shadow-hairline)]">
        {list.map((x) => (
          <button key={x.id} type="button" onClick={() => setOpen(x)} className="flex w-full items-center gap-3 px-3.5 py-3 text-left active:bg-paper">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: DISH_CLASS[x.cls].color }} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-semibold">{x.name}</span>
              <span className="block truncate text-[11.5px] text-ink-3">
                {x.section} · {kzt(x.price)}
              </span>
            </span>
            <span className="shrink-0 text-right">
              <span className="block text-[13px] font-semibold t-num">
                {sort === "margin" ? `${x.marginPct}%` : sort === "trend" ? `${x.trendPct > 0 ? "+" : ""}${x.trendPct}%` : `${fmt(x.sold30)} шт`}
              </span>
              <span className="block text-[11px] text-ink-3 t-num">{sort === "sold" ? `маржа ${x.marginPct}%` : `${fmt(x.sold30)} шт`}</span>
            </span>
          </button>
        ))}
      </div>

      <Sheet open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ""} tall>
        {open && <DishDetail x={open} d={d} onDraft={() => dishDraft(open)} onAi={() => { setOpen(null); go("ai", { to: "ai", scenario: open.cls === "star" || open.cls === "plow" ? "price" : "combo", auto: true }); }} />}
      </Sheet>
      <AddSheet open={addOpen} onClose={() => setAddOpen(false)} d={d} onAdd={(x) => { setExtra((e) => [...e, x]); setAddOpen(false); toast({ title: `«${x.name}» добавлено`, body: "Появится в Hostess после модерации фото" }); }} />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[18px] bg-surface p-3 shadow-[var(--shadow-hairline)]">
      <div className="text-[11px] text-ink-3">{label}</div>
      <div className="mt-1 text-[16px] font-semibold tracking-[-0.02em] t-num">{value}</div>
    </div>
  );
}

function Matrix({ menu, onPick, focus }: { menu: DishStat[]; onPick: (x: DishStat) => void; focus: DishClass | null }) {
  const W = 320;
  const H = 210;
  const pad = 14;
  const maxS = Math.max(...menu.map((x) => x.sold30));
  const maxM = Math.max(...menu.map((x) => x.margin));
  const total = menu.reduce((a, x) => a + x.sold30, 0);
  const popLine = (total / menu.length) * 0.7;
  const cm = menu.reduce((a, x) => a + x.margin * x.sold30, 0) / total;
  const X = (s: number) => pad + Math.sqrt(s / maxS) * (W - pad * 2);
  const Y = (m: number) => H - pad - (m / maxM) * (H - pad * 2);
  return (
    <div className="relative mt-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible">
        <rect x={X(popLine)} y={pad} width={W - pad - X(popLine)} height={Y(cm) - pad} fill="#0e9a57" opacity="0.06" rx="8" />
        <line x1={X(popLine)} x2={X(popLine)} y1={pad} y2={H - pad} stroke="#121316" strokeOpacity="0.18" strokeDasharray="3 4" />
        <line x1={pad} x2={W - pad} y1={Y(cm)} y2={Y(cm)} stroke="#121316" strokeOpacity="0.18" strokeDasharray="3 4" />
        <text x={W - pad} y={pad + 10} textAnchor="end" fontSize="9.5" fill="#0e9a57" fontWeight="600">ЗВЁЗДЫ</text>
        <text x={pad + 2} y={pad + 10} fontSize="9.5" fill="#a67b43" fontWeight="600">ЗАГАДКИ</text>
        <text x={W - pad} y={H - pad - 4} textAnchor="end" fontSize="9.5" fill="#2754d4" fontWeight="600">ЛОШАДКИ</text>
        <text x={pad + 2} y={H - pad - 4} fontSize="9.5" fill="#b4483b" fontWeight="600">БАЛЛАСТ</text>
        {menu.map((x, i) => (
          <motion.circle
            key={x.id}
            cx={X(x.sold30)}
            cy={Y(x.margin)}
            r={focus && focus !== x.cls ? 3.5 : 5.5}
            fill={DISH_CLASS[x.cls].color}
            stroke="#fff"
            strokeWidth="1.5"
            opacity={focus && focus !== x.cls ? 0.25 : 1}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: i * 0.015, type: "spring", stiffness: 400, damping: 22 }}
            style={{ cursor: "pointer", transformOrigin: `${X(x.sold30)}px ${Y(x.margin)}px` }}
            onClick={() => {
              haptic(5);
              onPick(x);
            }}
          >
            <title>{x.name}</title>
          </motion.circle>
        ))}
      </svg>
      <div className="mt-1 flex justify-between text-[10.5px] text-ink-3">
        <span>реже берут</span>
        <span>популярность →</span>
      </div>
    </div>
  );
}

function DishDetail({ x, d, onDraft, onAi }: { x: DishStat; d: StudioData; onDraft: () => void; onAi: () => void }) {
  const C = DISH_CLASS[x.cls];
  const [price, setPrice] = useState(x.price);
  const elasticity = x.cls === "star" ? -0.5 : x.cls === "plow" ? -0.7 : -1.1;
  const dp = (price - x.price) / x.price;
  const units = Math.max(0, Math.round(x.sold30 * (1 + elasticity * dp)));
  const profit = (price - x.cost) * units;
  const base = x.margin * x.sold30;
  const tip =
    x.cls === "star"
      ? "Держите на первом экране меню и в сторис. Можно аккуратно поднять цену — спрос устойчивый."
      : x.cls === "plow"
        ? "Берут много, но зарабатываете мало. Пересоберите техкарту или поднимите цену на 5–8%."
        : x.cls === "puzzle"
          ? "Выгодная позиция, которую не замечают. Нужны фото, место в «Хитах» и акция-проба."
          : "Соберите в комбо со «звездой» или замените сезонной новинкой.";
  const pk = x.hours.indexOf(Math.max(...x.hours));
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold text-white" style={{ background: C.color }}>
          {C.label}
        </span>
        <span className="text-[13px] text-ink-2">{x.section}</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Stat label="Цена" value={kzt(x.price)} />
        <Stat label="Себестоимость" value={kzt(x.cost)} />
        <Stat label="Маржа" value={`${x.marginPct}%`} />
        <Stat label="Продано 30 дн" value={`${fmt(x.sold30)} шт`} />
        <Stat label="Выручка" value={mln(x.revenue30)} />
        <Stat label="В бронях" value={`${x.bookings} раз`} />
      </div>

      <Panel>
        <PanelHead title="Динамика по неделям" sub={<span className="inline-flex items-center gap-1.5">8 недель <Delta value={x.trendPct} /></span>} />
        <div className="mt-3">
          <Columns values={x.weekly} labels={x.weekly.map((_, i) => `н${i + 1}`)} format={(n) => `${fmt(n)} шт`} height={90} />
        </div>
      </Panel>

      <Panel>
        <PanelHead title="Когда заказывают" sub={`Пик — ${HOURS[pk]}:00`} />
        <div className="mt-3">
          <Columns values={x.hours.map((h) => Math.round(h * 1000) / 10)} labels={HOURS.map((h) => String(h))} highlight={pk} format={(n) => `${String(n).replace(".", ",")}% заказов`} height={70} />
        </div>
      </Panel>

      {x.pairedWith.length > 0 && (
        <Panel>
          <PanelHead title="Берут вместе с" />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {x.pairedWith.map((p) => (
              <span key={p} className="rounded-full bg-paper px-3 py-1.5 text-[13px]">{p}</span>
            ))}
          </div>
        </Panel>
      )}

      <Panel>
        <PanelHead title="Симулятор цены" sub={`Эластичность ${String(elasticity).replace(".", ",")} — по истории продаж`} />
        <div className="mt-2">
          <Slider label="Новая цена" value={price} min={Math.round(x.price * 0.7 / 10) * 10} max={Math.round(x.price * 1.3 / 10) * 10} step={10} format={kzt} onChange={setPrice} />
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 text-[13px]">
          <div className="rounded-[14px] bg-paper p-2.5">
            <div className="text-[11px] text-ink-3">Продажи / мес</div>
            <div className="font-semibold t-num">{fmt(units)} шт <Delta value={Math.round(((units - x.sold30) / x.sold30) * 100)} /></div>
          </div>
          <div className="rounded-[14px] bg-paper p-2.5">
            <div className="text-[11px] text-ink-3">Прибыль / мес</div>
            <div className="font-semibold t-num">{mln(profit)} <Delta value={Math.round(((profit - base) / base) * 100)} /></div>
          </div>
        </div>
      </Panel>

      <div className="flex gap-2.5 rounded-[18px] bg-ink p-3.5 text-white">
        <Sparkles className="mt-0.5 size-4 shrink-0 text-[#9db3f2]" />
        <p className="text-[13.5px] leading-snug text-white/85">{tip}</p>
      </div>

      <div className="grid grid-cols-2 gap-2 pb-2">
        <button type="button" onClick={onAi} className="press flex h-12 items-center justify-center gap-2 rounded-[16px] bg-surface text-[14px] font-semibold shadow-[var(--shadow-soft)]">
          <Wand2 className="size-4" strokeWidth={ICON_STROKE} /> Разобрать с ИИ
        </button>
        <button type="button" onClick={onDraft} className="press flex h-12 items-center justify-center gap-2 rounded-[16px] bg-ink text-[14px] font-semibold text-white">
          <ImageIcon className="size-4" /> Креатив
        </button>
      </div>
      <p className="pb-2 text-center text-[11.5px] text-ink-3">
        Данные: продажи iiko × брони Hostess, {d.v.name}
      </p>
    </div>
  );
}

function AddSheet({ open, onClose, d, onAdd }: { open: boolean; onClose: () => void; d: StudioData; onAdd: (x: DishStat) => void }) {
  const [name, setName] = useState("");
  const [cost, setCost] = useState(1200);
  const target = d.vertical === "food" ? 0.28 : d.vertical === "retail" ? 0.5 : 0.22;
  const suggested = Math.round(cost / target / 100) * 100;
  const [price, setPrice] = useState<number | null>(null);
  const finalPrice = price ?? suggested;
  return (
    <Sheet open={open} onClose={onClose} title={`Новое ${WORDS[d.vertical].item}`}>
      <label className="block">
        <span className="text-[12px] text-ink-3">Название</span>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Например, Тыквенный суп с беконом" className="mt-1 h-11 w-full rounded-[12px] bg-surface px-3 text-[15px] shadow-[var(--shadow-hairline)] outline-none focus:ring-2 focus:ring-accent" />
      </label>
      <div className="mt-3">
        <Slider label="Себестоимость" value={cost} min={100} max={20000} step={50} format={kzt} onChange={(n) => { setCost(n); setPrice(null); }} />
      </div>
      <div className="mt-2 rounded-[16px] bg-paper p-3">
        <div className="flex items-center justify-between text-[13px]">
          <span className="flex items-center gap-1.5 text-ink-2"><Sparkles className="size-3.5 text-accent" /> Цена от ИИ</span>
          <span className="font-semibold t-num">{kzt(suggested)}</span>
        </div>
        <p className="mt-1 text-[12px] leading-snug text-ink-3">
          Целевая себестоимость {Math.round(target * 100)}% от цены, с поправкой на средний чек {kzt(d.kpi.avgCheck)} и цены конкурентов района.
        </p>
        <Slider label="Ваша цена" value={finalPrice} min={Math.round(cost * 1.1 / 10) * 10} max={Math.max(suggested * 2, 1000)} step={50} format={kzt} onChange={setPrice} />
      </div>
      <button
        type="button"
        disabled={!name.trim()}
        onClick={() => {
          const hours = HOURS.map(() => 1 / HOURS.length);
          onAdd({
            id: `new-${Date.now()}`,
            name: name.trim(),
            section: "Новинки",
            price: finalPrice,
            cost,
            margin: finalPrice - cost,
            marginPct: Math.round(((finalPrice - cost) / finalPrice) * 100),
            sold30: 0,
            revenue30: 0,
            trendPct: 0,
            weekly: [0, 0, 0, 0, 0, 0, 0, 0],
            hours,
            pairedWith: [],
            bookings: 0,
            cls: "puzzle",
          });
          setName("");
        }}
        className="press mt-4 flex h-12 w-full items-center justify-center rounded-[16px] bg-ink text-[14.5px] font-semibold text-white disabled:opacity-40"
      >
        Добавить в {WORDS[d.vertical].menu.toLowerCase()}
      </button>
    </Sheet>
  );
}
