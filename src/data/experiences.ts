import { photo as p } from "./images";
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
    pickupWindow: "Сегодня · 20:00 – 21:00",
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
    pickupWindow: "Сегодня · 21:00 – 22:00",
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
    pickupWindow: "Сегодня · 20:30 – 21:45",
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
    pickupWindow: "Сегодня · 20:30 – 21:30",
    closesAtHour: 22,
    photo: p("bowl"),
    accent: "#15803d",
  },
  {
    id: "drop-forno",
    venueId: "forno",
    title: "Дровяная пицца + фокачча",
    contentsHint: "Свежая Маргарита из печи, тёплая фокачча и оливковое масло",
    dietaryTag: "Италия · вегетарианское",
    originalPrice: 7200,
    dropPrice: 2790,
    totalBoxes: 5,
    leftBoxes: 3,
    pickupWindow: "Сегодня · 21:30 – 22:45",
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
 * Бутиковая афиша событий (Hostess Elite × DICE × Sxodim):
 * Всегда открывается на ближайшем активном дне — никаких пустых заглушек.
 */
export const cityEvents: CityEvent[] = [
  {
    id: "ev-wine",
    venueId: "tapas-vino",
    dayKey: "today",
    dayLabel: "Сегодня",
    dateNum: "29 ноя",
    time: "20:00",
    title: "Дегустация вин Бургундии",
    subtitle: "5 редких позиций с сомелье и тапас-сетом при свечах",
    category: "Дегустация",
    price: 18500,
    kaspi004: true,
    spotsLeft: 4,
    photo: p("wineToast"),
    accent: "#9f1239",
    friendIds: ["f1", "f4"],
  },
  {
    id: "ev-jazz",
    venueId: "jazz-room",
    dayKey: "today",
    dayLabel: "Сегодня",
    dateNum: "29 ноя",
    time: "21:30",
    title: "Midnight Quartet · Живой джаз",
    subtitle: "Камерный сет на 40 мест + авторский аперитив в билете",
    category: "Музыка",
    price: 9500,
    spotsLeft: 6,
    photo: p("jazz"),
    accent: "#b45309",
    friendIds: ["f5", "f2"],
  },
  {
    id: "ev-cinema",
    venueId: "lumiere",
    dayKey: "tomorrow",
    dayLabel: "Завтра",
    dateNum: "30 ноя",
    time: "20:30",
    title: "Ретро-показ «В настроении любить»",
    subtitle: "Пледы, большой экран и 2 коктейля по мотивам фильма",
    category: "Киноужин",
    price: 7800,
    spotsLeft: 9,
    photo: p("screen"),
    accent: "#0284c7",
    friendIds: ["f1", "f3"],
  },
  {
    id: "ev-sunset",
    venueId: "sky-360",
    dayKey: "tomorrow",
    dayLabel: "Завтра",
    dateNum: "30 ноя",
    time: "19:00",
    title: "Vinyl Sunset на 32 этаже",
    subtitle: "Виниловый сет на закате и безлимитные закуски первый час",
    category: "Вечеринка",
    price: 12000,
    kaspi004: true,
    spotsLeft: 5,
    photo: p("coupe"),
    accent: "#2754d4",
    friendIds: ["f2"],
  },
  {
    id: "ev-chef",
    venueId: "panorama-18",
    dayKey: "fri",
    dayLabel: "Пятница",
    dateNum: "4 дек",
    time: "19:30",
    title: "Закрытый ужин от шефа · 6 курсов",
    subtitle: "Сезонные продукты Казахстана в авторской подаче",
    category: "Гастроужин",
    price: 26000,
    kaspi004: true,
    spotsLeft: 3,
    photo: p("fineDining"),
    accent: "#7c3aed",
    friendIds: ["f1", "f6"],
  },
];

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
        venueId: "forno",
        metric: "Экономия 6 800 ₸",
      },
      {
        kicker: "ШАГ 02 · 18:15",
        title: "Начните с тёплой пиццы у реки в Forno",
        body: "По будням вторая неаполитанская пицца из дровяной печи идёт в подарок. Успейте на стол с видом на закат.",
        photo: p("pizza"),
        venueId: "forno",
        promoId: "forno-second",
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
