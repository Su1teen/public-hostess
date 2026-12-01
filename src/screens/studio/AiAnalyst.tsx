import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, Check, Image as ImageIcon, CalendarClock, Sparkles, Star } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { DAYS, DAYS_FULL, DISH_CLASS, HOURS, WORDS, promoMath, type PromoMath, type ScenarioId, type StudioData } from "@/data/studio";
import { AiMark, TokenCoin, toast } from "@/components/ui";
import { AI_TOKEN_COST, studio } from "@/lib/studioStore";
import { cx, haptic } from "@/lib/utils";
import { Bars, Delta, Heatmap, fmt, kzt, mln, pct, useTypewriter } from "@/components/studio/kit";
import { UnitEconomics } from "@/components/studio/UnitEconomics";
import { useStudio } from "./Studio";

/* ─── Модель чата ───────────────────────────────────────── */
type Block =
  | { k: "text"; text: string }
  | { k: "metrics"; items: { label: string; value: string; delta?: number; invert?: boolean }[] }
  | { k: "dishes"; ids: string[] }
  | { k: "heat" }
  | { k: "unit"; title: string; init: PromoMath; draft: DraftSeed }
  | { k: "trend"; rows: { label: string; value: number; note: string }[] }
  | { k: "rivals" }
  | { k: "reviews" }
  | { k: "draft"; draftId: string };

type DraftSeed = { title: string; mechanic: string; window: string; scenario: ScenarioId };
type Msg = { id: string; role: "user" | "ai"; blocks: Block[]; thinking?: string[] };
type Chip = { label: string; scenario?: ScenarioId; action?: () => void };

const history = new Map<string, Msg[]>(); // чат переживает переключение вкладок
const uid = () => Math.random().toString(36).slice(2, 9);

