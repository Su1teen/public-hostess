export type LngLat = { lng: number; lat: number };

export type CategoryId = "food" | "bar" | "coffee" | "clothes" | "tech" | "auto" | "gaming" | "spa" | "fun";

export type Mood =
  | "date"
  | "friends"
  | "family"
  | "business"
  | "party"
  | "view"
  | "quiet"
  | "budget"
  | "breakfast"
  | "music"
  | "terrace"
  | "late";

export type CtaKind = "instagram" | "site" | "app" | "phone" | "2gis";

export type Cta = { kind: CtaKind; label: string; url: string };

export type MenuItem = {
  name: string;
  price: number;
  desc?: string;
  /** Фото товара (для каталога одежды и премиальных позиций) */
  photo?: string;
  /** Старая цена при скидке */
  oldPrice?: number;
  /** Размеры / варианты (например S, M, L или 40–44) */
  sizes?: string[];
  /** Короткий бейдж (например «Хит», «−20%», «Новинка») */
  tag?: string;
};

export type MenuSection = {
  title: string;
  items: MenuItem[];
};

export type Venue = {
  id: string;
  name: string;
  category: CategoryId;
  cuisine: string;
  districtId: string;
  address: string;
  coords: LngLat;
  avgCheck: number;
  rating: number;
  reviews: number;
  hours: string;
  photos: string[];
  moods: Mood[];
  about: string;
  why: string;
  features: string[];
  followers: number;
  socials: Cta[];
  accent: string;
  /** Домен сайта для реального логотипа (favicon/logo) */
  logoDomain?: string;
  /** Ссылка на меню (KamiQR, Wolt, сайт) */
  menuUrl?: string;
  /** Позиции реального меню / прайса с ценами в ₸ */
  menu?: MenuSection[];
  /** Ключевые данные ресторана: ланч, залы, банкеты, сервисы */
  dining?: Dining;
};

export type Dining = {
  lunch?: { price: number; hours: string; days: string };
  halls: { name: string; seats: number }[];
  banquetUpTo?: number;
  deposit?: number;
  waitMin: number;
  services: string[];
  chefPick?: string;
};

export type PromoKind = "discount" | "oneplusone" | "set" | "gift" | "happyhour" | "event" | "lunch";

export type Promo = {
  id: string;
  venueId: string;
  kind: PromoKind;
  title: string;
  subtitle: string;
  badge: string;
  discount?: number;
  /** Ориентировочная цена на 1 человека с учётом акции, ₸. */
  pricePerPerson: number;
  oldPrice?: number;
  schedule: string;
  /** Часы действия сегодня [с, до), 24h. Нет — весь день. */
  hours?: [number, number];
  validUntil: string;
  /** Дата публикации акции (ISO YYYY-MM-DD): свежие выше в ленте, старые показываются реже. */
  publishedAt?: string;
  photo: string;
  moods: Mood[];
  conditions: string[];
  cta: Cta;
  saves: number;
  hot?: boolean;
};

export type District = {
  id: string;
  name: string;
  vibe: string;
  description: string;
  color: string;
  center: LngLat;
  /** Точка для чистой подписи на карте (разведены без наложений) */
  labelAt: LngLat;
  /** Полигон [lng, lat][] */
  shape: [number, number][];
  photo: string;
};

export type Friend = {
  id: string;
  name: string;
  gender: "m" | "f";
  avatar: string;
  savedPromoIds: string[];
  online?: boolean;
  venueId?: string;
  status?: string;
  coords?: LngLat;
  updatedMinAgo?: number;
};

export type EveningDrop = {
  id: string;
  venueId: string;
  title: string;
  contentsHint: string;
  dietaryTag: string;
  originalPrice: number;
  dropPrice: number;
  totalBoxes: number;
  leftBoxes: number;
  pickupWindow: string;
  closesAtHour: number;
  photo: string;
  accent: string;
};

export type TimeSlot = {
  time: string;
  discount: number;
  seatsLeft: number;
};

export type TimeYieldOffer = {
  id: string;
  venueId: string;
  promoId: string;
  title: string;
  subtitle: string;
  basePrice: number;
  photo: string;
  slots: TimeSlot[];
};

export type CityEvent = {
  id: string;
  venueId: string;
  venueName?: string;
  url?: string;
  dayKey: string;
  dayLabel: string;
  dateNum: string;
  time: string;
  title: string;
  subtitle: string;
  category: string;
  price: number;
  kaspi004?: boolean;
  spotsLeft: number;
  photo: string;
  accent: string;
  friendIds: string[];
};

export type NativeStorySlide = {
  kicker: string;
  title: string;
  body: string;
  photo: string;
  venueId?: string;
  promoId?: string;
  metric?: string;
};

export type NativeStory = {
  id: string;
  sponsor: string;
  tag: string;
  accent: string;
  slides: NativeStorySlide[];
};

export type LoyaltyCard = {
  id: string;
  venueId: string;
  tier: "Silver" | "Gold" | "Platinum" | "Black";
  points: number;
  cashbackPct: number;
  visits: number;
  photo: string;
  tint: string;
  cardNo: string;
};

export type VenueStoryPost = {
  id: string;
  friendId: string;
  venueId: string;
  promoId?: string;
  caption: string;
  ago: string;
  photo: string;
  likes: number;
};
