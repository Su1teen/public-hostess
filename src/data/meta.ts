import { photo as p } from "./images";
import type { CategoryId, District, Friend, LngLat, Mood, PromoKind } from "./types";

/** Органичный «блоб» вокруг центра: rx/ry в км, детерминированный шум. */
function blob(c: LngLat, rxKm: number, ryKm: number, seed: number, rot = 0): [number, number][] {
  const kmLng = 1 / (111.32 * Math.cos((c.lat * Math.PI) / 180));
  const kmLat = 1 / 110.57;
  const pts: [number, number][] = [];
  const n = 28;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const wobble =
      1 + 0.12 * Math.sin(a * 3 + seed) + 0.07 * Math.sin(a * 5 + seed * 2.3) + 0.04 * Math.cos(a * 7 + seed);
    const x = Math.cos(a) * rxKm * wobble;
    const y = Math.sin(a) * ryKm * wobble;
    const xr = x * Math.cos(rot) - y * Math.sin(rot);
    const yr = x * Math.sin(rot) + y * Math.cos(rot);
    pts.push([c.lng + xr * kmLng, c.lat + yr * kmLat]);
  }
  pts.push(pts[0]);
  return pts;
}

const d = (x: Omit<District, "shape">, rx: number, ry: number, seed: number, rot = 0): District => ({
  ...x,
  shape: blob(x.center, rx, ry, seed, rot),
});

export const districts: District[] = [
  d(
    {
      id: "center",
      name: "Деловой центр",
      vibe: "Стекло и закаты",
      description: "Бәйтерек, министерства и рестораны на высоте. Днём — ланчи и встречи, вечером — руфтопы.",
      color: "#8b7cf6",
      center: { lng: 71.4318, lat: 51.1245 },
      photo: p("rooftop"),
    },
    1.55,
    0.95,
    1.2,
    0.15,
  ),
  d(
    {
      id: "expo",
      name: "Тусовки и движ",
      vibe: "Ночь до утра",
      description: "Район EXPO и Мәңгілік Ел: караоке, лаунжи и стритфуд до 2 ночи.",
      color: "#ff5a7a",
      center: { lng: 71.4165, lat: 51.0935 },
      photo: p("neon"),
    },
    1.25,
    0.95,
    2.7,
  ),
  d(
    {
      id: "shopping",
      name: "Шопинг и семьи",
      vibe: "Выходные с детьми",
      description: "Хан Шатыр и окрестности: ТРЦ, пекарни и места, где рады детям.",
      color: "#ffc531",
      center: { lng: 71.4015, lat: 51.1335 },
      photo: p("bread"),
    },
    0.85,
    0.75,
    0.4,
  ),
  d(
    {
      id: "embankment",
      name: "Набережная",
      vibe: "Прогулки у воды",
      description: "Есиль, террасы и кино под пледом. Лучше всего — на закате.",
      color: "#22c3c9",
      center: { lng: 71.4355, lat: 51.1445 },
      photo: p("terraceHall"),
    },
    1.6,
    0.42,
    3.3,
    0.05,
  ),
  d(
    {
      id: "old",
      name: "Старый город",
      vibe: "Душевно и местные",
      description: "Правый берег: живая музыка, гриль, джаз и честные бизнес-ланчи.",
      color: "#ff9a3d",
      center: { lng: 71.4485, lat: 51.1705 },
      photo: p("jazz"),
    },
    1.75,
    0.85,
    5.1,
    -0.1,
  ),
  d(
    {
      id: "botanic",
      name: "Тихо и зелено",
      vibe: "Выдохнуть",
      description: "Ботанический сад и спокойные кафе: стекло, деревья, завтраки.",
      color: "#4cc96a",
      center: { lng: 71.4172, lat: 51.1112 },
      photo: p("greenHall"),
    },
    0.85,
    0.55,
    4.4,
  ),
];

export const districtById = Object.fromEntries(districts.map((x) => [x.id, x])) as Record<string, District>;

/** Fluent 3D Emoji (Microsoft, MIT). */
export const emoji3d = (folder: string, file: string) =>
  `https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/${encodeURIComponent(folder)}/3D/${file}_3d.png`;