/* ─── Сценарии ──────────────────────────────────────────── */
function scenario(id: ScenarioId, d: StudioData): { ask: string; thinking: string[]; blocks: Block[] } {
  const { v, kpi, slowSlot: s, peakSlot: pk, menu, vertical } = d;
  const W = WORDS[vertical];
  const unit = vertical === "service" ? "визит" : "чек";
  const byPop = [...menu].sort((a, b) => b.sold30 - a.sold30);
  const hero = menu.filter((x) => x.cls === "star").sort((a, b) => b.sold30 - a.sold30)[0] ?? byPop[0];
  const weak = menu.filter((x) => x.cls === "dog" || x.cls === "puzzle").sort((a, b) => a.sold30 - b.sold30)[0] ?? byPop[byPop.length - 1];
  const perHour = kpi.guestsMonth / 30 / 10;

  switch (id) {
    case "slot": {
      const base = Math.max(24, Math.round(perHour * 2 * 4.3 * (s.load / 0.55)));
      const lost = Math.round((pk.load - s.load) * perHour * 2 * 4.3 * kpi.avgCheck);
      return {
        ask: `Почему у нас пусто по ${DAYS_FULL[s.day] === "среда" ? "средам" : DAYS_FULL[s.day] === "пятница" ? "пятницам" : DAYS_FULL[s.day] + "ам"}?`,
        thinking: ["Читаю чеки iiko за 8 недель", "Сверяю с загрузкой зала по часам", "Ищу окна с потерей выручки"],
        blocks: [
          {
            k: "text",
            text: `Посмотрел загрузку за 8 недель. Самое пустое окно — ${DAYS_FULL[s.day]} с ${s.from}:00 до ${s.to}:00: зал заполнен на ${pct(s.load)}, а в пик (${DAYS[pk.day]}, ${pk.hour}:00) — на ${pct(pk.load)}. Окно выделено синим:`,
          },
          { k: "heat" },
          {
            k: "metrics",
            items: [
              { label: "Загрузка окна", value: pct(s.load) },
              { label: "Недобор в месяц", value: mln(lost) },
              { label: `${W.guests.charAt(0).toUpperCase() + W.guests.slice(1)} в окне`, value: `${fmt(base)}/мес` },
            ],
          },
          {
            k: "text",
            text: `Предлагаю «Тихий ${DAYS_FULL[s.day]}»: −25% на всё с ${s.from}:00 до ${s.to}:00, только по брони в Hostess — так скидка не съест выручку пиковых часов. Посчитал экономику, двигайте ползунки:`,
          },
          {
            k: "unit",
            title: `Тихий ${DAYS_FULL[s.day]} −25%`,
            init: { price: kpi.avgCheck, cost: Math.round(kpi.avgCheck * kpi.foodCost), discount: 0.25, baseUnits: base, uplift: 1.3, extraSpend: Math.round((kpi.avgCheck * 0.14) / 100) * 100, promoCost: 60000 },
            draft: { title: `Тихий ${DAYS_FULL[s.day]} −25%`, mechanic: "Скидка в тихое окно по брони", window: `${DAYS[s.day]} ${s.from}:00–${s.to}:00`, scenario: "slot" },
          },
        ],
      };
    }
    case "combo": {
      const comboPrice = Math.round(((hero.price + weak.price) * 0.85) / 100) * 100;
      return {
        ask: `Какие ${W.items} продаются хуже всего и что с ними делать?`,
        thinking: ["Строю матрицу меню (Касавана–Смит)", "Считаю маржу каждой позиции", "Ищу пары, которые берут вместе"],
        blocks: [
          {
            k: "text",
            text: `Разложил ${menu.length} позиций по популярности и марже. Вот ваши «Звёзды» и «Балласт» — те, что тянут выручку, и те, что занимают место в меню:`,
          },
          { k: "dishes", ids: [hero.id, byPop[1]?.id, weak.id, menu.filter((x) => x.cls === "dog")[1]?.id].filter(Boolean) as string[] },
          {
            k: "text",
            text: `«${weak.name}» берут ${weak.sold30} раз в месяц, но маржа у него ${weak.marginPct}%. Не убирайте — соберите комбо с «${hero.name}» за ${kzt(comboPrice)} вместо ${kzt(hero.price + weak.price)}. Гости берут хит, а вторая позиция продаётся «в нагрузку» и перестаёт списываться.`,
          },
          {
            k: "unit",
            title: `Комбо «${hero.name} + ${weak.name}»`,
            init: { price: hero.price + weak.price, cost: hero.cost + weak.cost, discount: 0.15, baseUnits: Math.max(20, Math.round(weak.sold30 * 0.9)), uplift: 1.6, extraSpend: 0, promoCost: 40000 },
            draft: { title: `Комбо: ${hero.name} + ${weak.name}`, mechanic: `Комбо за ${kzt(comboPrice)}`, window: "Каждый день", scenario: "combo" },
          },
        ],
      };
    }
    case "season": {
      const pkg = vertical === "food" ? Math.round((kpi.avgCheck * 1.9) / 500) * 500 : Math.round((kpi.avgCheck * 2.4) / 1000) * 1000;
      return {
        ask: "Какая акция зайдёт в декабре?",
        thinking: ["Смотрю спрос в поиске 2ГИС и Hostess", "Сравниваю с прошлым декабрём", "Подбираю механику под ваш чек"],
        blocks: [
          { k: "text", text: "В декабре в Астане спрос смещается к компаниям и подаркам. Вот что растёт прямо сейчас (запросы к ноябрю):" },
          {
            k: "trend",
            rows:
              vertical === "food"
                ? [
                    { label: "«корпоратив Астана»", value: 3.12, note: "×3,1" },
                    { label: "«банкет на 20 человек»", value: 2.4, note: "×2,4" },
                    { label: "«глинтвейн»", value: 2.1, note: "×2,1" },
                    { label: "«подарочный сертификат ресторан»", value: 1.9, note: "×1,9" },
                  ]
                : [
                    { label: "«подарочный сертификат»", value: 2.6, note: "×2,6" },
                    { label: "«подарок на Новый год»", value: 2.2, note: "×2,2" },
                    { label: `«${v.cuisine.split("·")[0].trim().toLowerCase()} к празднику»`, value: 1.7, note: "×1,7" },
                    { label: "«новогодняя скидка»", value: 1.5, note: "×1,5" },
                  ],
          },
          {
            k: "text",
            text:
              vertical === "food"
                ? `Бронируют за 2–3 недели — запускать нужно до 5 декабря. Предлагаю пакет «Корпоратив под ключ»: ${kzt(pkg)} с гостя, от 10 человек — меню, welcome-drink, музыка. Себестоимость пакета ниже, чем у обычного вечера: фиксированное меню и предзаказ.`
                : `Сертификаты продаются деньгами вперёд, а 18–22% из них не погашают вовсе. Предлагаю подарочный сертификат на ${kzt(pkg)} с бонусом +10% к номиналу при покупке до 20 декабря.`,
          },
          {
            k: "unit",
            title: vertical === "food" ? "Корпоратив под ключ" : "Новогодний сертификат",
            init: { price: pkg, cost: Math.round(pkg * (vertical === "food" ? kpi.foodCost * 0.9 : 0.22)), discount: vertical === "food" ? 0.05 : 0.1, baseUnits: vertical === "food" ? 120 : 60, uplift: 1.4, extraSpend: vertical === "food" ? Math.round(kpi.avgCheck * 0.3 / 100) * 100 : 0, promoCost: 150000 },
            draft: { title: vertical === "food" ? "Корпоратив под ключ" : "Новогодний сертификат +10%", mechanic: vertical === "food" ? `Пакет ${kzt(pkg)} с гостя` : "Бонус +10% к номиналу", window: "1–30 декабря", scenario: "season" },
          },
        ],
      };
    }
    case "price": {
      const rising = [...menu].sort((a, b) => b.trendPct - a.trendPct)[0];
      const newPrice = Math.round((rising.price * 1.06) / 10) * 10;
      const lostUnits = Math.round(rising.sold30 * 0.03);
      const gain = (newPrice - rising.cost) * (rising.sold30 - lostUnits) - rising.margin * rising.sold30;
      return {
        ask: `Можно поднять цену на «${rising.name}»?`,
        thinking: ["Считаю эластичность по 8 неделям", "Сравниваю с ценами конкурентов", "Моделирую +6% к цене"],
        blocks: [
          { k: "text", text: `Да. «${rising.name}» растёт ${Math.max(4, rising.trendPct)}% за месяц, и спрос не реагировал на прошлое повышение цен в сети. Модель на +6%:` },
          {
            k: "metrics",
            items: [
              { label: "Новая цена", value: kzt(newPrice), delta: 6 },
              { label: "Потеря продаж", value: `−${lostUnits} шт`, delta: -3, invert: true },
              { label: "Прибыль в месяц", value: `+${mln(gain)}`, delta: Math.round((gain / (rising.margin * rising.sold30)) * 100) },
            ],
          },
          { k: "dishes", ids: [rising.id] },
          { k: "text", text: "Совет: поднимайте вместе с обновлением фото и описания в меню — гости воспринимают это как «новую подачу», а не подорожание. Креатив для этого я соберу во вкладке «Креативы»." },
        ],
      };
    }
    case "unit":
      return {
        ask: "Посчитай юнит-экономику заведения",
        thinking: ["Собираю P&L за ноябрь", "Считаю prime cost и точку безубыточности", "Сравниваю LTV и CAC по каналам"],
        blocks: [
          { k: "text", text: `Юнит — один ${vertical === "service" ? "визит клиента" : "чек гостя"}. Вот ваши цифры за ноябрь:` },
          {
            k: "metrics",
            items: [
              { label: `Средний ${unit}`, value: kzt(kpi.avgCheck) },
              { label: vertical === "food" ? "Фудкост" : "Себестоимость", value: pct(kpi.foodCost), invert: true },
              { label: "Prime cost", value: pct(kpi.prime), delta: kpi.prime > 0.62 ? 3 : -2, invert: true },
              { label: "EBITDA", value: pct(kpi.ebitdaPct) },
              { label: "Безубыточность", value: `${fmt(Math.ceil(kpi.breakevenGuests / 30))} ${W.guests}/день` },
              { label: "LTV / CAC", value: `${(kpi.ltv / Math.max(1, kpi.cac)).toFixed(1).replace(".", ",")}×` },
            ],
          },
          {
            k: "text",
            text: `Главное: prime cost ${pct(kpi.prime)} — ${kpi.prime > 0.62 ? "выше нормы 60%, ищем, где съедается маржа" : "в норме (до 60–62%)"}. Каждый ${W.guest} приносит ${kzt(kpi.avgCheck * (1 - kpi.foodCost))} маржинального дохода, а привлечение нового стоит ${kzt(kpi.cac)}. Окупаемость нового ${W.guest === "гость" ? "гостя" : W.guest + "а"} — с ${Math.max(1, Math.ceil(kpi.cac / (kpi.avgCheck * (1 - kpi.foodCost))))}-го визита. Любую акцию проверяйте калькулятором ниже:`,
          },
          {
            k: "unit",
            title: "Проверка акции",
            init: { price: kpi.avgCheck, cost: Math.round(kpi.avgCheck * kpi.foodCost), discount: 0.2, baseUnits: Math.round(kpi.guestsMonth * 0.1), uplift: 0.4, extraSpend: 0, promoCost: 100000 },
            draft: { title: "Акция −20% на всё меню", mechanic: "Скидка на чек", window: "Будни", scenario: "unit" },
          },
        ],
      };
    case "rivals":
      return {
        ask: "Сравни нас с конкурентами района",
        thinking: ["Беру заведения вашей категории рядом", "Сверяю рейтинги 2ГИС и активность акций", "Смотрю просмотры в Hostess"],
        blocks: [
          { k: "text", text: "Вот вы среди ближайших конкурентов по просмотрам в Hostess за 30 дней:" },
          { k: "rivals" },
          {
            k: "text",
            text: "У лидеров в среднем 3–4 активные акции и обновление креативов раз в 10 дней. Самый быстрый рычаг для вас — постоянная акция на тихое окно и сторис 3 раза в неделю.",
          },
        ],
      };
    case "reviews":
      return {
        ask: "Что гости пишут в отзывах?",
        thinking: ["Читаю отзывы 2ГИС, Google и Instagram", "Группирую по темам", "Готовлю ответы в вашем тоне"],
        blocks: [
          { k: "text", text: `Рейтинг ${v.rating.toString().replace(".", ",")} по ${fmt(v.reviews)} отзывам. О чём говорят чаще всего:` },
          { k: "reviews" },
          { k: "text", text: "Жалобы на ожидание приходятся на пятницу после 19:00 — это совпадает с пиком загрузки. На каждый отзыв я подготовил ответ; отправить можно в один тап во вкладке «Маркетинг»." },
        ],
      };
  }
}

