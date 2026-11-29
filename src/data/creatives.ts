/**
 * Креативы Hostess — шаблоны вёрстки, палитры и галерея-витрина «Тренды Hostess».
 * Бренды в галерее — собирательные примеры уровня Астаны (не реальные клиенты),
 * фото — Unsplash (свободная лицензия).
 */
import { photo as p } from "./images";

export type TemplateId =
  | "editorial"
  | "swiss"
  | "menu"
  | "fest"
  | "combo"
  | "happy"
  | "ticket"
  | "cover"
  | "countdown"
  | "film";

export type Format = "4:5" | "9:16" | "1:1";
export const FORMAT_LABEL: Record<Format, string> = { "4:5": "Пост 4:5", "9:16": "Сторис 9:16", "1:1": "Квадрат 1:1" };
export const FORMAT_RATIO: Record<Format, string> = { "4:5": "4 / 5", "9:16": "9 / 16", "1:1": "1 / 1" };

export type PaletteId = "noir" | "cream" | "tomato" | "forest" | "cobalt" | "blush" | "lime" | "sand";
export const PALETTES: Record<PaletteId, { bg: string; ink: string; accent: string; soft: string; name: string }> = {
  noir: { bg: "#0f0f10", ink: "#f5f1e8", accent: "#e5b95c", soft: "#1d1d20", name: "Ночь" },
  cream: { bg: "#f3ece0", ink: "#1b1a17", accent: "#c2410c", soft: "#e8dfcf", name: "Крем" },
  tomato: { bg: "#c8371f", ink: "#fff4e6", accent: "#ffd7a8", soft: "#a92c17", name: "Томат" },
  forest: { bg: "#1e3a2f", ink: "#f1ede2", accent: "#c9e265", soft: "#284a3c", name: "Хвоя" },
  cobalt: { bg: "#2747c9", ink: "#ffffff", accent: "#ffd84d", soft: "#1f3aa6", name: "Кобальт" },
  blush: { bg: "#f4d9d0", ink: "#3b1f1a", accent: "#b4483b", soft: "#ecc8bc", name: "Пудра" },
  lime: { bg: "#e6f36b", ink: "#111111", accent: "#111111", soft: "#d6e35a", name: "Лайм" },
  sand: { bg: "#d9c3a0", ink: "#22190f", accent: "#7a3b16", soft: "#cdb38d", name: "Степь" },
};

export type CreativeSpec = {
  template: TemplateId;
  format: Format;
  palette: PaletteId;
  photo: string;
  brand: string;
  headline: string;
  sub: string;
  badge?: string;
  meta?: string;
  items?: { name: string; price: string }[];
};

export const TEMPLATES: { id: TemplateId; name: string; best: string; formats: Format[] }[] = [
  { id: "editorial", name: "Журнал", best: "Атмосфера, новое меню", formats: ["4:5", "9:16", "1:1"] },
  { id: "swiss", name: "Швейцарка", best: "Скидки и цифры", formats: ["4:5", "1:1", "9:16"] },
  { id: "menu", name: "Меню-карта", best: "Сеты, ланчи, прайс", formats: ["4:5", "9:16"] },
  { id: "fest", name: "Фест", best: "Ивенты, концерты, вечеринки", formats: ["4:5", "9:16"] },
  { id: "combo", name: "Комбо 1+1", best: "Механики на двоих", formats: ["4:5", "1:1", "9:16"] },
  { id: "happy", name: "Часы", best: "Happy hour, тихие окна", formats: ["4:5", "9:16", "1:1"] },
  { id: "ticket", name: "Билет", best: "Сертификаты, дропы, ваучеры", formats: ["4:5", "1:1"] },
  { id: "cover", name: "Обложка", best: "Сезонные запуски", formats: ["4:5", "9:16"] },
  { id: "countdown", name: "Отсчёт", best: "Сторис с дедлайном", formats: ["9:16", "4:5"] },
  { id: "film", name: "Плёнка", best: "Живые моменты, UGC", formats: ["4:5", "1:1"] },
];

