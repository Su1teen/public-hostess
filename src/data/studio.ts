/**
 * Hostess Studio — демо-данные кабинета заведения.
 * Всё детерминировано от id заведения: у каждого места свои меню-метрики, P&L,
 * каналы, тепловая карта загрузки, история кампаний и инсайты ИИ.
 */
import { photo as p, type PhotoKey } from "./images";
import { venues } from "./venues";
import type { CategoryId, MenuSection, Venue } from "./types";

/* ─── Детерминированный ГПСЧ ────────────────────────────── */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function rng(seed: string) {
  let a = hash(seed) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const round = (n: number, to = 10) => Math.round(n / to) * to;

/* ─── Словарь вертикалей ────────────────────────────────── */
export type Vertical = "food" | "service" | "retail";
export const verticalOf = (c: CategoryId): Vertical =>
  c === "clothes" || c === "tech" ? "retail" : c === "spa" || c === "auto" || c === "gaming" || c === "fun" ? "service" : "food";

export const WORDS: Record<Vertical, { item: string; items: string; menu: string; guest: string; guests: string; sold: string }> = {
  food: { item: "блюдо", items: "блюда", menu: "Меню", guest: "гость", guests: "гостей", sold: "продано" },
  service: { item: "услуга", items: "услуги", menu: "Прайс", guest: "клиент", guests: "клиентов", sold: "оказано" },
  retail: { item: "товар", items: "товары", menu: "Каталог", guest: "покупатель", guests: "покупателей", sold: "продано" },
};

/* Запасные прайсы для мест без загруженного меню */
const FALLBACK: Record<CategoryId, MenuSection[]> = {
  food: [
    { title: "Горячее", items: [
      { name: "Бефстроганов с пюре", price: 4900 }, { name: "Плов по-ташкентски", price: 3900 },
      { name: "Лагман гуйру", price: 3600 }, { name: "Стейк рибай", price: 12900 }, { name: "Паста карбонара", price: 4200 },
    ] },
    { title: "Салаты и десерты", items: [
      { name: "Цезарь с курицей", price: 3600 }, { name: "Тёплый салат с говядиной", price: 4300 },
      { name: "Медовик", price: 2200 }, { name: "Чизкейк", price: 2400 },
    ] },
  ],
  bar: [
    { title: "Коктейли", items: [
      { name: "Негрони", price: 4200 }, { name: "Апероль шприц", price: 3900 }, { name: "Мохито", price: 3200 },
      { name: "Глинтвейн", price: 2900 },
    ] },
    { title: "Кухня", items: [
      { name: "Крылья BBQ", price: 3900 }, { name: "Бургер классический", price: 4500 }, { name: "Начос с сыром", price: 3200 },
      { name: "Сет закусок к пиву", price: 6900 },
    ] },
  ],
  coffee: [
    { title: "Кофе", items: [
      { name: "Капучино", price: 1500 }, { name: "Флэт уайт", price: 1700 }, { name: "Раф лавандовый", price: 1990 },
      { name: "Фильтр-кофе", price: 1300 },
    ] },
    { title: "Еда", items: [
      { name: "Круассан с ветчиной", price: 1900 }, { name: "Сырники со сметаной", price: 2400 },
      { name: "Боул с лососем", price: 3900 }, { name: "Баскский чизкейк", price: 1800 },
    ] },
  ],
  spa: [
    { title: "Услуги", items: [
      { name: "Мужская стрижка", price: 7000 }, { name: "Стрижка + борода", price: 11000 }, { name: "Маникюр с покрытием", price: 9000 },
      { name: "Массаж спины 40 мин", price: 12000 }, { name: "SPA-программа для двоих", price: 38000 }, { name: "Уход за лицом", price: 18000 },
    ] },
  ],
  auto: [
    { title: "Мойка и детейлинг", items: [
      { name: "Комплекс 2-фазный", price: 5000 }, { name: "Комплекс 3-фазный", price: 7500 }, { name: "Химчистка салона", price: 45000 },
      { name: "Полировка кузова", price: 60000 }, { name: "Керамика 1 слой", price: 120000 }, { name: "Мойка двигателя", price: 6000 },
    ] },
  ],
  gaming: [
    { title: "Пакеты", items: [
      { name: "1 час · Standard", price: 900 }, { name: "1 час · VIP", price: 1500 }, { name: "Ночь 22:00–08:00", price: 4900 },
      { name: "PS5-зал 1 час", price: 2500 }, { name: "Энергетик + снек", price: 1200 },
    ] },
  ],
  fun: [
    { title: "Билеты", items: [
      { name: "Взрослый билет", price: 6000 }, { name: "Детский билет", price: 4000 }, { name: "Семейный (2+2)", price: 18000 },
      { name: "VIP-зона", price: 15000 }, { name: "День рождения под ключ", price: 90000 },
    ] },
  ],
  clothes: [
    { title: "Коллекция", items: [
      { name: "Пуховик oversize", price: 69990 }, { name: "Худи базовое", price: 19990 }, { name: "Джинсы straight", price: 24990 },
      { name: "Футболка с принтом", price: 9990 }, { name: "Шапка вязаная", price: 7990 }, { name: "Кроссовки", price: 44990 },
    ] },
  ],
  tech: [
    { title: "Хиты техники", items: [
      { name: "Смартфон 256 ГБ", price: 349990 }, { name: "Ультрабук 14\"", price: 429990 }, { name: "Наушники с ANC", price: 89990 },
      { name: "4K QLED ТВ 55\"", price: 279990 }, { name: "Робот-пылесос", price: 159990 }, { name: "Смарт-часы", price: 119990 },
    ] },
  ],
};

/* ─── Типы ──────────────────────────────────────────────── */
export type DishClass = "star" | "plow" | "puzzle" | "dog";
export const DISH_CLASS: Record<DishClass, { label: string; hint: string; color: string }> = {
  star: { label: "Звёзды", hint: "Популярно и маржинально — держать на виду", color: "#0e9a57" },
  plow: { label: "Лошадки", hint: "Популярно, но маржа низкая — поднять цену или себестоимость вниз", color: "#2754d4" },
  puzzle: { label: "Загадки", hint: "Маржинально, но мало берут — нужна подача и акция", color: "#a67b43" },
  dog: { label: "Балласт", hint: "Мало берут и мало зарабатывают — в комбо или убрать", color: "#b4483b" },
};

export type DishStat = {
  id: string;
  name: string;
  section: string;
  price: number;
  cost: number;
  margin: number; // ₸ с единицы
  marginPct: number;
  sold30: number;
  revenue30: number;
  trendPct: number;
  weekly: number[];
  hours: number[]; // доля продаж по часам 8..23
  pairedWith: string[];
  bookings: number; // упоминаний в бронях/предзаказах
  cls: DishClass;
};

export type FinanceMonth = {
  key: string;
  label: string;
  revenue: number;
  hostess: number;
  cogs: number;
  payroll: number;
  rent: number;
  marketing: number;
  other: number;
};

export type Channel = { id: string; name: string; visits: number; bookings: number; spend: number; color: string };

export type Campaign = {
  id: string;
  title: string;
  mechanic: string;
  period: string;
  status: "done" | "live" | "draft" | "scheduled";
  channels: string[];
  spend: number;
  revenue: number;
  guests: number;
  photo: string;
  lesson: string;
};

export type Insight = {
  id: string;
  tone: "down" | "up" | "idea";
  title: string;
  body: string;
  scenario: ScenarioId;
};

export type ScenarioId = "combo" | "slot" | "season" | "price" | "unit" | "rivals" | "reviews";

export type Review = { author: string; rating: number; text: string; source: string; ago: string; reply: string };

export type StudioData = {
  v: Venue;
  vertical: Vertical;
  menu: DishStat[];
  months: FinanceMonth[];
  channels: Channel[];
  campaigns: Campaign[];
  heat: number[][]; // 7 дней × 16 часов (8..23), 0..1
  slowSlot: { day: number; from: number; to: number; load: number };
  peakSlot: { day: number; hour: number; load: number };
  audience: { newShare: number; ages: [string, number][]; women: number; districts: [string, number][] };
  payments: [string, number, string][];
  reviews: { rating: number; count: number; themes: [string, number, "up" | "down"][]; items: Review[] };
  rivals: { id: string; name: string; rating: number; avgCheck: number; promos: number; views: number; you?: boolean }[];
  insights: Insight[];
  kpi: {
    avgCheck: number;
    guestsMonth: number;
    revenueMonth: number;
    foodCost: number;
    labor: number;
    prime: number;
    ebitda: number;
    ebitdaPct: number;
    breakevenGuests: number;
    fixedCosts: number;
    ltv: number;
    cac: number;
    romi: number;
    repeatRate: number;
    hostessShare: number;
  };
};

export const DAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
export const DAYS_FULL = ["понедельник", "вторник", "среда", "четверг", "пятница", "суббота", "воскресенье"];
export const HOURS = Array.from({ length: 16 }, (_, i) => 8 + i);
const MONTHS = ["дек", "янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя"];
// Сезонность Астаны: декабрь — корпоративы, лето — террасы, январь — провал
const SEASON = [1.24, 0.82, 0.86, 0.94, 0.97, 1.02, 1.08, 1.06, 1.04, 0.99, 1.0, 1.05];

function costRatio(section: string, vertical: Vertical, r: () => number) {
  const s = section.toLowerCase();
  if (vertical === "retail") return 0.46 + r() * 0.1;
  if (vertical === "service") return 0.12 + r() * 0.18;
  if (/кофе|чай|напит|лимонад|коктейл|пиво|вин|бар|алкогол/.test(s)) return 0.16 + r() * 0.1;
  if (/десерт|выпеч/.test(s)) return 0.22 + r() * 0.08;
  if (/стейк|гриль|мяс|рыб|морепрод|суши|ролл/.test(s)) return 0.34 + r() * 0.08;
  return 0.26 + r() * 0.1;
}

function hourProfile(c: CategoryId, h: number) {
  const g = (mu: number, s: number) => Math.exp(-((h - mu) ** 2) / (2 * s * s));
  switch (c) {
    case "coffee": return 0.9 * g(9.5, 1.6) + 0.55 * g(14, 2) + 0.3 * g(18, 1.5);
    case "bar": return 0.15 * g(14, 2) + 0.95 * g(21.5, 2.2);
    case "spa": return 0.6 * g(13, 2.5) + 0.85 * g(18.5, 2);
    case "auto": return 0.7 * g(11, 2.5) + 0.8 * g(17.5, 2);
    case "gaming": return 0.3 * g(15, 2) + 0.95 * g(21, 2.5);
    case "clothes": return 0.45 * g(13, 2.5) + 0.85 * g(18.5, 2.2);
    case "tech": return 0.5 * g(13.5, 2.5) + 0.9 * g(18.5, 2.3);
    case "fun": return 0.55 * g(13, 2.5) + 0.9 * g(17.5, 2.5);
    default: return 0.75 * g(13, 1.2) + 0.95 * g(19.8, 1.8) + 0.1;
  }
}
const DAY_FACTOR: Record<Vertical, number[]> = {
  food: [0.72, 0.62, 0.74, 0.82, 1.0, 1.0, 0.86],
  service: [0.78, 0.66, 0.76, 0.84, 0.96, 1.0, 0.9],
  retail: [0.6, 0.55, 0.64, 0.7, 0.86, 1.0, 0.95],
};

const cache = new Map<string, StudioData>();

export function studioFor(v: Venue): StudioData {
  const hit = cache.get(v.id);
  if (hit) return hit;
  const r = rng(v.id);
  const vertical = verticalOf(v.category);

  /* Меню / прайс */
  const sections = v.menu?.length ? v.menu : FALLBACK[v.category];
  const flat = sections.flatMap((s) => s.items.map((it) => ({ ...it, section: s.title }))).slice(0, 28);
  const baseGuests = Math.max(1400, Math.min(9200, Math.round(v.reviews * 1.4 + 1200 + r() * 900)));
  const raw = flat.map((it, i) => {
    const price = it.price;
    const cost = round(price * costRatio(it.section, vertical, r), 10);
    const popularity = (0.35 + r() * 1.3) * Math.pow(v.avgCheck / Math.max(price, 300), 0.45);
    return { it, i, price, cost, popularity };
  });
  const popSum = raw.reduce((a, x) => a + x.popularity, 0);
  const unitsTotal = baseGuests * (vertical === "food" ? 2.3 : vertical === "retail" ? 1.4 : 1.15);
  let menu: DishStat[] = raw.map(({ it, i, price, cost, popularity }) => {
    const sold30 = Math.max(4, Math.round((popularity / popSum) * unitsTotal));
    const trendPct = Math.round((r() - 0.45) * 46);
    const weekly = Array.from({ length: 8 }, (_, w) =>
      Math.max(1, Math.round((sold30 / 4.3) * (1 + (trendPct / 100) * ((w - 7) / 7)) * (0.9 + r() * 0.2))),
    );
    const hours = HOURS.map((h) => hourProfile(v.category, h) * (0.85 + r() * 0.3));
    const hs = hours.reduce((a, b) => a + b, 0);
    return {
      id: `${v.id}-d${i}`,
      name: it.name,
      section: it.section,
      price,
      cost,
      margin: price - cost,
      marginPct: Math.round(((price - cost) / price) * 100),
      sold30,
      revenue30: sold30 * price,
      trendPct,
      weekly,
      hours: hours.map((x) => x / hs),
      pairedWith: [],
      bookings: Math.round(sold30 * (0.04 + r() * 0.12)),
      cls: "star" as DishClass,
    };
  });
  // Матрица Касаваны–Смита: популярность ≥ 70% средней доли, маржа ≥ средней взвешенной
  const avgShare = 1 / menu.length;
  const totalSold = menu.reduce((a, d) => a + d.sold30, 0);
  const avgCm = menu.reduce((a, d) => a + d.margin * d.sold30, 0) / totalSold;
  menu = menu.map((d) => {
    const popular = d.sold30 / totalSold >= avgShare * 0.7;
    const rich = d.margin >= avgCm;
    const cls: DishClass = popular && rich ? "star" : popular ? "plow" : rich ? "puzzle" : "dog";
    return { ...d, cls };
  });
  const byPop = [...menu].sort((a, b) => b.sold30 - a.sold30);
  menu = menu.map((d, i) => ({
    ...d,
    pairedWith: byPop.filter((x) => x.id !== d.id && x.section !== d.section).slice(i % 3, (i % 3) + 2).map((x) => x.name),
  }));

  /* Финансы: 12 месяцев */
  const foodCost =
    menu.reduce((a, d) => a + d.cost * d.sold30, 0) / Math.max(1, menu.reduce((a, d) => a + d.price * d.sold30, 0));
  const avgCheck = v.avgCheck;
  const labor = vertical === "service" ? 0.34 : vertical === "retail" ? 0.14 : 0.24;
  const rentPct = 0.09 + r() * 0.04;
  const months: FinanceMonth[] = MONTHS.map((label, i) => {
    const revenue = round(baseGuests * avgCheck * SEASON[i] * (0.92 + i * 0.012) * (0.97 + r() * 0.06), 1000);
    const hostessShare = i < 6 ? 0 : Math.min(0.14, 0.025 + (i - 6) * 0.021);
    return {
      key: `m${i}`,
      label,
      revenue,
      hostess: round(revenue * hostessShare, 1000),
      cogs: round(revenue * foodCost, 1000),
      payroll: round(revenue * labor * (SEASON[i] > 1.1 ? 0.92 : 1), 1000),
      rent: round(baseGuests * avgCheck * rentPct, 1000),
      marketing: round(revenue * (0.035 + r() * 0.015), 1000),
      other: round(revenue * 0.06, 1000),
    };
  });
  const cur = months[months.length - 1];
  const ebitda = cur.revenue - cur.cogs - cur.payroll - cur.rent - cur.marketing - cur.other;
  const fixed = cur.rent + cur.payroll * 0.7 + cur.other;
  const unitMargin = avgCheck * (1 - foodCost) - avgCheck * 0.03;
  const guestsMonth = Math.round(cur.revenue / avgCheck);

  /* Каналы привлечения */
  const chBase = guestsMonth * 0.62;
  const channels: Channel[] = [
    { id: "hostess", name: "Hostess", visits: Math.round(chBase * 0.21), bookings: 0, spend: 0, color: "#121316" },
    { id: "instagram", name: "Instagram", visits: Math.round(chBase * 0.27), bookings: 0, spend: round(cur.marketing * 0.42, 1000), color: "#c13584" },
    { id: "2gis", name: "2ГИС", visits: Math.round(chBase * 0.22), bookings: 0, spend: round(cur.marketing * 0.18, 1000), color: "#19aa1e" },
    { id: "tiktok", name: "TikTok", visits: Math.round(chBase * 0.11), bookings: 0, spend: round(cur.marketing * 0.2, 1000), color: "#25f4ee" },
    { id: "telegram", name: "Telegram", visits: Math.round(chBase * 0.07), bookings: 0, spend: round(cur.marketing * 0.06, 1000), color: "#2aabee" },
    { id: "word", name: "Сарафан", visits: Math.round(chBase * 0.12), bookings: 0, spend: 0, color: "#a67b43" },
  ].map((c) => ({ ...c, bookings: Math.round(c.visits * (0.18 + r() * 0.2)) }));
  channels[0].spend = round(cur.hostess * 0.08, 1000); // комиссия Hostess 8% с привлечённой выручки

  /* Тепловая карта загрузки */
  const heat = DAY_FACTOR[vertical].map((df) =>
    HOURS.map((h) => Math.max(0.04, Math.min(1, hourProfile(v.category, h) * df * (0.88 + r() * 0.24)))),
  );
  let slow = { day: 1, from: 15, to: 17, load: 1 };
  let peak = { day: 4, hour: 20, load: 0 };
  heat.forEach((row, d) =>
    row.forEach((val, hi) => {
      const h = HOURS[hi];
      if (val > peak.load) peak = { day: d, hour: h, load: val };
      if (d < 5 && hi < row.length - 1 && h >= 11 && h <= 20) {
        const pair = (val + row[hi + 1]) / 2;
        if (pair < slow.load) slow = { day: d, from: h, to: h + 2, load: pair };
      }
    }),
  );

  /* История кампаний — «сюжет» демо */
  const stars = menu.filter((d) => d.cls === "star").sort((a, b) => b.sold30 - a.sold30);
  const dogs = menu.filter((d) => d.cls === "dog" || d.cls === "puzzle").sort((a, b) => a.sold30 - b.sold30);
  const hero = stars[0] ?? byPop[0];
  const weak = dogs[0] ?? byPop[byPop.length - 1];
  const photos: string[] = v.photos;
  const campaigns: Campaign[] = [
    {
      id: "c1",
      title: vertical === "food" ? "Бизнес-ланч до 15:00" : vertical === "retail" ? "Летний sale −30%" : "Утро будней −20%",
      mechanic: vertical === "food" ? "Сет 3 блюда за фикс-цену" : "Скидка в тихие часы",
      period: "1–31 июля",
      status: "done",
      channels: ["Hostess", "2ГИС"],
      spend: 180000,
      revenue: round(avgCheck * 410, 1000),
      guests: 410,
      photo: photos[1] ?? photos[0],
      lesson: "Окупился за 9 дней. Лучше всего зашёл во вторник и среду.",
    },
    {
      id: "c2",
      title: `Неделя «${hero.name}»`,
      mechanic: "Хит недели + сторис с шефом",
      period: "12–18 августа",
      status: "done",
      channels: ["Instagram", "Hostess"],
      spend: 240000,
      revenue: round(hero.price * hero.sold30 * 0.6, 1000),
      guests: Math.round(hero.sold30 * 0.55),
      photo: photos[0],
      lesson: `Продажи «${hero.name}» +31%, средний чек +9%.`,
    },
    {
      id: "c3",
      title: vertical === "food" ? "1+1 на коктейли по четвергам" : "Приведи друга — обоим −15%",
      mechanic: "Механика на двоих",
      period: "сентябрь",
      status: "done",
      channels: ["Instagram", "TikTok", "Hostess"],
      spend: 320000,
      revenue: round(avgCheck * 2 * 290, 1000),
      guests: 580,
      photo: photos[2] ?? photos[0],
      lesson: "Много новых гостей (71%), но маржа просела — нужен порог по чеку.",
    },
    {
      id: "c4",
      title: "Хэллоуин-вечер",
      mechanic: "Ивент + предзаказ столов",
      period: "31 октября",
      status: "done",
      channels: ["Hostess", "Instagram", "Telegram"],
      spend: 410000,
      revenue: round(avgCheck * 3.1 * 140, 1000),
      guests: 140,
      photo: p("partyGuy"),
      lesson: "Sold out за 4 дня: 64% броней пришли из Hostess.",
    },
    {
      id: "c5",
      title: `Тихий ${DAYS_FULL[slow.day]}: −25% с ${slow.from}:00`,
      mechanic: "Заполнение тихого окна",
      period: "с 18 ноября",
      status: "live",
      channels: ["Hostess", "2ГИС"],
      spend: 90000,
      revenue: round(avgCheck * 0.75 * 190, 1000),
      guests: 190,
      photo: photos[0],
      lesson: `Загрузка окна выросла с ${Math.round(slow.load * 100)}% до ${Math.round(slow.load * 100 + 19)}%.`,
    },
  ];

  /* Аудитория, оплаты, отзывы */
  const audience = {
    newShare: 0.52 + r() * 0.16,
    ages: [
      ["18–24", 0.14 + r() * 0.1],
      ["25–34", 0.36 + r() * 0.08],
      ["35–44", 0.24 + r() * 0.06],
      ["45+", 0.1 + r() * 0.06],
    ] as [string, number][],
    women: 0.44 + r() * 0.2,
    districts: [
      ["Левый берег", 0.38 + r() * 0.1],
      ["Есиль", 0.22 + r() * 0.06],
      ["Сарыарка", 0.14 + r() * 0.05],
      ["Алматы", 0.1 + r() * 0.04],
    ] as [string, number][],
  };
  const sumAges = audience.ages.reduce((a, x) => a + x[1], 0);
  audience.ages = audience.ages.map(([k, x]) => [k, x / sumAges]);
  const sumD = audience.districts.reduce((a, x) => a + x[1], 0) * 1.12;
  audience.districts = audience.districts.map(([k, x]) => [k, x / sumD]);

  const payments: [string, number, string][] = [
    ["Kaspi QR", 0.56 + r() * 0.06, "#f14635"],
    ["Карты", 0.27 + r() * 0.04, "#2754d4"],
    ["Halyk", 0.05 + r() * 0.03, "#0e9a57"],
    ["Наличные", 0.05 + r() * 0.02, "#a9abb0"],
  ];
  const ps = payments.reduce((a, x) => a + x[1], 0);
  payments.forEach((x) => (x[1] = x[1] / ps));

  const themes: [string, number, "up" | "down"][] =
    vertical === "food"
      ? [["Вкус блюд", 0.42, "up"], ["Атмосфера", 0.27, "up"], ["Скорость подачи", 0.18, "down"], ["Цены", 0.13, "down"]]
      : vertical === "service"
        ? [["Мастера", 0.44, "up"], ["Результат", 0.28, "up"], ["Ожидание", 0.17, "down"], ["Запись", 0.11, "down"]]
        : [["Ассортимент", 0.4, "up"], ["Консультанты", 0.26, "up"], ["Размеры в наличии", 0.21, "down"], ["Очереди", 0.13, "down"]];
  const reviews = {
    rating: v.rating,
    count: v.reviews,
    themes,
    items: [
      {
        author: "Айгерим",
        rating: 5,
        source: "2ГИС",
        ago: "2 ч назад",
        text: `Пришли по акции из Hostess. ${hero.name} — лучшее, что пробовали в этом месяце, обязательно вернёмся.`,
        reply: `Айгерим, спасибо! Рады, что «${hero.name}» понравилось. Ждём снова — в следующий раз подскажем, что взять к нему.`,
      },
      {
        author: "Данияр",
        rating: 3,
        source: "Google",
        ago: "вчера",
        text: vertical === "food" ? "Вкусно, но в пятницу ждали заказ 35 минут." : "Результат отличный, но пришлось ждать 20 минут после времени записи.",
        reply:
          "Данияр, простите за ожидание — в пятницу вечером у нас пик. Мы добавили смену и пришлём вам комплимент к следующему визиту.",
      },
      {
        author: "Мадина",
        rating: 5,
        source: "Instagram",
        ago: "3 дня назад",
        text: "Очень красиво и уютно, идеально для свидания.",
        reply: "Мадина, спасибо за тёплые слова! Для свиданий у нас есть столики у окна — бронируйте заранее.",
      },
    ],
  };

  /* Конкуренты района */
  const rivals: StudioData["rivals"] = venues
    .filter((x) => x.id !== v.id && x.category === v.category)
    .sort((a, b) => Number(b.districtId === v.districtId) - Number(a.districtId === v.districtId) || b.reviews - a.reviews)
    .slice(0, 4)
    .map((x) => {
      const rr = rng(x.id);
      return { id: x.id, name: x.name, rating: x.rating, avgCheck: x.avgCheck, promos: 1 + Math.floor(rr() * 4), views: Math.round(2000 + rr() * 9000) };
    });
  const youViews = Math.round(3000 + r() * 8000);
  rivals.push({ id: v.id, name: v.name, rating: v.rating, avgCheck: v.avgCheck, promos: 3, views: youViews, you: true });
  rivals.sort((a, b) => b.views - a.views);

  /* Инсайты ИИ */
  const rising = [...menu].sort((a, b) => b.trendPct - a.trendPct)[0];
  const W = WORDS[vertical];
  const insights: Insight[] = [
    {
      id: "i-combo",
      tone: "down",
      title: `«${weak.name}» застаивается`,
      body: `${weak.sold30} продаж за 30 дней — в ${Math.max(2, Math.round(hero.sold30 / Math.max(1, weak.sold30)))} раза меньше, чем у «${hero.name}». Соберите их в комбо: маржа комбо ${Math.round(((hero.margin + weak.margin) / (hero.price + weak.price)) * 100)}%.`,
      scenario: "combo",
    },
    {
      id: "i-slot",
      tone: "idea",
      title: `Тихое окно: ${DAYS[slow.day]} ${slow.from}:00–${slow.to}:00`,
      body: `Загрузка ${Math.round(slow.load * 100)}% против ${Math.round(peak.load * 100)}% в пик. Скидка только на это окно не трогает выручку пиковых часов.`,
      scenario: "slot",
    },
    {
      id: "i-season",
      tone: "up",
      title: vertical === "retail" ? "Декабрь: подарки и Black Friday" : "Декабрь: сезон корпоративов",
      body:
        vertical === "food"
          ? "Запросы «корпоратив Астана» +212% к ноябрю, бронируют за 2–3 недели. Пакет «под ключ» на 10–40 гостей — самое время."
          : vertical === "retail"
            ? "Поиск «подарок на Новый год» растёт ×3. Подарочные сеты и сертификаты дают +18% к среднему чеку."
            : "Подарочные сертификаты на Новый год: спрос ×2,6 с 1 декабря. Минимальная себестоимость, деньги вперёд.",
      scenario: "season",
    },
    {
      id: "i-price",
      tone: "up",
      title: `«${rising.name}» растёт: +${Math.max(6, rising.trendPct)}%`,
      body: `Спрос растёт 4 недели подряд, а это ${W.item} уже в «${DISH_CLASS[rising.cls].label}». Можно поднять цену на 5–7%: прогноз +${Math.round(rising.sold30 * rising.price * 0.05 * 0.85 / 1000)} тыс. ₸ в месяц.`,
      scenario: "price",
    },
  ];

  const ltv = Math.round(avgCheck * (2.6 + r() * 1.4) * 0.92);
  const cac = Math.round(cur.marketing / Math.max(1, guestsMonth * audience.newShare));
  const data: StudioData = {
    v,
    vertical,
    menu,
    months,
    channels,
    campaigns,
    heat,
    slowSlot: slow,
    peakSlot: peak,
    audience,
    payments,
    reviews,
    rivals,
    insights,
    kpi: {
      avgCheck,
      guestsMonth,
      revenueMonth: cur.revenue,
      foodCost,
      labor,
      prime: foodCost + labor,
      ebitda,
      ebitdaPct: ebitda / cur.revenue,
      breakevenGuests: Math.ceil(fixed / Math.max(1, unitMargin)),
      fixedCosts: fixed,
      ltv,
      cac,
      romi: (cur.hostess - channels[0].spend) / Math.max(1, channels[0].spend),
      repeatRate: 1 - audience.newShare,
      hostessShare: cur.hostess / cur.revenue,
    },
  };
  cache.set(v.id, data);
  return data;
}

/* ─── Юнит-экономика акции (общая для чата и вкладки «Финансы») ─── */
export type PromoMath = {
  price: number; // обычная цена позиции/чека
  cost: number; // себестоимость
  discount: number; // 0..0.6
  baseUnits: number; // продаж в окне без акции
  uplift: number; // ожидаемый прирост продаж, 0..3
  extraSpend: number; // доп. чек сверху (напитки, десерты)
  promoCost: number; // продвижение, ₸
};
export function promoMath(m: PromoMath) {
  const promoPrice = m.price * (1 - m.discount);
  const marginBefore = m.price - m.cost;
  const marginAfter = promoPrice - m.cost + m.extraSpend * 0.7;
  const units = Math.round(m.baseUnits * (1 + m.uplift));
  const profitBefore = marginBefore * m.baseUnits;
  const profitAfter = marginAfter * units - m.promoCost;
  const breakevenUnits = marginAfter > 0 ? Math.ceil((profitBefore + m.promoCost) / marginAfter) : Infinity;
  const breakevenUplift = breakevenUnits / Math.max(1, m.baseUnits) - 1;
  return {
    promoPrice,
    marginBefore,
    marginAfter,
    units,
    profitBefore,
    profitAfter,
    delta: profitAfter - profitBefore,
    breakevenUnits,
    breakevenUplift,
    marginPctAfter: promoPrice > 0 ? (promoPrice - m.cost) / promoPrice : 0,
  };
}

export const photoOf = (k: PhotoKey) => p(k);
