import type { Dining, MenuItem, MenuSection, Venue } from "../types";

/**
 * Обогащение ресторанов: дополнительные разделы меню по типу кухни,
 * бизнес-ланч, залы, банкеты и сервисы. Цены масштабируются от среднего чека места.
 */

type Kind = "kz" | "italian" | "asian" | "japanese" | "burger" | "pizza" | "georgian" | "seafood" | "steak" | "bakery" | "euro";

const kindOf = (v: Venue): Kind => {
  const c = `${v.cuisine} ${v.name}`.toLowerCase();
  if (/пицц/.test(c)) return "pizza";
  if (/бургер|стритфуд|фастфуд|донер|хот-дог/.test(c)) return "burger";
  if (/япон|суши|ролл/.test(c)) return "japanese";
  if (/корей|азиат|китай|том ям|лапш|паназ/.test(c)) return "asian";
  if (/итальян|паст/.test(c)) return "italian";
  if (/грузин/.test(c)) return "georgian";
  if (/мореп|рыб|средизем/.test(c)) return "seafood";
  if (/стейк|гриль|мяс|пив/.test(c)) return "steak";
  if (/пекар|круасс|завтрак/.test(c)) return "bakery";
  if (/казах|тюрк|узбек|чайхан|восточ|этно/.test(c)) return "kz";
  return "euro";
};

