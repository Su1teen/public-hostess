import { venueById } from "./venues";
import { photo as p } from "./images";
import { sxodimAstanaEvents } from "./real/events";
import { wave2CityEvents } from "./real/wave2Events";
import type {
  CityEvent,
  EveningDrop,
  LoyaltyCard,
  NativeStory,
  TimeYieldOffer,
  VenueStoryPost,
} from "./types";

/**
 * Вечерние дропы / Боксы дня (модель Too Good To Go в премиальной упаковке):
 * — свежая выпечка, роллы, боулы и десерты в конце смены со скидкой 55–68%;
 * — явная подсказка состава (решаем главную боль «кота в мешке»);
 * — ограниченный тираж и точное окно самовывоза.
 */
export const eveningDrops: EveningDrop[] = [
  {
    id: "drop-khlebnaya",
    venueId: "khlebnaya",
    title: "Вечерний бокс пекарни",
    contentsHint: "2 круассана, тарт дня и ремесленный хлеб на закваске",
    dietaryTag: "Выпечка · без мяса",
    originalPrice: 6400,
    dropPrice: 2190,
    totalBoxes: 6,
    leftBoxes: 3,
    pickupWindow: "Сегодня · 20:00–21:00",
    closesAtHour: 21,
    photo: p("bread"),
    accent: "#b45309",
  },
  {
    id: "drop-kaiten",
    venueId: "kaiten",
    title: "Сет роллов со смены",
    contentsHint: "16 свежих роллов с лососем и угрем + васаби и соус",
    dietaryTag: "Суши · лосось / угорь",
    originalPrice: 9200,
    dropPrice: 3490,
    totalBoxes: 5,
    leftBoxes: 2,
    pickupWindow: "Сегодня · 21:00–22:00",
    closesAtHour: 22,
    photo: p("sushi"),
    accent: "#dc2626",
  },
  {
    id: "drop-mint",
    venueId: "mint-coffee",
    title: "Десертный бокс бариста",
    contentsHint: "Чизкейк Сан-Себастьян, канеле, кукис и 2 дрип-пакета",
    dietaryTag: "Десерты + кофе",
    originalPrice: 5800,
    dropPrice: 1990,
    totalBoxes: 5,
    leftBoxes: 4,
    pickupWindow: "Сегодня · 20:30–21:45",
    closesAtHour: 22,
    photo: p("coffeeCookies"),
    accent: "#0f766e",
  },
  {
    id: "drop-greenbowl",
    venueId: "green-bowl",
    title: "Лёгкий ужин · 2 боула",
    contentsHint: "Боул с лососем + зелёный боул с авокадо и киноа",
    dietaryTag: "ПП · расчёт КБЖУ",
    originalPrice: 7600,
    dropPrice: 2890,
    totalBoxes: 4,
    leftBoxes: 1,
    pickupWindow: "Сегодня · 20:30–21:30",
    closesAtHour: 22,
    photo: p("bowl"),
    accent: "#15803d",
  },
  {
    id: "drop-pech",
    venueId: "pech",
    title: "Дровяная пицца + фокачча",
    contentsHint: "Свежая Маргарита из печи, тёплая фокачча и оливковое масло",
    dietaryTag: "Италия · вегетарианское",
    originalPrice: 7200,
    dropPrice: 2790,
    totalBoxes: 5,
    leftBoxes: 3,
    pickupWindow: "Сегодня · 21:30–22:45",
    closesAtHour: 23,
    photo: p("pizza"),
    accent: "#ea580c",
  },
];

export const dropById = Object.fromEntries(eveningDrops.map((d) => [d.id, d])) as Record<string, EveningDrop>;

/**
 * Динамические скидки по часам (Eatigo × First Table):
 * заполняют пустые дневные часы, сохраняя маржу ресторанов в прайм-тайм.
 */