export const categories: { id: CategoryId; label: string; icon: string }[] = [
  { id: "food", label: "Рестораны", icon: emoji3d("Fork and knife with plate", "fork_and_knife_with_plate") },
  { id: "bar", label: "Бары", icon: emoji3d("Cocktail glass", "cocktail_glass") },
  { id: "coffee", label: "Кофе", icon: emoji3d("Hot beverage", "hot_beverage") },
  { id: "karaoke", label: "Караоке", icon: emoji3d("Microphone", "microphone") },
  { id: "lounge", label: "Лаунж", icon: emoji3d("Bubble tea", "bubble_tea") },
  { id: "fun", label: "Досуг", icon: emoji3d("Film projector", "film_projector") },
];

export const categoryById = Object.fromEntries(categories.map((x) => [x.id, x])) as Record<
  CategoryId,
  (typeof categories)[number]
>;

export const moodMeta: Record<Mood, { label: string; icon: string }> = {
  date: { label: "Свидание", icon: emoji3d("Red heart", "red_heart") },
  friends: { label: "С друзьями", icon: emoji3d("Clinking beer mugs", "clinking_beer_mugs") },
  family: { label: "С семьёй", icon: emoji3d("House with garden", "house_with_garden") },
  business: { label: "Деловая встреча", icon: emoji3d("Briefcase", "briefcase") },
  party: { label: "Вечеринка", icon: emoji3d("Party popper", "party_popper") },
  view: { label: "С видом", icon: emoji3d("Cityscape at dusk", "cityscape_at_dusk") },
  quiet: { label: "Тихо", icon: emoji3d("Candle", "candle") },
  budget: { label: "Бюджетно", icon: emoji3d("Money bag", "money_bag") },
  breakfast: { label: "Завтрак", icon: emoji3d("Croissant", "croissant") },
  music: { label: "Живая музыка", icon: emoji3d("Saxophone", "saxophone") },
  terrace: { label: "Терраса", icon: emoji3d("Potted plant", "potted_plant") },
  late: { label: "Допоздна", icon: emoji3d("Crescent moon", "crescent_moon") },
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

/** Тематические подборки для ленты и карты. */
export const collections: { id: string; title: string; subtitle: string; icon: string; moods: Mood[]; maxPrice?: number }[] = [
  { id: "date-15", title: "Свидание до 15 000 ₸", subtitle: "Красиво, тихо, на двоих", icon: moodMeta.date.icon, moods: ["date"], maxPrice: 7500 },
  { id: "views", title: "С видом на город", subtitle: "Руфтопы и панорамы", icon: moodMeta.view.icon, moods: ["view"] },
  { id: "cheap-friends", title: "Компанией недорого", subtitle: "До 5 000 ₸ на человека", icon: moodMeta.friends.icon, moods: ["friends"], maxPrice: 5000 },
  { id: "night", title: "Когда не хочется домой", subtitle: "Работают после полуночи", icon: moodMeta.late.icon, moods: ["late"] },
  { id: "morning", title: "Лучшее утро", subtitle: "Завтраки и кофе со скидкой", icon: moodMeta.breakfast.icon, moods: ["breakfast"] },
];

export const ME = { name: "Айгерим", avatar: p("p2") };

export const friends: Friend[] = [
  { id: "f1", name: "Дана", avatar: p("p1"), savedPromoIds: ["orangery-date", "sky-happy", "jazz-two"] },
  { id: "f2", name: "Арман", avatar: p("p3"), savedPromoIds: ["saray-company", "wings-match", "neon-vip"] },
  { id: "f3", name: "Тимур", avatar: p("p4"), savedPromoIds: ["prime-lunch", "bao-late"] },
  { id: "f4", name: "Алина", avatar: p("p5"), savedPromoIds: ["lumiere-date", "forno-second", "khleb-evening"] },
  { id: "f5", name: "Ерлан", avatar: p("p6"), savedPromoIds: ["kaiten-wednesday", "oblako-ps"] },
  { id: "f6", name: "Мадина", avatar: p("p8"), savedPromoIds: ["orangery-brunch", "mint-morning"] },
];

export const USER_LOCATION: LngLat = { lng: 71.4232, lat: 51.1226 };
export const CITY_CENTER: LngLat = { lng: 71.4302, lat: 51.1335 };