export type GalleryTag = "viral" | "new" | "fest" | "gastro" | "bar" | "beauty" | "auto" | "retail";
export const GALLERY_TAGS: { id: GalleryTag | "all"; label: string }[] = [
  { id: "all", label: "Все" },
  { id: "viral", label: "Вирусится сейчас" },
  { id: "new", label: "Новинки недели" },
  { id: "fest", label: "Фесты и ивенты" },
  { id: "gastro", label: "Гастро" },
  { id: "bar", label: "Бары" },
  { id: "beauty", label: "Бьюти" },
  { id: "auto", label: "Авто" },
  { id: "retail", label: "Ритейл" },
];

export type GalleryItem = {
  id: string;
  spec: CreativeSpec;
  tags: GalleryTag[];
  uses: number;
  credits: number;
  popular?: boolean;
  result: string;
  author: string;
};

export const gallery: GalleryItem[] = [
  {
    id: "g1",
    spec: { template: "fest", format: "9:16", palette: "noir", photo: p("concert"), brand: "Tundyk Hall", headline: "Зимний фест", sub: "6 сцен · фуд-корт · глинтвейн", badge: "13.12", meta: "Expo · 16:00–02:00", items: [{ name: "Steppe Wolves", price: "22:00" }, { name: "Ainur Live", price: "00:30" }, { name: "DJ Ayan", price: "02:00" }] },
    tags: ["viral", "fest"], uses: 36700, credits: 150, popular: true, result: "Sold out за 3 дня · 4 200 билетов", author: "Tundyk Hall",
  },
  {
    id: "g2",
    spec: { template: "swiss", format: "4:5", palette: "tomato", photo: p("pizzaTop"), brand: "Forno Nomad", headline: "Пицца вторника", sub: "Любая 30 см · с 15 до 18", badge: "−40%", meta: "Мәңгілік Ел, 24" },
    tags: ["viral", "gastro"], uses: 24200, credits: 100, popular: true, result: "+62% загрузки во вторник", author: "Forno Nomad",
  },
  {
    id: "g3",
    spec: { template: "editorial", format: "4:5", palette: "cream", photo: p("brunchTable"), brand: "Saksaul Bistro", headline: "Бранчи вернулись", sub: "Каждые сб и вс · 10:00–15:00", badge: "Новое" },
    tags: ["new", "gastro"], uses: 11200, credits: 100, result: "+28% гостей в выходные", author: "Saksaul Bistro",
  },
  {
    id: "g4",
    spec: { template: "happy", format: "4:5", palette: "forest", photo: p("cocktailsTrio"), brand: "Kök Bar", headline: "Счастливые часы", sub: "Коктейли из авторской карты", badge: "1+1", meta: "17:00—19:00" },
    tags: ["bar", "viral"], uses: 9700, credits: 100, result: "Средний чек +18% после 19:00", author: "Kök Bar",
  },
  {
    id: "g5",
    spec: { template: "menu", format: "4:5", palette: "sand", photo: p("plates"), brand: "Dastarkhan House", headline: "Бизнес-ланч", sub: "Пн–Пт до 15:00", badge: "3 900 ₸", items: [{ name: "Суп дня", price: "—" }, { name: "Бешбармак мини", price: "—" }, { name: "Салат из сезонных овощей", price: "—" }, { name: "Морс или чай", price: "—" }] },
    tags: ["gastro"], uses: 8400, credits: 80, result: "410 ланчей в месяц", author: "Dastarkhan House",
  },
  {
    id: "g6",
    spec: { template: "cover", format: "4:5", palette: "noir", photo: p("cocktailDark"), brand: "NOMAD", headline: "Зимняя карта", sub: "12 новых коктейлей на степных травах", badge: "№ 07", meta: "Декабрь 2026" },
    tags: ["bar", "new"], uses: 7300, credits: 120, popular: true, result: "18 000 охват в Reels", author: "Nomad Cocktail Bar",
  },
  {
    id: "g7",
    spec: { template: "ticket", format: "4:5", palette: "blush", photo: p("spaPool"), brand: "Aq Spa", headline: "Сертификат на двоих", sub: "SPA-ритуал 2 часа + чай", badge: "38 000 ₸", meta: "Действует до 31.03" },
    tags: ["beauty", "new"], uses: 6100, credits: 80, result: "214 сертификатов к Новому году", author: "Aq Spa",
  },
  {
    id: "g8",
    spec: { template: "countdown", format: "9:16", palette: "cobalt", photo: p("detailing"), brand: "Shine Lab", headline: "Керамика −30%", sub: "Только 20 машин до конца месяца", badge: "−30%", meta: "02:14:36" },
    tags: ["auto", "viral"], uses: 5400, credits: 100, result: "20 из 20 записей за 5 дней", author: "Shine Lab Detailing",
  },
  {
    id: "g9",
    spec: { template: "combo", format: "4:5", palette: "lime", photo: p("burger"), brand: "Smash Street", headline: "Бургер + бургер", sub: "Второй в подарок по четвергам", badge: "1+1" },
    tags: ["viral", "gastro"], uses: 18900, credits: 80, popular: true, result: "+71% новых гостей", author: "Smash Street",
  },
  {
    id: "g10",
    spec: { template: "film", format: "4:5", palette: "cream", photo: p("cafeNight"), brand: "Relax Coffee", headline: "Открыты до 02:00", sub: "Для тех, кто не спит в столице", badge: "NEW" },
    tags: ["new"], uses: 4300, credits: 60, result: "Ночная выручка +34%", author: "Relax Coffee",
  },
  {
    id: "g11",
    spec: { template: "editorial", format: "9:16", palette: "noir", photo: p("makeup"), brand: "Studio Ainur", headline: "Вечерний образ", sub: "Макияж + укладка к корпоративу", badge: "−20%", meta: "Запись в Hostess" },
    tags: ["beauty", "viral"], uses: 12800, credits: 100, result: "Запись закрыта до 28.12", author: "Studio Ainur",
  },
  {
    id: "g12",
    spec: { template: "swiss", format: "1:1", palette: "cobalt", photo: p("clothes2"), brand: "QAZAQ STREET", headline: "Black Friday", sub: "Вся зимняя коллекция", badge: "−50%", meta: "27–30 ноября" },
    tags: ["retail", "viral"], uses: 21300, credits: 100, result: "Выручка ×3,4 за выходные", author: "Qazaq Street",
  },
  {
    id: "g13",
    spec: { template: "fest", format: "4:5", palette: "tomato", photo: p("festLights"), brand: "Baiterek Live", headline: "Наурыз Fest", sub: "Кочевой фуд-корт и живая музыка", badge: "21.03", meta: "Площадь у Байтерека", items: [{ name: "Ulytau", price: "18:00" }, { name: "Dombra Party", price: "20:00" }] },
    tags: ["fest"], uses: 15600, credits: 150, result: "12 000 гостей за день", author: "Baiterek Live",
  },
  {
    id: "g14",
    spec: { template: "happy", format: "9:16", palette: "blush", photo: p("cupcakes"), brand: "Mon Petit", headline: "Сладкий вечер", sub: "Десерты к закрытию", badge: "−50%", meta: "20:00—22:00" },
    tags: ["gastro", "new"], uses: 3900, credits: 60, result: "0 списаний десертов в ноябре", author: "Mon Petit Bakery",
  },
  {
    id: "g15",
    spec: { template: "menu", format: "9:16", palette: "noir", photo: p("steakFries"), brand: "Grill Steppe", headline: "Стейк-ночь", sub: "Каждую пятницу", badge: "−25%", items: [{ name: "Рибай 300 г", price: "9 700 ₸" }, { name: "Стриплойн 300 г", price: "8 900 ₸" }, { name: "Томагавк на двоих", price: "24 900 ₸" }] },
    tags: ["gastro", "viral"], uses: 13400, credits: 100, result: "Пятница +44% к выручке", author: "Grill Steppe",
  },
  {
    id: "g16",
    spec: { template: "cover", format: "9:16", palette: "forest", photo: p("partyGuy"), brand: "PULSE", headline: "Новый год 2027", sub: "Ночь на 4 этажах · 3 DJ · шампанское", badge: "31.12", meta: "Предпродажа −30%" },
    tags: ["fest", "bar", "new"], uses: 9800, credits: 150, popular: true, result: "820 билетов в предпродаже", author: "Pulse Club",
  },
  {
    id: "g17",
    spec: { template: "ticket", format: "1:1", palette: "lime", photo: p("gaming"), brand: "Respawn", headline: "Ночной марафон", sub: "22:00–08:00 · VIP-зал", badge: "4 900 ₸", meta: "Пятница и суббота" },
    tags: ["new"], uses: 2700, credits: 60, result: "Ночная загрузка 92%", author: "Respawn Cyber Club",
  },
  {
    id: "g18",
    spec: { template: "film", format: "4:5", palette: "sand", photo: p("pancakes"), brand: "Ozen Breakfast", headline: "Завтраки весь день", sub: "Панкейки, сырники, шакшука", badge: "до 23:00" },
    tags: ["gastro"], uses: 6900, credits: 60, result: "+22% выручки после 17:00", author: "Ozen Breakfast",
  },
  {
    id: "g19",
    spec: { template: "combo", format: "9:16", palette: "noir", photo: p("barber"), brand: "Barber Batyr", headline: "Отец + сын", sub: "Две стрижки по цене одной", badge: "1+1" },
    tags: ["beauty"], uses: 4800, credits: 80, result: "+38% записей в будни", author: "Barber Batyr",
  },
  {
    id: "g20",
    spec: { template: "countdown", format: "9:16", palette: "noir", photo: p("clubCrowd"), brand: "Sky Bar 33", headline: "Last call", sub: "Столы у окна на 31.12 — осталось 6", badge: "6", meta: "04:11:52" },
    tags: ["bar", "fest", "viral"], uses: 11900, credits: 100, result: "Все столы проданы за 2 дня", author: "Sky Bar 33",
  },
];