export const timeYieldOffers: TimeYieldOffer[] = [
  {
    id: "ty-panorama",
    venueId: "panorama-18",
    promoId: "panorama-sunset-set",
    title: "Первый стол на 18 этаже",
    subtitle: "Чем раньше посадка — тем выше выгода на основное меню",
    basePrice: 15000,
    photo: p("rooftop"),
    slots: [
      { time: "14:30", discount: 45, seatsLeft: 2 },
      { time: "16:00", discount: 35, seatsLeft: 3 },
      { time: "17:30", discount: 25, seatsLeft: 1 },
      { time: "19:30", discount: 10, seatsLeft: 4 },
    ],
  },
  {
    id: "ty-orangery",
    venueId: "orangery",
    promoId: "orangery-date",
    title: "Дневной свет в Оранжерее",
    subtitle: "Тихий стеклянный павильон и динамическая скидка по времени",
    basePrice: 12000,
    photo: p("greenHall"),
    slots: [
      { time: "13:00", discount: 40, seatsLeft: 3 },
      { time: "15:00", discount: 35, seatsLeft: 2 },
      { time: "17:00", discount: 20, seatsLeft: 4 },
      { time: "19:00", discount: 10, seatsLeft: 2 },
    ],
  },
];

/**
 * 52 реальных события Астаны с Sxodim.com и Ticketon:
 * свежая декабрьско-январская волна выводится первой, более ранние — ниже.
 */
export const cityEvents: CityEvent[] = [...wave2CityEvents, ...sxodimAstanaEvents];

const MONTHS = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
const WEEKDAYS = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];

/** «15 дек» → дата. Афиша собрана на сезон ноябрь 2026 — январь 2027. */
function eventDate(e: CityEvent): Date | null {
  const [d, m] = e.dateNum.split(" ");
  const month = MONTHS.indexOf(m);
  if (month < 0 || !Number(d)) return null;
  return new Date(month >= 6 ? 2026 : 2027, month, Number(d));
}

/** Предстоящие события: прошедшие скрыты, подписи дней посчитаны от сегодняшней даты. */
export const upcomingEvents: CityEvent[] = (() => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return cityEvents
    .map((e) => ({ e, at: eventDate(e) }))
    .filter((x): x is { e: CityEvent; at: Date } => x.at !== null && x.at >= today)
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .map(({ e, at }) => {
      const days = Math.round((at.getTime() - today.getTime()) / 86400000);
      const dayLabel = days === 0 ? "Сегодня" : days === 1 ? "Завтра" : `${WEEKDAYS[at.getDay()]}, ${e.dateNum}`;
      return { ...e, dayKey: e.dateNum, dayLabel };
    });
})();

/**
 * Интерактивные нативные промо-истории (формат Fever × Apple Today × Monocle):
 * красиво продаются брендам и заведениям вместо баннеров.
 */
export const nativeStories: NativeStory[] = [
  {
    id: "ns-esil-friday",
    sponsor: "Редакция Hostess × Есиль",
    tag: "СПЕЦПРОЕКТ · МАРШРУТ",
    accent: "#2754d4",
    slides: [
      {
        kicker: "ШАГ 01 · 18:00",
        title: "Идеальная пятница у воды за 11 400 ₸ на двоих",
        body: "Собрали готовый 3-часовой маршрут с выгодой до 40% — пешком вдоль набережной, без пробок и очередей.",
        photo: p("terraceHall"),
        venueId: "pech",
        metric: "Экономия 6 800 ₸",
      },
      {
        kicker: "ШАГ 02 · 18:15",
        title: "Начните с тёплой пиццы у реки в Pech",
        body: "По будням вторая неаполитанская пицца из дровяной печи идёт в подарок. Успейте на стол с видом на закат.",
        photo: p("pizza"),
        venueId: "pech",
        promoId: "pech-second",
        metric: "1 + 1 · 3 500 ₸/чел",
      },
      {
        kicker: "ШАГ 03 · 20:30",
        title: "Переместитесь на ретро-кино в Lumière",
        body: "Всего 6 минут пешком по набережной — вас уже ждут пледы, свечи и два коктейля в цене сета.",
        photo: p("screen"),
        venueId: "lumiere",
        promoId: "lumiere-date",
        metric: "6 мин пешком",
      },
    ],
  },
];