// Базовые цены — для среднего чека 8 000 ₸
const SIGNATURE: Record<Kind, MenuSection> = {
  kz: {
    title: "Национальная кухня",
    items: [
      { name: "Бешбармак по-казахски", desc: "Конина и говядина, тонкое тесто, сорпа", price: 5200, tag: "Хит" },
      { name: "Куырдак из баранины", desc: "Печень, сердце, лук, картофель", price: 3900 },
      { name: "Казы-карта ассорти", desc: "Домашние деликатесы на 2–3 гостей", price: 6400 },
      { name: "Баурсаки с каймаком", desc: "Пышные, к чаю, 10 шт.", price: 1400 },
      { name: "Плов ферганский", desc: "Девзира, нут, баранина", price: 3200 },
    ],
  },
  italian: {
    title: "Паста ручной работы",
    items: [
      { name: "Тальятелле с белыми грибами", desc: "Сливки, пармезан 24 мес.", price: 3900, tag: "Хит" },
      { name: "Карбонара по-римски", desc: "Гуанчиале, желток, пекорино", price: 3600 },
      { name: "Ризотто с креветками", desc: "Карнароли, биск, лимонная цедра", price: 4600 },
      { name: "Лазанья болоньезе", desc: "Томлёный рагу 6 часов", price: 3700 },
      { name: "Бурата с томатами", desc: "Апулия, базилик, оливковое масло", price: 4300 },
    ],
  },
  asian: {
    title: "Вок и супы",
    items: [
      { name: "Том Ям с креветками", desc: "Кокосовое молоко, галангал, лайм", price: 3900, tag: "Хит" },
      { name: "Пад-тай с курицей", desc: "Рисовая лапша, арахис, тамаринд", price: 3200 },
      { name: "Кимчи-тиге", desc: "Острый суп со свининой и тофу", price: 3100 },
      { name: "Утка по-пекински", desc: "Блины, огурец, соус хойсин · ½ утки", price: 7800 },
      { name: "Баоцзы со свиной грудинкой", desc: "2 шт., маринованный огурец", price: 2400 },
    ],
  },
  japanese: {
    title: "Роллы и сеты",
    items: [
      { name: "Филадельфия классик", desc: "Лосось, сливочный сыр, 8 шт.", price: 3600, tag: "Хит" },
      { name: "Калифорния с крабом", desc: "Снежный краб, тобико, авокадо", price: 3200 },
      { name: "Сет «На двоих»", desc: "32 шт.: 4 вида роллов", price: 9800 },
      { name: "Рамен тонкоцу", desc: "Свиной бульон 12 часов, яйцо аджитама", price: 3700 },
      { name: "Гёдза с курицей", desc: "6 шт., соус понзу", price: 2200 },
    ],
  },
  burger: {
    title: "Комбо",
    items: [
      { name: "Комбо «Классика»", desc: "Бургер, картофель фри, напиток 0,4", price: 3300, tag: "Выгодно" },
      { name: "Двойной чизбургер", desc: "2 котлеты, чеддер, маринованный огурец", price: 2900 },
      { name: "Чикен-бургер спайси", desc: "Хрустящее бедро, соус шрирача", price: 2500 },
      { name: "Наггетсы, 9 шт.", desc: "С соусом на выбор", price: 1900 },
      { name: "Шейк ванильный", desc: "0,4 л", price: 1500 },
    ],
  },
  pizza: {
    title: "Комбо и закуски",
    items: [
      { name: "Комбо «2 пиццы 30 см»", desc: "Любые классические + соус", price: 7900, tag: "Выгодно" },
      { name: "Додстер / ролл с курицей", desc: "Томаты, моцарелла, ранч", price: 1900 },
      { name: "Картофель из печи", desc: "С розмарином, 160 г", price: 1300 },
      { name: "Куриные крылья барбекю", desc: "8 шт.", price: 2800 },
      { name: "Сырные палочки", desc: "Моцарелла, соус маринара", price: 1700 },
    ],
  },
  georgian: {
    title: "Из тандыра и мангала",
    items: [
      { name: "Хачапури по-аджарски", desc: "Сулугуни, имеретинский сыр, желток", price: 3300, tag: "Хит" },
      { name: "Хинкали с говядиной", desc: "5 шт., бульон внутри", price: 2600 },
      { name: "Шашлык из баранины", desc: "Корейка на углях, ткемали", price: 5600 },
      { name: "Пхали ассорти", desc: "Шпинат, свёкла, лобио с орехом", price: 2800 },
      { name: "Чашушули", desc: "Острое рагу из говядины", price: 3700 },
    ],
  },
  seafood: {
    title: "Рыба и морепродукты",
    items: [
      { name: "Сибас на гриле", desc: "Целиком, лимон, травы", price: 6900, tag: "Хит" },
      { name: "Мидии в белом вине", desc: "1 кг, чесночные гренки", price: 5600 },
      { name: "Тигровые креветки", desc: "Чесночное масло, чили, 300 г", price: 6200 },
      { name: "Тартар из тунца", desc: "Авокадо, понзу, кунжут", price: 4700 },
      { name: "Устрицы Фин де Клер", desc: "6 шт., соус миньонет", price: 8400 },
    ],
  },
  steak: {
    title: "Стейки и гриль",
    items: [
      { name: "Рибай prime", desc: "Мраморная говядина, 300 г", price: 9800, tag: "Хит" },
      { name: "Мачете на углях", desc: "Диафрагма, соус чимичурри", price: 6200 },
      { name: "Каре ягнёнка", desc: "Розмарин, мятный соус", price: 8600 },
      { name: "Колбаски-ассорти", desc: "3 вида, квашеная капуста, горчица", price: 4900 },
      { name: "Рёбра BBQ", desc: "Томлёные 8 часов, 500 г", price: 5800 },
    ],
  },
  bakery: {
    title: "Завтраки весь день",
    items: [
      { name: "Круассан с лососем", desc: "Слабосолёный лосось, сливочный сыр", price: 2900, tag: "Хит" },
      { name: "Сырники со сметаной", desc: "3 шт., ягодный соус", price: 2200 },
      { name: "Шакшука", desc: "Яйца в томатах, фета, лепёшка", price: 2600 },
      { name: "Боул с гранолой", desc: "Йогурт, ягоды, мёд", price: 2100 },
      { name: "Омлет с трюфелем", desc: "Пармезан, тост из бриоши", price: 2800 },
    ],
  },
  euro: {
    title: "Шеф рекомендует",
    items: [
      { name: "Стейк из говяжьей вырезки", desc: "Пюре из сельдерея, демиглас", price: 7900, tag: "Хит" },
      { name: "Утиная грудка", desc: "Вишнёвый соус, батат", price: 6400 },
      { name: "Тартар из говядины", desc: "Каперсы, желток, бриошь", price: 4200 },
      { name: "Цезарь с креветками", desc: "Романо, пармезан, анчоусный соус", price: 3900 },
      { name: "Крем-суп из белых грибов", desc: "Трюфельное масло, гренки", price: 2700 },
    ],
  },
};

const DESSERTS: MenuItem[] = [
  { name: "Чизкейк Сан-Себастьян", desc: "Карамелизированная корочка", price: 2600 },
  { name: "Тирамису", desc: "Маскарпоне, савоярди, эспрессо", price: 2400 },
  { name: "Медовик домашний", desc: "Сметанный крем", price: 2100 },
  { name: "Фондан с мороженым", desc: "Тёплый шоколадный кекс", price: 2500 },
];

const DRINKS: MenuItem[] = [
  { name: "Лимонад авторский", desc: "Маракуйя-базилик / облепиха, 1 л", price: 3400 },
  { name: "Чай в чайнике", desc: "Чёрный, зелёный, травяной, 800 мл", price: 1800 },
  { name: "Капучино", desc: "Двойной эспрессо, 300 мл", price: 1500 },
  { name: "Свежевыжатый сок", desc: "Апельсин, грейпфрут, яблоко, 300 мл", price: 2100 },
  { name: "Морс клюквенный", desc: "Домашний, 1 л", price: 2600 },
];

