export type LngLat = { lng: number; lat: number };

export type CategoryId = "food" | "bar" | "coffee" | "karaoke" | "lounge" | "fun";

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
};
