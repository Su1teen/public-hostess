import { photo as p } from "./images";
import type { CategoryId, District, Friend, LngLat, Mood, PromoKind } from "./types";

/**
 * Аккуратные районы Астаны — чистые, не залезающие друг на друга зоны,
 * с разведёнными координатами подписей (как в Авиасейлс «Ары-бері»).
 */
export const districts: District[] = [
  {
    id: "old",
    name: "Старый город",
    vibe: "Душевно и местные",
    description: "Правый берег: живая музыка, гриль, джаз и честные бизнес-ланчи.",
    color: "#F59E56",
    center: { lng: 71.4485, lat: 51.1705 },
    labelAt: { lng: 71.452, lat: 51.172 },
    shape: [
      [71.425, 51.178],
      [71.466, 51.181],
      [71.474, 51.164],
      [71.458, 51.158],
      [71.430, 51.162],
      [71.425, 51.178],
    ],
    photo: p("jazz"),
  },
  {
    id: "embankment",
    name: "Набережная",
    vibe: "Прогулки у воды",
    description: "Есиль, террасы, вино и кино под пледом. Лучше всего — на закате.",
    color: "#38B6C9",
    center: { lng: 71.4355, lat: 51.1445 },
    labelAt: { lng: 71.448, lat: 51.148 },
    shape: [
      [71.418, 51.149],
      [71.456, 51.151],
      [71.458, 51.141],
      [71.420, 51.139],
      [71.418, 51.149],
    ],
    photo: p("terraceHall"),
  },
  {
    id: "shopping",
    name: "Хан Шатыр",
    vibe: "Семьи и пекарни",
    description: "Хан Шатыр и окрестности: ТРЦ, свежая выпечка и места, где рады детям.",
    color: "#EBB746",
    center: { lng: 71.4015, lat: 51.1335 },
    labelAt: { lng: 71.391, lat: 51.136 },
    shape: [
      [71.389, 51.140],
      [71.412, 51.139],
      [71.413, 51.126],
      [71.390, 51.127],
      [71.389, 51.140],
    ],
    photo: p("bread"),
  },
  {
    id: "center",
    name: "Деловой центр",
    vibe: "Стекло и закаты",
    description: "Бәйтерек, небоскрёбы и рестораны на высоте. Днём — ланчи, вечером — руфтопы.",
    color: "#5B8BF5",
    center: { lng: 71.4318, lat: 51.1245 },
    labelAt: { lng: 71.445, lat: 51.124 },
    shape: [
      [71.418, 51.133],
      [71.451, 51.132],
      [71.452, 51.116],
      [71.420, 51.116],
      [71.418, 51.133],
    ],
    photo: p("rooftop"),
  },
  {
    id: "botanic",
    name: "Ботанический",
    vibe: "Тихо и зелено",
    description: "Ботанический сад и светлые кафе: стекло, деревья, завтраки и тишина.",
    color: "#59B879",
    center: { lng: 71.4172, lat: 51.1112 },
    labelAt: { lng: 71.398, lat: 51.111 },
    shape: [
      [71.404, 51.116],
      [71.428, 51.115],
      [71.427, 51.104],
      [71.405, 51.105],
      [71.404, 51.116],
    ],
    photo: p("greenHall"),
  },
  {
    id: "expo",
    name: "EXPO и движ",
    vibe: "Вечер до утра",
    description: "Район EXPO и Мәңгілік Ел: караоке, лаунжи и стритфуд до 2 ночи.",
    color: "#E86F8F",
    center: { lng: 71.4165, lat: 51.0935 },
    labelAt: { lng: 71.426, lat: 51.091 },
    shape: [
      [71.402, 51.101],
      [71.432, 51.100],
      [71.431, 51.084],
      [71.403, 51.085],
      [71.402, 51.101],
    ],
    photo: p("neon"),
  },
];

export const districtById = Object.fromEntries(districts.map((x) => [x.id, x])) as Record<string, District>;

export const categories: { id: CategoryId; label: string; photo: string }[] = [
  { id: "food", label: "Рестораны", photo: p("fineDining") },
  { id: "bar", label: "Бары", photo: p("cocktailBar") },
  { id: "coffee", label: "Кофе", photo: p("coffee") },
  { id: "clothes", label: "Одежда", photo: p("clothes") },
  { id: "tech", label: "Техника", photo: p("techStore") },
  { id: "auto", label: "Автомойки", photo: p("detailing") },
  { id: "gaming", label: "Комп. клубы", photo: p("gaming") },
  { id: "spa", label: "Спа и бьюти", photo: p("spa") },
  { id: "fun", label: "Досуг", photo: p("neon") },
];

export const categoryById = Object.fromEntries(categories.map((x) => [x.id, x])) as Record<
  CategoryId,
  (typeof categories)[number]
>;