const KIDS: MenuItem[] = [
  { name: "Наггетсы с картофелем", desc: "Детская порция", price: 1900 },
  { name: "Паста с сыром", desc: "Сливочный соус", price: 1700 },
  { name: "Блинчики с бананом", desc: "Шоколадный соус", price: 1500 },
];

const SERVICES_BY_KIND: Record<Kind, string[]> = {
  kz: ["Банкетный зал", "Живая домбра по выходным", "Детская комната", "Парковка"],
  italian: ["Летняя веранда", "Детское меню", "Вино по бокалам", "Wi-Fi"],
  asian: ["Доставка", "Острота на выбор", "Халал", "Wi-Fi"],
  japanese: ["Доставка 45 мин", "Самовывоз −10%", "Халал", "Wi-Fi"],
  burger: ["Самовывоз", "Доставка", "Открыто допоздна", "Wi-Fi"],
  pizza: ["Доставка 30 мин", "Самовывоз", "Детская комната", "Wi-Fi"],
  georgian: ["Банкетный зал", "Грузинские вина", "Детское меню", "Парковка"],
  seafood: ["Свежий улов ежедневно", "Винная карта", "Летняя веранда", "Парковка"],
  steak: ["Сухая выдержка", "Трансляции матчей", "Крафтовое пиво", "Парковка"],
  bakery: ["Завтраки весь день", "Кофе с собой", "Тихие места для работы", "Wi-Fi"],
  euro: ["Панорамный вид", "Сомелье", "Живая музыка по пятницам", "Valet-парковка"],
};

const round100 = (n: number) => Math.max(300, Math.round(n / 100) * 100);
const hash = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
};

export function enrichRestaurant(v: Venue): Venue {
  if (v.category !== "food") return v;
  const kind = kindOf(v);
  const k = Math.min(2.6, Math.max(0.45, v.avgCheck / 8000));
  const scale = (items: MenuItem[]) => items.map((i) => ({ ...i, price: round100(i.price * k) }));
  const existing = v.menu ?? [];
  const titles = new Set(existing.map((s) => s.title));
  const isFast = kind === "burger" || kind === "pizza" || v.avgCheck < 4000;
  const h = hash(v.id);

  const extra: MenuSection[] = [];
  const sig = SIGNATURE[kind];
  if (!titles.has(sig.title)) {
    const known = new Set(existing.flatMap((s) => s.items.map((i) => i.name)));
    const items = scale(sig.items).filter((i) => !known.has(i.name));
    if (items.length) extra.push({ title: sig.title, items });
  }
  if (!isFast) {
    extra.push({
      title: "Бизнес-ланч · будни 12:00–16:00",
      items: [
        { name: "Ланч «Суп + горячее»", desc: "Суп дня, горячее на выбор, морс", price: round100(2900 * Math.min(1.6, k)), tag: "−30%" },
        { name: "Ланч «Салат + суп + горячее»", desc: "Полный комплекс с напитком", price: round100(3600 * Math.min(1.6, k)) },
      ],
    });
  }
  extra.push({ title: "Десерты", items: scale(DESSERTS.slice(0, isFast ? 2 : 4)) });
  extra.push({ title: "Напитки", items: scale(DRINKS.slice(0, isFast ? 3 : 5)) });
  if (!isFast && h % 3 !== 0) extra.push({ title: "Детское меню", items: scale(KIDS) });

  const bigHall = v.avgCheck >= 10000;
  const dining: Dining = {
    lunch: isFast ? undefined : { price: round100(2900 * Math.min(1.6, k)), hours: "12:00–16:00", days: "Пн–Пт" },
    halls: isFast
      ? [{ name: "Основной зал", seats: 40 + (h % 30) }]
      : [
          { name: "Основной зал", seats: 60 + (h % 60) },
          { name: bigHall ? "VIP-кабинет" : "Веранда", seats: bigHall ? 10 + (h % 8) : 24 + (h % 20) },
          ...(bigHall ? [{ name: "Банкетный зал", seats: 80 + (h % 70) }] : []),
        ],
    banquetUpTo: isFast ? undefined : bigHall ? 120 + (h % 100) : 40 + (h % 30),
    deposit: v.avgCheck >= 9000 ? round100(v.avgCheck * 0.6) : undefined,
    waitMin: isFast ? 8 + (h % 7) : 15 + (h % 15),
    services: SERVICES_BY_KIND[kind],
    chefPick: (existing[0]?.items[0] ?? sig.items[0]).name,
  };

  return { ...v, menu: [...existing, ...extra], dining };
}