const ROUTES: [RegExp, ScenarioId][] = [
  [/вторник|понедельник|сред|пуст|загруз|тих|окн|час/i, "slot"],
  [/комбо|хуже|застаива|баласт|балласт|не прода|убрать|списан/i, "combo"],
  [/декабр|сезон|новый год|корпорат|праздник|зим/i, "season"],
  [/цен|подня|дорож|эластич/i, "price"],
  [/юнит|экономик|прибыл|безубыт|марж|фудкост|p&l|пнл/i, "unit"],
  [/конкурент|сосед|рынок|район|сравни/i, "rivals"],
  [/отзыв|пишут|рейтинг|жалоб/i, "reviews"],
];

/* ─── Экран ─────────────────────────────────────────────── */
export default function AiAnalyst() {
  const { d, go, handoff, consume } = useStudio();
  const [msgs, setMsgs] = useState<Msg[]>(() => history.get(d.v.id) ?? []);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const W = WORDS[d.vertical];

  useEffect(() => {
    history.set(d.v.id, msgs);
  }, [msgs, d.v.id]);

  const push = (m: Msg) => setMsgs((x) => [...x, m]);

  const run = (id: ScenarioId, askOverride?: string) => {
    if (busy) return;
    const sc = scenario(id, d);
    const label = (askOverride ?? sc.ask).slice(0, 48);
    if (!studio.spendTokens(d.v.id, AI_TOKEN_COST, `ИИ-аналитик: ${label}`)) {
      haptic(14);
      toast({ title: `Недостаточно токенов — нужно ${AI_TOKEN_COST}` });
      go("billing");
      return;
    }
    haptic(8);
    push({ id: uid(), role: "user", blocks: [{ k: "text", text: askOverride ?? sc.ask }] });
    setBusy(true);
    const aiId = uid();
    push({ id: aiId, role: "ai", blocks: [], thinking: sc.thinking });
    setTimeout(() => {
      setMsgs((x) => x.map((m) => (m.id === aiId ? { ...m, thinking: undefined, blocks: sc.blocks } : m)));
    }, 1500);
  };

  const ask = (q: string) => {
    const t = q.trim();
    if (!t || busy) return;
    setText("");
    const hit = ROUTES.find(([re]) => re.test(t));
    if (hit) return run(hit[1], t);
    push({ id: uid(), role: "user", blocks: [{ k: "text", text: t }] });
    push({
      id: uid(),
      role: "ai",
      blocks: [
        {
          k: "text",
          text: `В демо я разбираю данные ${d.v.name} по готовым сценариям: загрузка по часам, ${W.menu.toLowerCase()} и маржа, сезонные акции, цены, юнит-экономика, конкуренты и отзывы. Выберите тему ниже или спросите, например: «почему пусто по вторникам?»`,
        },
      ],
    });
  };

  // Автозапуск из инсайта/демо-сценария
  const autoRan = useRef(false);
  useEffect(() => {
    if (handoff?.to === "ai" && !autoRan.current) {
      autoRan.current = true; // StrictMode вызывает эффект дважды — запускаем сценарий один раз
      const s = handoff.scenario as ScenarioId;
      consume();
      if (handoff.auto) run(s);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs]);

  const chips: Chip[] = [
    { label: `Почему пусто: ${DAYS[d.slowSlot.day]} ${d.slowSlot.from}:00`, scenario: "slot" },
    { label: `Что не продаётся в ${W.menu === "Меню" ? "меню" : W.menu === "Прайс" ? "прайсе" : "каталоге"}`, scenario: "combo" },
    { label: "Акция на декабрь", scenario: "season" },
    { label: "Юнит-экономика", scenario: "unit" },
    { label: "Поднять цену на хит", scenario: "price" },
    { label: "Сравнить с конкурентами", scenario: "rivals" },
    { label: "Разобрать отзывы", scenario: "reviews" },
  ];

  return (
    <div className="flex min-h-[calc(100dvh-120px)] flex-col">
      <div className="flex-1 space-y-4 px-4 pb-4 pt-4">
        {msgs.length === 0 && <Intro d={d} onPick={run} />}
        {msgs.map((m, i) => (
          <MessageView
            key={m.id}
            m={m}
            d={d}
            animate={i === msgs.length - 1}
            onDone={() => setBusy(false)}
            onDraftMade={(draftId) => push({ id: uid(), role: "ai", blocks: [{ k: "draft", draftId }] })}
            goCreative={(draftId) => go("creatives", { to: "creatives", draftId })}
          />
        ))}
        <div ref={endRef} className="scroll-mb-36" />
      </div>

      {/* Композер: подсказки + ввод, липко над низом экрана */}
      <div className="sticky bottom-0 z-20 bg-gradient-to-t from-canvas via-canvas/95 to-canvas/0 pt-4" style={{ paddingBottom: "calc(var(--sab) + 12px)" }}>
        {msgs.length > 0 && (
          <div className="rail mb-2 gap-1.5 px-4">
            {chips.map((c) => (
              <button
                key={c.label}
                type="button"
                disabled={busy}
                onClick={() => c.scenario && run(c.scenario)}
                className="press h-8 shrink-0 whitespace-nowrap rounded-full bg-surface px-3 text-[12.5px] font-medium text-ink shadow-[var(--shadow-hairline)] disabled:opacity-40"
              >
                {c.label}
              </button>
            ))}
          </div>
        )}
        <form
          className="mx-4 flex items-center gap-2 rounded-[22px] bg-surface p-1.5 pl-4 shadow-[var(--shadow-soft)]"
          onSubmit={(e) => {
            e.preventDefault();
            ask(text);
          }}
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Спросите про продажи и акции…"
            aria-label="Вопрос ИИ-аналитику"
            className="h-10 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-3"
          />
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#f9ebef] px-2 py-1 text-[11px] font-semibold text-[#800020] t-num">
            <TokenCoin size={12} /> {AI_TOKEN_COST}
          </span>
          <button
            type="submit"
            disabled={!text.trim() || busy}
            aria-label="Отправить"
            className="press grid size-10 shrink-0 place-items-center rounded-full bg-ink text-white transition-opacity disabled:opacity-30"
          >
            <ArrowUp className="size-[18px]" strokeWidth={2.2} />
          </button>
        </form>
      </div>
    </div>
  );
}

function Intro({ d, onPick }: { d: StudioData; onPick: (s: ScenarioId) => void }) {
  const W = WORDS[d.vertical];
  const cards: { s: ScenarioId; title: string; body: string }[] = [
    { s: "slot", title: "Заполнить пустые часы", body: `${DAYS[d.slowSlot.day]} ${d.slowSlot.from}:00–${d.slowSlot.to}:00 загружен на ${pct(d.slowSlot.load)}` },
    { s: "combo", title: `Оживить ${W.items}`, body: "Матрица меню: звёзды, лошадки, загадки, балласт" },
    { s: "season", title: "Акция на декабрь", body: "Что растёт в спросе Астаны прямо сейчас" },
    { s: "unit", title: "Юнит-экономика", body: "Чек, фудкост, prime cost, безубыточность" },
  ];
  return (
    <div className="pt-2">
      <div className="border-beam mx-auto grid size-14 place-items-center rounded-full bg-ink">
        <AiMark size={26} tone="dark" />
      </div>
      <h2 className="t-display mt-4 text-center">Аналитик {d.v.name}</h2>
      <p className="t-body mx-auto mt-2 max-w-[300px] text-center text-ink-2">
        Читаю ваши продажи, {W.menu.toLowerCase()}, загрузку и отзывы. Нахожу, где теряются деньги, и собираю акцию с расчётом.
      </p>
      <div className="mt-3 flex justify-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f9ebef] px-3 py-1 text-[12px] font-semibold text-[#800020] t-num">
          <TokenCoin size={14} /> {AI_TOKEN_COST} токенов за разбор
        </span>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-2">
        {cards.map((c) => (
          <button
            key={c.s}
            type="button"
            onClick={() => onPick(c.s)}
            className="press rounded-[18px] bg-surface p-3.5 text-left shadow-[var(--shadow-hairline)]"
          >
            <span className="block text-[14px] font-semibold leading-tight tracking-[-0.01em]">{c.title}</span>
            <span className="mt-1 block text-[12px] leading-snug text-ink-3">{c.body}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ─── Сообщение: блоки раскрываются по очереди ───────────── */
function MessageView({
  m,
  d,
  animate,
  onDone,
  onDraftMade,
  goCreative,
}: {
  m: Msg;
  d: StudioData;
  animate: boolean;
  onDone: () => void;
  onDraftMade: (draftId: string) => void;
  goCreative: (draftId: string) => void;
}) {
  const [shown, setShown] = useState(animate && m.role === "ai" ? 0 : m.blocks.length);
  useEffect(() => {
    if (!animate || m.role !== "ai") return;
    if (m.blocks.length && shown >= m.blocks.length) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, m.blocks.length]);
  useEffect(() => {
    if (!animate) setShown(m.blocks.length);
  }, [animate, m.blocks.length]);

  if (m.role === "user") {
    const b = m.blocks[0] as { text: string };
    return (
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex justify-end">
        <div className="max-w-[84%] rounded-[20px] rounded-br-[6px] bg-ink px-3.5 py-2.5 text-[14.5px] leading-snug text-white">{b.text}</div>
      </motion.div>
    );
  }

  const next = () => setShown((n) => n + 1);
  return (
    <div className="flex gap-2.5">
      <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-ink">
        <AiMark size={14} tone="dark" />
      </span>
      <div className="min-w-0 flex-1 space-y-2.5">
        {m.thinking && <Thinking steps={m.thinking} />}
        {m.blocks.slice(0, shown + 1).map((b, i) => (
          <BlockView key={i} b={b} d={d} live={animate && i === shown} onDone={next} onDraftMade={onDraftMade} goCreative={goCreative} />
        ))}
      </div>
    </div>
  );
}

function Thinking({ steps }: { steps: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => Math.min(steps.length - 1, x + 1)), 480);
    return () => clearInterval(t);
  }, [steps.length]);
  return (
    <div className="space-y-1 pt-1">
      {steps.slice(0, i + 1).map((s, k) => (
        <motion.div key={s} initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-2 text-[13px]">
          {k < i ? <Check className="size-3.5 text-live" strokeWidth={2.6} /> : <span className="size-3.5 animate-spin rounded-full border-[1.5px] border-ink-3 border-t-transparent" />}
          <span className={k < i ? "text-ink-3" : "ai-text-shine font-medium"}>{s}</span>
        </motion.div>
      ))}
    </div>
  );
}

function Appear({ children, onDone, live }: { children: ReactNode; onDone: () => void; live: boolean }) {
  useEffect(() => {
    if (!live) return;
    const t = setTimeout(onDone, 320);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live]);
  return (
    <motion.div initial={live ? { opacity: 0, y: 10, filter: "blur(4px)" } : false} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}>
      {children}
    </motion.div>
  );
}

function TypedText({ text, live, onDone }: { text: string; live: boolean; onDone: () => void }) {
  const { shown, done } = useTypewriter(text, live, 12);
  useEffect(() => {
    if (live && done) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, live]);
  return <p className="text-[14.5px] leading-[1.5] text-ink">{shown}</p>;
}

function BlockView({
  b,
  d,
  live,
  onDone,
  onDraftMade,
  goCreative,
}: {
  b: Block;
  d: StudioData;
  live: boolean;
  onDone: () => void;
  onDraftMade: (id: string) => void;
  goCreative: (id: string) => void;
}) {
  if (b.k === "text") return <TypedText text={b.text} live={live} onDone={onDone} />;
  return (
    <Appear live={live} onDone={onDone}>
      {b.k === "metrics" && (
        <div className={cx("grid gap-2", b.items.length > 3 ? "grid-cols-2" : "grid-cols-3")}>
          {b.items.map((it) => (
            <div key={it.label} className="rounded-[16px] bg-surface p-3 shadow-[var(--shadow-hairline)]">
              <div className="text-[11px] leading-tight text-ink-3">{it.label}</div>
              <div className="mt-1 text-[16px] font-semibold tracking-[-0.02em] t-num">{it.value}</div>
              {it.delta !== undefined && <Delta value={it.delta} invert={it.invert} />}
            </div>
          ))}
        </div>
      )}
      {b.k === "heat" && (
        <div className="rounded-[18px] bg-surface p-3 shadow-[var(--shadow-hairline)]">
          <Heatmap heat={d.heat} days={DAYS} hours={HOURS} mark={d.slowSlot} />
        </div>
      )}
      {b.k === "dishes" && (
        <div className="divide-y divide-line overflow-hidden rounded-[18px] bg-surface shadow-[var(--shadow-hairline)]">
          {b.ids.map((id) => {
            const x = d.menu.find((m) => m.id === id);
            if (!x) return null;
            const C = DISH_CLASS[x.cls];
            return (
              <div key={id} className="flex items-center gap-3 px-3 py-2.5">
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: C.color }} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-semibold">{x.name}</div>
                  <div className="text-[11.5px] text-ink-3">
                    {C.label} · {x.sold30} шт/мес · маржа {x.marginPct}%
                  </div>
                </div>
                <Delta value={x.trendPct} />
              </div>
            );
          })}
        </div>
      )}
      {b.k === "trend" && (
        <div className="rounded-[18px] bg-surface p-3.5 shadow-[var(--shadow-hairline)]">
          <Bars rows={b.rows.map((r) => ({ label: r.label, value: r.value, color: "var(--color-accent)" }))} format={(n) => `×${n.toFixed(1).replace(".", ",")}`} />
        </div>
      )}
      {b.k === "rivals" && (
        <div className="overflow-hidden rounded-[18px] bg-surface shadow-[var(--shadow-hairline)]">
          <table className="w-full text-[12.5px]">
            <thead>
              <tr className="text-left text-[11px] text-ink-3">
                <th className="px-3 py-2 font-medium">Место</th>
                <th className="py-2 text-right font-medium">Рейт.</th>
                <th className="py-2 text-right font-medium">Акций</th>
                <th className="px-3 py-2 text-right font-medium">Просм.</th>
              </tr>
            </thead>
            <tbody>
              {d.rivals.map((r) => (
                <tr key={r.id} className={cx("border-t border-line", r.you && "bg-accent-soft")}>
                  <td className="max-w-[130px] truncate px-3 py-2 font-medium">{r.you ? `${r.name} (вы)` : r.name}</td>
                  <td className="py-2 text-right t-num">
                    <Star className="mr-0.5 inline size-3 fill-ink" strokeWidth={0} />
                    {r.rating.toFixed(1).replace(".", ",")}
                  </td>
                  <td className="py-2 text-right t-num">{r.promos}</td>
                  <td className="px-3 py-2 text-right t-num">{fmt(r.views)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {b.k === "reviews" && (
        <div className="rounded-[18px] bg-surface p-3.5 shadow-[var(--shadow-hairline)]">
          <Bars rows={d.reviews.themes.map(([label, share, tone]) => ({ label, value: share, color: tone === "up" ? "var(--color-live)" : "#b4483b" }))} />
        </div>
      )}
      {b.k === "unit" && <UnitBlock b={b} d={d} onDraftMade={onDraftMade} />}
      {b.k === "draft" && <DraftCard draftId={b.draftId} goCreative={goCreative} />}
    </Appear>
  );
}

function UnitBlock({ b, d, onDraftMade }: { b: Extract<Block, { k: "unit" }>; d: StudioData; onDraftMade: (id: string) => void }) {
  const [m, setM] = useState(b.init);
  const [made, setMade] = useState(false);
  const r = promoMath(m);
  return (
    <div className="border-beam rounded-[20px] bg-surface p-3.5 shadow-[var(--shadow-soft)]">
      <div className="mb-3 flex items-center gap-2">
        <Sparkles className="size-4 text-accent" />
        <span className="text-[14.5px] font-semibold tracking-[-0.01em]">{b.title}</span>
      </div>
      <UnitEconomics init={b.init} unitLabel={d.vertical === "service" ? "визит" : "чек"} onChange={(next) => setM(next)} />
      <button
        type="button"
        disabled={made}
        onClick={() => {
          haptic(12);
          const draft = studio.addDraft({
            venueId: d.v.id,
            title: b.draft.title.replace(/−\d+%/, `−${Math.round(m.discount * 100)}%`),
            mechanic: b.draft.mechanic,
            window: b.draft.window,
            scenario: b.draft.scenario,
            discount: m.discount,
            forecast: { guests: r.units, profitDelta: r.delta, breakevenUplift: r.breakevenUplift },
          });
          setMade(true);
          toast({ title: "Акция сохранена в черновики", body: draft.title });
          onDraftMade(draft.id);
        }}
        className="press mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-[14px] bg-ink text-[14px] font-semibold text-white disabled:bg-live"
      >
        {made ? (
          <>
            <Check className="size-4" strokeWidth={2.6} /> Черновик создан
          </>
        ) : (
          "Создать акцию с этими цифрами"
        )}
      </button>
    </div>
  );
}

function DraftCard({ draftId, goCreative }: { draftId: string; goCreative: (id: string) => void }) {
  const [scheduled, setScheduled] = useState(false);
  return (
    <AnimatePresence>
      <div className="rounded-[20px] bg-ink p-4 text-white">
        <div className="text-[14.5px] font-semibold">Готово. Что дальше?</div>
        <p className="mt-1 text-[13px] leading-snug text-white/70">
          Соберу креатив по шаблону под эту акцию: пост 4:5 и сторис 9:16. Тексты, цифры и фото подставлю сам.
        </p>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={() => goCreative(draftId)}
            className="press flex h-11 flex-[1.4] items-center justify-center gap-2 rounded-[14px] bg-white text-[14px] font-semibold text-ink"
          >
            <ImageIcon className="size-4" /> Сделать креатив
          </button>
          <button
            type="button"
            disabled={scheduled}
            onClick={() => {
              studio.setDraftStatus(draftId, "scheduled");
              setScheduled(true);
              toast({ title: "Акция запланирована", body: "Старт в ближайшее подходящее окно" });
            }}
            className="press flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[14px] bg-white/12 text-[13.5px] font-semibold text-white disabled:opacity-60"
          >
            {scheduled ? <Check className="size-4" /> : <CalendarClock className="size-4" />}
            {scheduled ? "В плане" : "В план"}
          </button>
        </div>
      </div>
    </AnimatePresence>
  );
}