/** Круглые мини-фото для чипов настроений вместо мультяшных эмодзи. */
export const moodMeta: Record<Mood, { label: string; photo: string }> = {
  date: { label: "Свидание", photo: p("wineToast") },
  friends: { label: "С друзьями", photo: p("fireChef") },
  family: { label: "С семьёй", photo: p("pizza") },
  business: { label: "Деловая встреча", photo: p("fineDining") },
  party: { label: "Вечеринка", photo: p("party") },
  view: { label: "С видом", photo: p("rooftop") },
  quiet: { label: "Тихо", photo: p("greenHall") },
  budget: { label: "До 5 000 ₸", photo: p("dumplings") },
  breakfast: { label: "Завтрак", photo: p("coffeeCookies") },
  music: { label: "Живая музыка", photo: p("jazz") },
  terrace: { label: "Терраса", photo: p("terraceHall") },
  late: { label: "Допоздна", photo: p("cocktailPour") },
};

export const kindLabel: Record<PromoKind, string> = {
  discount: "Скидка",
  oneplusone: "1+1",
  set: "Сет",
  gift: "Подарок",
  happyhour: "Happy hour",
  event: "Событие",
  lunch: "Бизнес-ланч",
};

/** Тематические подборки для ленты. */
export const collections: { id: string; title: string; subtitle: string; kicker: string; moods: Mood[]; maxPrice?: number }[] = [
  { id: "date-15", kicker: "Романтика", title: "Свидание до 15 000 ₸", subtitle: "Красиво, тихо, на двоих", moods: ["date"], maxPrice: 7500 },
  { id: "views", kicker: "Панорамы", title: "С видом на город", subtitle: "Руфтопы и закаты над Есилем", moods: ["view"] },
  { id: "cheap-friends", kicker: "Компания", title: "С друзьями до 5 000 ₸", subtitle: "Щедрые сеты и честный чек", moods: ["friends"], maxPrice: 5000 },
  { id: "night", kicker: "После полуночи", title: "Когда не хочется домой", subtitle: "Бары, лаунжи и караоке до утра", moods: ["late"] },
  { id: "morning", kicker: "Утро в городе", title: "Завтраки и кофе", subtitle: "Свежая выпечка и спешелти со скидкой", moods: ["breakfast"] },
];

export const ME = { name: "Айгерим", avatar: p("p2") };

export const friends: Friend[] = [
  {
    id: "f1",
    name: "Дана",
    gender: "f",
    avatar: p("p1"),
    savedPromoIds: ["orangery-date", "sky-happy", "jazz-two"],
    online: true,
    venueId: "orangery",
    status: "На закатном сете в Оранжерее",
    coords: { lng: 71.4144, lat: 51.1106 },
    updatedMinAgo: 4,
  },
  {
    id: "f2",
    name: "Арман",
    gender: "m",
    avatar: p("p3"),
    savedPromoIds: ["saray-company", "wings-match", "neon-vip"],
    online: true,
    venueId: "sky-360",
    status: "Ждёт компанию на Happy Hour",
    coords: { lng: 71.4309, lat: 51.1258 },
    updatedMinAgo: 9,
  },
  {
    id: "f3",
    name: "Тимур",
    gender: "m",
    avatar: p("p4"),
    savedPromoIds: ["prime-lunch", "bao-late"],
    online: true,
    venueId: "pech",
    status: "Берёт вторую пиццу в подарок",
    coords: { lng: 71.4259, lat: 51.1436 },
    updatedMinAgo: 12,
  },
  {
    id: "f4",
    name: "Алина",
    gender: "f",
    avatar: p("p8"),
    savedPromoIds: ["lumiere-date", "pech-second", "khleb-evening"],
    online: true,
    venueId: "khlebnaya",
    status: "Поймала вечерний бокс −65%",
    coords: { lng: 71.3999, lat: 51.1365 },
    updatedMinAgo: 2,
  },
  {
    id: "f5",
    name: "Ерлан",
    gender: "m",
    avatar: p("p6"),
    savedPromoIds: ["kaiten-wednesday", "oblako-ps"],
    online: true,
    venueId: "jazz-room",
    status: "Слушает живой саксофон",
    coords: { lng: 71.4436, lat: 51.1748 },
    updatedMinAgo: 18,
  },
  {
    id: "f6",
    name: "Мадина",
    gender: "f",
    avatar: p("p8"),
    savedPromoIds: ["orangery-brunch", "mint-morning"],
    online: false,
    venueId: "mint-coffee",
    status: "Была утром на кофе",
    coords: { lng: 71.4265, lat: 51.1295 },
    updatedMinAgo: 65,
  },
];

export const USER_LOCATION: LngLat = { lng: 71.4232, lat: 51.1226 };
export const CITY_CENTER: LngLat = { lng: 71.4302, lat: 51.1335 };