/**
 * Фото-текстурная стопка карт лояльности (вдохновлено Hostess Elite / Apple Wallet):
 * каждая карта со своим характером, фото-текстурой и живым балансом баллов (1 балл = 1 ₸).
 */
export const loyaltyCards: LoyaltyCard[] = [
  {
    id: "lc-panorama",
    venueId: "panorama-18",
    tier: "Platinum",
    points: 28400,
    cashbackPct: 12,
    visits: 19,
    photo: p("rooftop"),
    tint: "#1e1b4b",
    cardNo: "4821 · 9904",
  },
  {
    id: "lc-orangery",
    venueId: "orangery",
    tier: "Gold",
    points: 16250,
    cashbackPct: 10,
    visits: 14,
    photo: p("greenHall"),
    tint: "#064e3b",
    cardNo: "4821 · 3318",
  },
  {
    id: "lc-jazz",
    venueId: "jazz-room",
    tier: "Black",
    points: 34100,
    cashbackPct: 15,
    visits: 24,
    photo: p("jazz"),
    tint: "#451a03",
    cardNo: "4821 · 0042",
  },
  {
    id: "lc-sky",
    venueId: "sky-360",
    tier: "Platinum",
    points: 12900,
    cashbackPct: 12,
    visits: 11,
    photo: p("coupe"),
    tint: "#0c4a6e",
    cardNo: "4821 · 7710",
  },
  {
    id: "lc-khlebnaya",
    venueId: "khlebnaya",
    tier: "Gold",
    points: 4770,
    cashbackPct: 10,
    visits: 19,
    photo: p("bread"),
    tint: "#78350f",
    cardNo: "4821 · 5192",
  },
];

const TINTS = ["#1e1b4b", "#064e3b", "#451a03", "#0c4a6e", "#78350f", "#3f0d1c", "#1f2937"];

/**
 * Карта лояльности есть у каждого заведения: у постоянных мест — накопленная (выше),
 * у новых — стартовая Silver-карта с 0 баллов, на которую сразу применяются акции Hostess.
 */
export function loyaltyCardFor(venueId: string): LoyaltyCard {
  const known = loyaltyCards.find((c) => c.venueId === venueId);
  if (known) return known;
  const v = venueById[venueId];
  let h = 0;
  for (let i = 0; i < venueId.length; i++) h = (h * 31 + venueId.charCodeAt(i)) >>> 0;
  return {
    id: `lc-${venueId}`,
    venueId,
    tier: "Silver",
    points: 0,
    cashbackPct: 5,
    visits: 0,
    photo: v?.photos[0] ?? p("hall"),
    tint: TINTS[h % TINTS.length],
    cardNo: `4821 · ${String(1000 + (h % 8999)).padStart(4, "0")}`,
  };
}

/**
 * Живые 2-колоночные сторис друзей из заведений (мост с Hostess Elite Social):
 */
export const venueStories: VenueStoryPost[] = [
  {
    id: "vs-1",
    friendId: "f1",
    venueId: "orangery",
    promoId: "orangery-date",
    caption: "Свет в павильоне просто нереальный сегодня",
    ago: "14 мин",
    photo: p("greenHall"),
    likes: 34,
  },
  {
    id: "vs-2",
    friendId: "f4",
    venueId: "khlebnaya",
    caption: "Успела забрать вечерний бокс за 2 190 ₸ — ещё тёплые!",
    ago: "28 мин",
    photo: p("bread"),
    likes: 51,
  },
  {
    id: "vs-3",
    friendId: "f2",
    venueId: "sky-360",
    promoId: "sky-happy",
    caption: "Закат с 32 этажа и коктейли −40%, подтягивайтесь",
    ago: "42 мин",
    photo: p("coupe"),
    likes: 27,
  },
  {
    id: "vs-4",
    friendId: "f5",
    venueId: "jazz-room",
    promoId: "jazz-two",
    caption: "Квартет только начал, свободных мест почти нет",
    ago: "1 ч",
    photo: p("jazz"),
    likes: 19,
  },
];