/* Тексты для «Сгенерировать ИИ» — по механике */
export const AI_COPY: Record<string, { headline: string; sub: string }[]> = {
  combo: [
    { headline: "Вкус на двоих", sub: "Комбо дня по цене одного" },
    { headline: "Берите в паре", sub: "Хит меню + тот, кого вы ещё не пробовали" },
    { headline: "Идеальная пара", sub: "Сет, который мы собрали сами" },
  ],
  slot: [
    { headline: "Тихий час — громкая выгода", sub: "Только в будни, только в это окно" },
    { headline: "Ваш стол уже ждёт", sub: "Приходите, пока в городе спокойно" },
    { headline: "Пока все на работе", sub: "Скидка на всё меню в тихие часы" },
  ],
  season: [
    { headline: "Корпоратив под ключ", sub: "От 10 до 40 гостей · меню, декор, музыка" },
    { headline: "Год закрываем красиво", sub: "Банкет-сеты и подарочные сертификаты" },
    { headline: "Новый год с нами", sub: "Бронь столов на декабрь открыта" },
  ],
  price: [
    { headline: "Хит сезона", sub: "То, что заказывает весь город" },
    { headline: "Все уже попробовали", sub: "А вы?" },
  ],
  default: [
    { headline: "Вечер, который запомнится", sub: "Специальное предложение недели" },
    { headline: "Только в Hostess", sub: "Покажите экран — получите выгоду" },
  ],
};
