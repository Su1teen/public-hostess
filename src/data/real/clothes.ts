import { photo as p } from "../images";
import type { Cta, MenuItem, MenuSection, Promo, Venue } from "../types";

const ig = (handle: string): Cta => ({
  kind: "instagram",
  label: "Instagram",
  url: `https://www.instagram.com/${handle}/`,
});

const site = (url: string, label = "Сайт"): Cta => ({
  kind: "site",
  label,
  url,
});

const gis = (q: string): Cta => ({
  kind: "2gis",
  label: "2ГИС",
  url: `https://2gis.kz/astana/search/${encodeURIComponent(q)}`,
});

const rawClothesVenues: Venue[] = [
  {
    id: "qazaq-republic",
    name: "Qazaq Republic",
    category: "clothes",
    cuisine: "Казахстанский стритвир · базовый гардероб",
    districtId: "botanic",
    address: "пр. Ұлы Дала, 41/3, ЖК Panorama Park",
    coords: { lng: 71.4235, lat: 51.1065 },
    avgCheck: 24900,
    rating: 4.9,
    reviews: 1480,
    hours: "10:00–20:00",
    photos: [p("clothes"), p("clothes2"), p("loft")],
    moods: ["friends", "family", "quiet"],
    about:
      "Флагманский локальный бренд уличной одежды Казахстана: плотный хлопок, фирменный минимализм, оверсайз-худи, свитшоты и линейки Kunder и Collective.",
    why: "Главный стритвир Астаны с честным кроем и частыми сезонными дропами.",
    features: ["Локальный бренд", "Самовывоз онлайн", "Kaspi QR / Red", "Фирменная упаковка"],
    followers: 42500,
    logoDomain: "qazaqrepublic.com",
    menuUrl: "https://qazaqrepublic.com/",
    socials: [
      site("https://qazaqrepublic.com/", "qazaqrepublic.com"),
      ig("qazaq.republic"),
      gis("Qazaq Republic Улы Дала 41/3"),
    ],
    accent: "#1f6feb",
    menu: [
      {
        title: "Хиты и база",
        items: [
          { name: "Худи базовое", price: 24900, desc: "Плотный футер, оверсайз-крой" },
          { name: "Футболка Regular", price: 10900, desc: "100% хлопок, базовая линейка" },
          { name: "Свитшот Kunder", price: 21900, desc: "Сезонный принт и мягкий начёс" },
        ],
      },
      {
        title: "Аксессуары",
        items: [
          { name: "Кепка Qazaq Republic", price: 7900 },
          { name: "Шоппер плотный", price: 5900 },
        ],
      },
    ],
  },
  {
    id: "zara-mega",
    name: "Zara",
    category: "clothes",
    cuisine: "Масс-маркет · женская, мужская и детская мода",
    districtId: "expo",
    address: "пр. Кабанбай батыра, 62, ТРЦ MEGA Silk Way, 1 этаж",
    coords: { lng: 71.4072, lat: 51.0891 },
    avgCheck: 32000,
    rating: 4.8,
    reviews: 3120,
    hours: "10:00–22:00",
    photos: [p("clothes"), p("clothes2"), p("window")],
    moods: ["friends", "business", "family"],
    about:
      "Двухэтажный флагман Inditex в MEGA Silk Way: актуальные подиумные силуэты, верхняя одежда, деним, обувь, парфюмерия и детская линейка.",
    why: "Самый большой выбор актуальных трендов в городе и удобный заказ через приложение KZ.",
    features: ["Женский и мужской зал", "Zara Kids", "Возврат 30 дней", "Самовывоз из ТРЦ"],
    followers: 68400,
    logoDomain: "zara.com",
    menuUrl: "https://www.zara.com/kz/",
    socials: [
      site("https://www.zara.com/kz/", "zara.com/kz"),
      ig("zara"),
      gis("Zara MEGA Silk Way Астана"),
    ],
    accent: "#18181b",
    menu: [
      {
        title: "Женская и мужская коллекция",
        items: [
          { name: "Блейзер структурированный", price: 45900, desc: "Деловая и вечерняя линейка" },
          { name: "Джинсы Wide Leg / Straight", price: 25900, desc: "Базовый деним" },
          { name: "Пальто шерстяное Blend", price: 69900 },
        ],
      },
      {
        title: "База и парфюм",
        items: [
          { name: "Рубашка поплиновая", price: 19900 },
          { name: "Парфюмерная вода 90 мл", price: 14900 },
        ],
      },
    ],
  },
  {
    id: "massimo-dutti",
    name: "Massimo Dutti",
    category: "clothes",
    cuisine: "Премиальный кэжуал · деловой гардероб",
    districtId: "expo",
    address: "пр. Кабанбай батыра, 62, ТРЦ MEGA Silk Way, 1 этаж",
    coords: { lng: 71.4065, lat: 51.0885 },
    avgCheck: 65000,
    rating: 4.9,
    reviews: 940,
    hours: "10:00–22:00",
    photos: [p("clothes2"), p("clothes"), p("lounge")],
    moods: ["business", "quiet", "date"],
    about:
      "Элегантный европейский смарт-кэжуал из натуральных тканей: шерсть мериноса, кашемир, шёлк, кожаная обувь и аксессуары.",
    why: "Эталонная посадка пиджаков, тренчей и костюмов для деловых встреч.",
    features: ["Натуральные ткани", "Персональный подбор", "Обувь из кожи", "Онлайн-резерв"],
    followers: 24100,
    logoDomain: "massimodutti.com",
    menuUrl: "https://www.massimodutti.com/kz/",
    socials: [
      site("https://www.massimodutti.com/kz/", "massimodutti.com/kz"),
      ig("massimodutti"),
      gis("Massimo Dutti MEGA Silk Way Астана"),
    ],
    accent: "#4a3728",
    menu: [
      {
        title: "Классика и верхняя одежда",
        items: [
          { name: "Пиджак из смесовой шерсти", price: 89900 },
          { name: "Свитер 100% кашемир / меринос", price: 49900 },
          { name: "Тренч хлопковый классический", price: 95900 },
        ],
      },
      {
        title: "Обувь и брюки",
        items: [
          { name: "Брюки чинос / со стрелками", price: 39900 },
          { name: "Лоферы из натуральной кожи", price: 64900 },
        ],
      },
    ],
  },
  {
    id: "pull-and-bear",
    name: "Pull&Bear",
    category: "clothes",
    cuisine: "Молодёжный стритвир · деним",
    districtId: "expo",
    address: "пр. Кабанбай батыра, 62, ТРЦ MEGA Silk Way, 1 этаж",
    coords: { lng: 71.408, lat: 51.0894 },
    avgCheck: 21000,
    rating: 4.7,
    reviews: 1250,
    hours: "10:00–22:00",
    photos: [p("clothes"), p("sneakers"), p("people")],
    moods: ["friends", "budget", "party"],
    about:
      "Уличная молодёжная мода от Inditex: свободный деним, графические худи, бомберы, карго и актуальные силуэты кед.",
    why: "Демократичные цены на трендовый стритвир и частые капсульные коллаборации.",
    features: ["Деним-бар", "Молодёжный стритвир", "Обувь и сумки", "Приложение KZ"],
    followers: 28900,
    logoDomain: "pullandbear.com",
    menuUrl: "https://www.pullandbear.com/kz/",
    socials: [
      site("https://www.pullandbear.com/kz/", "pullandbear.com/kz"),
      ig("pullandbear"),
      gis("Pull&Bear MEGA Silk Way Астана"),
    ],
    accent: "#2d6cdf",
    menu: [
      {
        title: "Повседневный стритвир",
        items: [
          { name: "Худи оверсайз с принтом", price: 21900 },
          { name: "Джинсы Baggy / Skater", price: 23900 },
          { name: "Куртка-бомбер демисезонная", price: 32900 },
        ],
      },
      {
        title: "Футболки и кеды",
        items: [
          { name: "Футболка графическая", price: 9900 },
          { name: "Кеды массивные", price: 24900 },
        ],
      },
    ],
  },
  {
    id: "bershka-mega",
    name: "Bershka",
    category: "clothes",
    cuisine: "Молодёжный фешен · тренды",
    districtId: "expo",
    address: "пр. Кабанбай батыра, 62, ТРЦ MEGA Silk Way, 1 этаж",
    coords: { lng: 71.4058, lat: 51.0892 },
    avgCheck: 20500,
    rating: 4.7,
    reviews: 1410,
    hours: "10:00–22:00",
    photos: [p("clothes2"), p("neon"), p("people")],
    moods: ["friends", "party", "budget"],
    about:
      "Яркие трендовые коллекции для тех, кто следит за поп-культурой: кроп-топы, карго, кожаные куртки, обувь на платформе и аксессуары.",
    why: "Самые свежие микротренды и смелые образы для вечеринок по доступным ценам.",
    features: ["Трендовые капсулы", "Обувь и бижутерия", "Kaspi Pay", "Онлайн-заказ"],
    followers: 31200,
    logoDomain: "bershka.com",
    menuUrl: "https://www.bershka.com/kz/",
    socials: [
      site("https://www.bershka.com/kz/", "bershka.com/kz"),
      ig("bershka"),
      gis("Bershka MEGA Silk Way Астана"),
    ],
    accent: "#e11d48",
    menu: [
      {
        title: "Тренды сезона",
        items: [
          { name: "Брюки карго парашют", price: 22900 },
          { name: "Куртка из экокожи", price: 34900 },
          { name: "Кроп-топ трикотажный", price: 8900 },
        ],
      },
      {
        title: "Обувь и деним",
        items: [
          { name: "Джинсы Wide Leg", price: 21900 },
          { name: "Ботинки на массивной подошве", price: 29900 },
        ],
      },
    ],
  },
  {
    id: "stradivarius-mega",
    name: "Stradivarius",
    category: "clothes",
    cuisine: "Женская одежда · смарт-кэжуал",
    districtId: "expo",
    address: "пр. Кабанбай батыра, 62, ТРЦ MEGA Silk Way, 1 этаж",
    coords: { lng: 71.4076, lat: 51.0882 },
    avgCheck: 22000,
    rating: 4.8,
    reviews: 1180,
    hours: "10:00–22:00",
    photos: [p("clothes2"), p("window"), p("clothes")],
    moods: ["date", "friends", "budget"],
    about:
      "Женственный повседневный гардероб: платья, блузы, кардиганы, безупречно сидящий деним, сумки и сезонная обувь.",
    why: "Отличный баланс между романтичным кэжуалом и базовыми вещами на каждый день.",
    features: ["Широкая размерная сетка денима", "Сумки и ремни", "Сезонные распродажи"],
    followers: 27600,
    logoDomain: "stradivarius.com",
    menuUrl: "https://www.stradivarius.com/kz/",
    socials: [
      site("https://www.stradivarius.com/kz/", "stradivarius.com/kz"),
      ig("stradivarius"),
      gis("Stradivarius MEGA Silk Way Астана"),
    ],
    accent: "#be185d",
    menu: [
      {
        title: "Платья и верх",
        items: [
          { name: "Платье миди сатиновое", price: 24900 },
          { name: "Кардиган мягкой вязки", price: 18900 },
          { name: "Тренч короткий оверсайз", price: 37900 },
        ],
      },
      {
        title: "Деним и аксессуары",
        items: [
          { name: "Джинсы Mom Fit", price: 19900 },
          { name: "Сумка-багет повседневная", price: 13900 },
        ],
      },
    ],
  },
  {
    id: "oysho-mega",
    name: "Oysho",
    category: "clothes",
    cuisine: "Спортивная форма · бельё и одежда для дома",
    districtId: "expo",
    address: "пр. Кабанбай батыра, 62, ТРЦ MEGA Silk Way, 1 этаж",
    coords: { lng: 71.4061, lat: 51.088 },
    avgCheck: 26000,
    rating: 4.9,
    reviews: 730,
    hours: "10:00–22:00",
    photos: [p("fitness"), p("clothes2"), p("spa2")],
    moods: ["quiet", "date", "family"],
    about:
      "Бутик комфорта и спорта: технологичная форма для пилатеса, йоги и бега, уютный домашний трикотаж, пижамы из модала и пляжные капсулы.",
    why: "Лучшие легинсы и комплекты для пилатеса и домашнего отдыха.",
    features: ["Линия Oysho Sport", "Натуральный модал и хлопок", "Купальники круглый год"],
    followers: 19500,
    logoDomain: "oysho.com",
    menuUrl: "https://www.oysho.com/kz/",
    socials: [
      site("https://www.oysho.com/kz/", "oysho.com/kz"),
      ig("oysho"),
      gis("Oysho MEGA Silk Way Астана"),
    ],
    accent: "#0f766e",
    menu: [
      {
        title: "Спорт и пилатес",
        items: [
          { name: "Легинсы Compressive", price: 24900, desc: "Высокая посадка, поддерживающий эффект" },
          { name: "Топ спортивный бра", price: 16900 },
        ],
      },
      {
        title: "Дом и отдых",
        items: [
          { name: "Пижама из модала (комплект)", price: 27900 },
          { name: "Халат плюшевый", price: 29900 },
        ],
      },
    ],
  },
  {
    id: "hm-mega",
    name: "H&M",
    category: "clothes",
    cuisine: "Базовый масс-маркет для всей семьи",
    districtId: "expo",
    address: "пр. Кабанбай батыра, 62, ТРЦ MEGA Silk Way, 1 этаж",
    coords: { lng: 71.4085, lat: 51.0886 },
    avgCheck: 18500,
    rating: 4.7,
    reviews: 2890,
    hours: "10:00–22:00",
    photos: [p("clothes"), p("clothes2"), p("people")],
    moods: ["family", "budget", "friends"],
    about:
      "Шведский флагман базовой одежды для женщин, мужчин и детей, а также линейки Studio, Divided и H&M Move.",
    why: "Надёжная база на любой бюджет и регулярные скидки для участников клуба.",
    features: ["Женский, мужской и детский зал", "H&M Move", "Приём старой одежды"],
    followers: 51000,
    logoDomain: "hm.com",
    menuUrl: "https://www2.hm.com/en_kz/index.html",
    socials: [
      site("https://www2.hm.com/en_kz/index.html", "hm.com/kz"),
      ig("hm"),
      gis("H&M MEGA Silk Way Астана"),
    ],
    accent: "#cc071e",
    menu: [
      {
        title: "Базовый гардероб",
        items: [
          { name: "Худи Relaxed Fit", price: 14900 },
          { name: "Футболка базовая (упаковка 2 шт.)", price: 9900 },
          { name: "Джинсы Slim / Regular", price: 18900 },
        ],
      },
      {
        title: "Верхняя одежда и детское",
        items: [
          { name: "Куртка-пуховик лёгкая", price: 29900 },
          { name: "Детский свитшот из хлопка", price: 7900 },
        ],
      },
    ],
  },
  {
    id: "12-storeez",
    name: "12 STOREEZ",
    category: "clothes",
    cuisine: "Минимализм · капсульный гардероб премиум",
    districtId: "expo",
    address: "пр. Кабанбай батыра, 62, ТРЦ MEGA Silk Way, 1 этаж, вход C",
    coords: { lng: 71.4054, lat: 51.0887 },
    avgCheck: 78000,
    rating: 4.9,
    reviews: 610,
    hours: "10:00–22:00",
    photos: [p("clothes2"), p("window"), p("lounge")],
    moods: ["business", "quiet", "date"],
    about:
      "Продуманные капсулы на каждый сезон: пальто из итальянской шерсти, кашемировый трикотаж, шёлк, кожаная обувь и безупречные базовые оттенки.",
    why: "Вещи, которые легко комбинируются между собой и служат годами.",
    features: ["Персональный стилист", "Натуральные материалы", "Бонусы клуба", "Примерка онлайн-заказа"],
    followers: 23400,
    logoDomain: "12storeez.kz",
    menuUrl: "https://12storeez.kz/",
    socials: [
      site("https://12storeez.kz/", "12storeez.kz"),
      ig("12storeez"),
      gis("12 STOREEZ MEGA Silk Way Астана"),
    ],
    accent: "#78716c",
    menu: [
      {
        title: "Капсула и верхняя одежда",
        items: [
          { name: "Пальто двубортное из шерсти", price: 145000 },
          { name: "Джемпер из кашемира и мериноса", price: 62900 },
          { name: "Брюки палаццо костюмные", price: 48900 },
        ],
      },
      {
        title: "База и обувь",
        items: [
          { name: "Футболка из плотного хлопка", price: 21900 },
          { name: "Ботильоны из кожи наппа", price: 94900 },
        ],
      },
    ],
  },
  {
    id: "nike-mega",
    name: "Nike",
    category: "clothes",
    cuisine: "Спортивная одежда и кроссовки",
    districtId: "expo",
    address: "пр. Кабанбай батыра, 62, ТРЦ MEGA Silk Way, 1 этаж",
    coords: { lng: 71.407, lat: 51.0898 },
    avgCheck: 54000,
    rating: 4.8,
    reviews: 1870,
    hours: "10:00–22:00",
    photos: [p("sneakers"), p("fitness"), p("clothes")],
    moods: ["friends", "family"],
    about:
      "Фирменный магазин Nike в MEGA Silk Way: беговые и лайфстайл-кроссовки Air Force 1, Air Max, Dunk, Pegasus, а также линейки Tech Fleece и Dri-FIT.",
    why: "Оригинальные релизы кроссовок и технологичная экипировка для бега и зала.",
    features: ["Оригинал Nike", "Kaspi Red / 0-0-12", "Линейка Tech Fleece", "Беговая обувь"],
    followers: 49200,
    logoDomain: "nike.com",
    menuUrl: "https://www.nike.com/",
    socials: [
      site("https://www.nike.com/", "nike.com"),
      ig("nike"),
      gis("Nike MEGA Silk Way Астана"),
    ],
    accent: "#111827",
    menu: [
      {
        title: "Кроссовки",
        items: [
          { name: "Nike Air Force 1 '07", price: 62900 },
          { name: "Nike Air Max / Dunk Low", price: 69900 },
          { name: "Беговые Nike Pegasus", price: 74900 },
        ],
      },
      {
        title: "Одежда",
        items: [
          { name: "Худи Nike Sportswear / Tech Fleece", price: 48900 },
          { name: "Футболка Dri-FIT", price: 18900 },
        ],
      },
    ],
  },
  {
    id: "puma-mega",
    name: "PUMA",
    category: "clothes",
    cuisine: "Спортивная экипировка · автоспорт и лайфстайл",
    districtId: "expo",
    address: "пр. Кабанбай батыра, 62, ТРЦ MEGA Silk Way, 2 этаж",
    coords: { lng: 71.4088, lat: 51.0897 },
    avgCheck: 42000,
    rating: 4.8,
    reviews: 960,
    hours: "10:00–22:00",
    photos: [p("sneakers"), p("fitness"), p("clothes")],
    moods: ["friends", "budget", "family"],
    about:
      "Официальный бутик PUMA: культовые силуэты Suede и Palermo, коллаборации Motorsport, спортивные костюмы и обувь для тренировок.",
    why: "Регулярные сезонные скидки на кроссовки и бесплатная доставка по KZ с puma.kz.",
    features: ["Линия Motorsport", "Kaspi Pay", "Онлайн-заказ на puma.kz", "Одежда для фитнеса"],
    followers: 21500,
    logoDomain: "puma.com",
    menuUrl: "https://puma.kz/",
    socials: [
      site("https://puma.kz/", "puma.kz"),
      ig("puma_kazakhstan"),
      gis("Puma MEGA Silk Way Астана"),
    ],
    accent: "#dc2626",
    menu: [
      {
        title: "Кроссовки и кеды",
        items: [
          { name: "Кеды PUMA Palermo / Suede", price: 46900 },
          { name: "Кроссовки RS-X / Velocity", price: 54900 },
        ],
      },
      {
        title: "Одежда",
        items: [
          { name: "Спортивный костюм Classics", price: 49900 },
          { name: "Худи Essentials", price: 28900 },
          { name: "Футболка лого", price: 13900 },
        ],
      },
    ],
  },
  {
    id: "adidas-keruen",
    name: "Adidas",
    category: "clothes",
    cuisine: "Спортивный бренд · Originals и Performance",
    districtId: "center",
    address: "ул. Достык, 9, ТРЦ «Керуен», 1 этаж",
    coords: { lng: 71.4253, lat: 51.1282 },
    avgCheck: 49000,
    rating: 4.8,
    reviews: 1640,
    hours: "10:00–22:00",
    photos: [p("sneakers"), p("clothes"), p("fitness")],
    moods: ["friends", "family", "business"],
    about:
      "Фирменный магазин Adidas в самом центре левого берега: культовые Samba, Gazelle, Campus и Superstar, а также беговая линейка Ultraboost и форма для зала.",
    why: "Удобная локация у Бәйтерека с полным ассортиментом Originals и тренировочной линейки.",
    features: ["Линейка Originals", "Ultraboost & Running", "Kaspi Red", "Обмен 14 дней"],
    followers: 38700,
    logoDomain: "adidas.kz",
    menuUrl: "https://www.adidas.kz/",
    socials: [
      site("https://www.adidas.kz/", "adidas.kz"),
      ig("adidas_kazakhstan"),
      gis("Adidas Керуен Астана"),
    ],
    accent: "#000000",
    menu: [
      {
        title: "Originals & Бег",
        items: [
          { name: "Кеды Adidas Samba / Gazelle", price: 57900 },
          { name: "Кроссовки Ultraboost Light", price: 89900 },
          { name: "Кеды Campus 00s", price: 59900 },
        ],
      },
      {
        title: "Одежда",
        items: [
          { name: "Олимпийка Firebird / Adicolor", price: 42900 },
          { name: "Спортивные брюки 3-Stripes", price: 32900 },
        ],
      },
    ],
  },
  {
    id: "mango-abudhabi",
    name: "MANGO",
    category: "clothes",
    cuisine: "Средиземноморский смарт-кэжуал и офис",
    districtId: "center",
    address: "ул. Сыганак, 60/5, МФК Abu Dhabi Plaza, 1 этаж",
    coords: { lng: 71.4285, lat: 51.1196 },
    avgCheck: 35000,
    rating: 4.8,
    reviews: 1090,
    hours: "10:00–22:00",
    photos: [p("clothes2"), p("clothes"), p("window")],
    moods: ["business", "date", "quiet"],
    about:
      "Испанский бренд с акцентом на сдержанную элегантность: жакеты, льняные и шерстяные костюмы, вечерние платья, сумки и аксессуары.",
    why: "Безупречный офисный и вечерний гардероб в шаге от делового квартала.",
    features: ["Офисные костюмы", "Капсула Selection", "Аксессуары", "Доставка с shop.mango.com/kz"],
    followers: 29400,
    logoDomain: "mango.com",
    menuUrl: "https://shop.mango.com/kz",
    socials: [
      site("https://shop.mango.com/kz", "shop.mango.com/kz"),
      ig("mango"),
      gis("Mango Abu Dhabi Plaza Астана"),
    ],
    accent: "#b45309",
    menu: [
      {
        title: "Офис и вечер",
        items: [
          { name: "Жакет костюмный прямого кроя", price: 49900 },
          { name: "Брюки костюмные со складками", price: 29900 },
          { name: "Платье-комбинация / миди", price: 37900 },
        ],
      },
      {
        title: "Верхняя одежда и сумки",
        items: [
          { name: "Пальто шерстяное двубортное", price: 79900 },
          { name: "Сумка-тоут структурированная", price: 24900 },
        ],
      },
    ],
  },
  {
    id: "lime-abudhabi",
    name: "LIMÉ",
    category: "clothes",
    cuisine: "Трендовая одежда · капсулы Studio и Man",
    districtId: "center",
    address: "ул. Сыганак, 60/5, МФК Abu Dhabi Plaza, 1 этаж",
    coords: { lng: 71.4292, lat: 51.1201 },
    avgCheck: 36000,
    rating: 4.8,
    reviews: 820,
    hours: "10:00–22:00",
    photos: [p("clothes2"), p("loft"), p("clothes")],
    moods: ["date", "business", "friends"],
    about:
      "Стильный магазин с регулярными лимитированными капсулами Studio, деловой линейкой, денимом и обувью. Вдохновлено эстетикой подиумов.",
    why: "Сложный крой и выразительные вечерние и деловые образы без люксовых наценок.",
    features: ["Линия LIMÉ Studio", "Обувь и сумки", "Приложение KZ", "Kaspi Pay"],
    followers: 22100,
    logoDomain: "limestore.com",
    menuUrl: "https://limestore.com/kz_ru",
    socials: [
      site("https://limestore.com/kz_ru", "limestore.com"),
      ig("limestore"),
      gis("LIME Abu Dhabi Plaza Астана"),
    ],
    accent: "#3f3f46",
    menu: [
      {
        title: "Одежда",
        items: [
          { name: "Жакет удлинённый оверсайз", price: 49900 },
          { name: "Брюки широкие из вискозы", price: 32900 },
          { name: "Платье трикотажное макси", price: 34900 },
        ],
      },
      {
        title: "Обувь и трикотаж",
        items: [
          { name: "Кардиган из смесовой шерсти", price: 29900 },
          { name: "Лоферы / туфли из натуральной кожи", price: 46900 },
        ],
      },
    ],
  },
  {
    id: "reserved-abudhabi",
    name: "Reserved",
    category: "clothes",
    cuisine: "Европейский масс-маркет · для всей семьи",
    districtId: "center",
    address: "ул. Сыганак, 60/5, МФК Abu Dhabi Plaza, 1–2 этаж",
    coords: { lng: 71.4279, lat: 51.1192 },
    avgCheck: 21000,
    rating: 4.7,
    reviews: 1120,
    hours: "10:00–22:00",
    photos: [p("clothes"), p("clothes2"), p("hall")],
    moods: ["family", "budget", "friends"],
    about:
      "Большой двухэтажный универмаг группы LPP: женская, мужская и детская коллекции, верхняя одежда, деним и линия Eco Aware.",
    why: "Огромный выбор базовых и сезонных вещей по честной цене в центре левого берега.",
    features: ["2 этажа", "Reserved Kids", "Мужской отдел", "Регулярные распродажи"],
    followers: 19800,
    logoDomain: "reservedshop.com",
    menuUrl: "https://www.reserved.com/kz/ru/",
    socials: [
      site("https://www.reserved.com/kz/ru/", "reserved.com/kz"),
      ig("reserved_kz"),
      gis("Reserved Abu Dhabi Plaza Астана"),
    ],
    accent: "#1e293b",
    menu: [
      {
        title: "Повседневная одежда",
        items: [
          { name: "Джемпер базовый вязаный", price: 15900 },
          { name: "Джинсы прямого кроя", price: 19900 },
          { name: "Куртка стёганая демисезонная", price: 29900 },
        ],
      },
      {
        title: "Рубашки и детское",
        items: [
          { name: "Рубашка фланелевая / хлопковая", price: 13900 },
          { name: "Детский костюм из футера", price: 14900 },
        ],
      },
    ],
  },
  {
    id: "colins-abudhabi",
    name: "Colin's",
    category: "clothes",
    cuisine: "Деним · повседневный кэжуал",
    districtId: "center",
    address: "ул. Сыганак, 60/5, МФК Abu Dhabi Plaza, 1 этаж",
    coords: { lng: 71.4273, lat: 51.1204 },
    avgCheck: 22500,
    rating: 4.6,
    reviews: 970,
    hours: "10:00–22:00",
    photos: [p("clothes"), p("clothes2"), p("people")],
    moods: ["friends", "budget", "family"],
    about:
      "Джинсовый бренд с более чем 30-летней историей: десятки посадок мужских и женских джинсов, рубашки в клетку, куртки и футболки.",
    why: "Постоянная акция 1+1 / скидка на вторую пару джинсов и отличная износостойкость.",
    features: ["Все посадки денима", "Клубная программа", "Kaspi Red", "Мужской и женский зал"],
    followers: 16400,
    logoDomain: "colins.kz",
    menuUrl: "https://www.colins.kz/",
    socials: [
      site("https://www.colins.kz/", "colins.kz"),
      ig("colins_kz"),
      gis("Colins Abu Dhabi Plaza Астана"),
    ],
    accent: "#1d4ed8",
    menu: [
      {
        title: "Деним",
        items: [
          { name: "Джинсы мужские Slim / Straight", price: 23900 },
          { name: "Джинсы женские Mom / High Waist", price: 22900 },
        ],
      },
      {
        title: "Кэжуал",
        items: [
          { name: "Рубашка хлопковая в клетку", price: 14900 },
          { name: "Футболка базовая с принтом", price: 7900 },
          { name: "Куртка джинсовая на меху", price: 36900 },
        ],
      },
    ],
  },
  {
    id: "viled-talan",
    name: "VILED Fashion",
    category: "clothes",
    cuisine: "Люкс-мультибренд · мировые дома моды",
    districtId: "center",
    address: "ул. Достык, 16, Talan Gallery, 1–2 этаж",
    coords: { lng: 71.4342, lat: 51.1261 },
    avgCheck: 240000,
    rating: 4.9,
    reviews: 410,
    hours: "10:00–22:00",
    photos: [p("twoFloor"), p("window"), p("clothes2")],
    moods: ["business", "date", "quiet", "view"],
    about:
      "Двухэтажный люксовый мультибренд в Talan Gallery: Balenciaga, Off-White, BOSS, Stella McCartney, Golden Goose и ведущие мировые дизайнеры рядом с Ritz-Carlton.",
    why: "Главное премиум-пространство столицы с приватными примерочными и консьерж-сервисом.",
    features: ["Приватные примерочные", "Персональный шопинг", "VIP-привилегии", "Валет-паркинг"],
    followers: 34800,
    logoDomain: "viled.kz",
    menuUrl: "https://viled.kz/",
    socials: [
      site("https://viled.kz/", "viled.kz"),
      ig("viled_fashion"),
      gis("VILED Fashion Talan Gallery Астана"),
    ],
    accent: "#9a7b4f",
    menu: [
      {
        title: "Одежда и обувь",
        items: [
          { name: "Кроссовки дизайнерские (Golden Goose / Off-White)", price: 265000 },
          { name: "Пиджак / костюм BOSS", price: 340000 },
          { name: "Худи люкс-сегмента", price: 185000 },
        ],
      },
      {
        title: "Аксессуары",
        items: [
          { name: "Сумка кожаная премиум", price: 420000 },
          { name: "Шарф кашемировый", price: 115000 },
        ],
      },
    ],
  },
  {
    id: "new-balance-khanshatyr",
    name: "New Balance",
    category: "clothes",
    cuisine: "Оригинальные кроссовки и лайфстайл",
    districtId: "shopping",
    address: "пр. Туран, 37, ТРЦ «Хан Шатыр», 2 этаж",
    coords: { lng: 71.4038, lat: 51.1326 },
    avgCheck: 62000,
    rating: 4.9,
    reviews: 1320,
    hours: "10:00–22:00",
    photos: [p("sneakers"), p("fitness"), p("clothes")],
    moods: ["friends", "family", "quiet"],
    about:
      "Официальный бутик New Balance в «Хан Шатыре»: культовые серии 574, 327, 530, 9060, 1906R, беговые модели Fresh Foam и лаконичная спортивная одежда.",
    why: "Оригинальные кроссовки с удобной посадкой и рассрочкой Kaspi 0-0-12.",
    features: ["Серии 574 / 530 / 9060", "Беговые модели", "Kaspi 0-0-12", "Доставка newbalance.kz"],
    followers: 26800,
    logoDomain: "newbalance.kz",
    menuUrl: "https://newbalance.kz/",
    socials: [
      site("https://newbalance.kz/", "newbalance.kz"),
      ig("newbalance_kz"),
      gis("New Balance Хан Шатыр Астана"),
    ],
    accent: "#b91c1c",
    menu: [
      {
        title: "Кроссовки",
        items: [
          { name: "New Balance 574 Classic", price: 59900 },
          { name: "New Balance 530 / 327", price: 64900 },
          { name: "New Balance 9060 / 1906R", price: 89900 },
        ],
      },
      {
        title: "Одежда",
        items: [
          { name: "Худи NB Athletics", price: 39900 },
          { name: "Штаны спортивные из флиса", price: 34900 },
        ],
      },
    ],
  },
  {
    id: "intertop-khanshatyr",
    name: "INTERTOP",
    category: "clothes",
    cuisine: "Мультибренд обуви и одежды · ECCO, Geox, Skechers, Nike",
    districtId: "shopping",
    address: "пр. Туран, 37, ТРЦ «Хан Шатыр», 2 этаж, бутик 203",
    coords: { lng: 71.4044, lat: 51.1331 },
    avgCheck: 48000,
    rating: 4.8,
    reviews: 1750,
    hours: "10:00–22:00",
    photos: [p("sneakers"), p("clothes2"), p("hall")],
    moods: ["family", "business", "friends"],
    about:
      "Крупнейший обувной и одежный мультибренд Казахстана: ECCO, Geox, Skechers, Timberland, Clarks, Tommy Hilfiger, Puma и Nike под одной крышей.",
    why: "Бонусная карта INTERTOP PLUS, оригинальные бренды на любой сезон и Kaspi 0-0-12.",
    features: ["ECCO, Geox, Timberland", "INTERTOP PLUS кэшбэк", "Kaspi 0-0-12", "Заказ через intertop.kz"],
    followers: 39100,
    logoDomain: "intertop.kz",
    menuUrl: "https://intertop.kz/",
    socials: [
      site("https://intertop.kz/", "intertop.kz"),
      ig("intertopkz"),
      gis("Intertop Хан Шатыр Астана"),
    ],
    accent: "#16a34a",
    menu: [
      {
        title: "Обувь мировых брендов",
        items: [
          { name: "Кроссовки Skechers / Puma", price: 39900 },
          { name: "Ботинки кожаные ECCO / Timberland", price: 84900 },
          { name: "Туфли / лоферы Geox / Clarks", price: 64900 },
        ],
      },
      {
        title: "Одежда и уход",
        items: [
          { name: "Куртка демисезонная The North Face / Armani Exchange", price: 98000 },
          { name: "Набор по уходу за обувью", price: 6900 },
        ],
      },
    ],
  },
  {
    id: "superstep-khanshatyr",
    name: "SuperStep",
    category: "clothes",
    cuisine: "Кроссовки и уличная культура · мультибренд",
    districtId: "shopping",
    address: "пр. Туран, 37, ТРЦ «Хан Шатыр», 1 этаж",
    coords: { lng: 71.4031, lat: 51.1322 },
    avgCheck: 58000,
    rating: 4.8,
    reviews: 890,
    hours: "10:00–22:00",
    photos: [p("sneakers"), p("neon"), p("clothes")],
    moods: ["friends", "party"],
    about:
      "Мультибрендовое пространство сникер-культуры: Nike, Adidas, New Balance, Converse, Lacoste, Hoka, Asics и лимитированные городские модели.",
    why: "Кураторская подборка кроссовок разных брендов в одном месте — удобно сравнивать пары на месте.",
    features: ["Converse, Lacoste, Asics, Hoka", "Рассрочка и оплата картой", "Онлайн-каталог superstep.kz"],
    followers: 24300,
    logoDomain: "superstep.kz",
    menuUrl: "https://superstep.kz/",
    socials: [
      site("https://superstep.kz/", "superstep.kz"),
      ig("superstep_kz"),
      gis("SuperStep Хан Шатыр Астана"),
    ],
    accent: "#f97316",
    menu: [
      {
        title: "Сникер-хиты",
        items: [
          { name: "Кеды Converse Chuck 70", price: 44900 },
          { name: "Кроссовки Asics Gel-Kayano / 1130", price: 67900 },
          { name: "Кеды Lacoste кожаные", price: 62900 },
        ],
      },
      {
        title: "Бег и уличный стиль",
        items: [
          { name: "Кроссовки Hoka Clifton", price: 89900 },
          { name: "Носки и уход за кроссовками", price: 4900 },
        ],
      },
    ],
  },
  {
    id: "lc-waikiki-khanshatyr",
    name: "LC Waikiki",
    category: "clothes",
    cuisine: "Бюджетная одежда для всей семьи и дома",
    districtId: "shopping",
    address: "пр. Туран, 37, ТРЦ «Хан Шатыр», 1–2 этаж",
    coords: { lng: 71.4049, lat: 51.1319 },
    avgCheck: 14000,
    rating: 4.7,
    reviews: 3420,
    hours: "10:00–22:00",
    photos: [p("clothes"), p("clothes2"), p("people")],
    moods: ["family", "budget"],
    about:
      "Народный семейный универмаг: базовые футболки, трикотаж, школьная форма, детская и подростковая линейка LCW Dream, обувь и товары для дома.",
    why: "Самые доступные цены на базовый и детский гардероб с постоянными акциями 2+1 и 3+1.",
    features: ["Семейный формат", "LCW Kids & Baby", "LCW Home", "Быстрый обмен и возврат"],
    followers: 54000,
    logoDomain: "lcwaikiki.kz",
    menuUrl: "https://www.lcwaikiki.kz/",
    socials: [
      site("https://www.lcwaikiki.kz/", "lcwaikiki.kz"),
      ig("lcwaikikikazakhstan"),
      gis("LC Waikiki Хан Шатыр Астана"),
    ],
    accent: "#0284c7",
    menu: [
      {
        title: "Взрослая коллекция",
        items: [
          { name: "Футболка 100% хлопок", price: 4990 },
          { name: "Джинсы базовые", price: 13990 },
          { name: "Худи / толстовка на флисе", price: 12990 },
        ],
      },
      {
        title: "Детская одежда и верх",
        items: [
          { name: "Куртка демисезонная взрослая", price: 24990 },
          { name: "Комплект детский (свитшот + брюки)", price: 9990 },
        ],
      },
    ],
  },
  {
    id: "koton-khanshatyr",
    name: "Koton",
    category: "clothes",
    cuisine: "Турецкий масс-маркет · женская, мужская и детская одежда",
    districtId: "shopping",
    address: "пр. Туран, 37, ТРЦ «Хан Шатыр», 1 этаж",
    coords: { lng: 71.4027, lat: 51.133 },
    avgCheck: 16500,
    rating: 4.6,
    reviews: 1580,
    hours: "10:00–22:00",
    photos: [p("clothes2"), p("clothes"), p("hall")],
    moods: ["family", "budget", "friends"],
    about:
      "Популярный турецкий бренд с акцентом на трендовые модели по доступной цене: трикотаж, платья, офисные блузы, деним и линия Koton Kids.",
    why: "Удачное сочетание цены и фасонов плюс частые межсезонные скидки до −50%.",
    features: ["Турецкий трикотаж", "Koton Kids", "Мобильное приложение KZ", "Kaspi Pay"],
    followers: 27400,
    logoDomain: "koton.kz",
    menuUrl: "https://www.koton.kz/",
    socials: [
      site("https://www.koton.kz/", "koton.kz"),
      ig("koton_kazakhstan"),
      gis("Koton Хан Шатыр Астана"),
    ],
    accent: "#be123c",
    menu: [
      {
        title: "Женская и мужская линейка",
        items: [
          { name: "Свитер в рубчик / трикотаж", price: 11990 },
          { name: "Брюки кэжуал / чинос", price: 14990 },
          { name: "Пальто / тренч демисезонный", price: 32990 },
        ],
      },
      {
        title: "База",
        items: [
          { name: "Рубашка офисная", price: 11490 },
          { name: "Футболка базовая", price: 5490 },
        ],
      },
    ],
  },
  {
    id: "defacto-khanshatyr",
    name: "DeFacto",
    category: "clothes",
    cuisine: "Повседневный кэжуал и база для всей семьи",
    districtId: "shopping",
    address: "пр. Туран, 37, ТРЦ «Хан Шатыр», 2 этаж",
    coords: { lng: 71.4035, lat: 51.1334 },
    avgCheck: 15500,
    rating: 4.7,
    reviews: 1820,
    hours: "10:00–22:00",
    photos: [p("clothes"), p("clothes2"), p("people")],
    moods: ["family", "budget", "friends"],
    about:
      "Большой магазин комфортной одежды на каждый день: мягкие свитшоты, джинсы, верхняя одежда, спортивные костюмы и детская коллекция.",
    why: "Сильные акции на базовые линейки, кэшбэк-программа DeFacto Gift и бесплатная доставка от 12 000 ₸.",
    features: ["DeFacto Gift баллы", "Большие размеры", "Детский зал", "Обмен в любом магазине"],
    followers: 33900,
    logoDomain: "defacto.com",
    menuUrl: "https://www.defacto.kz/",
    socials: [
      site("https://www.defacto.kz/", "defacto.kz"),
      ig("defactokazakhstan"),
      gis("DeFacto Хан Шатыр Астана"),
    ],
    accent: "#0ea5e9",
    menu: [
      {
        title: "Кэжуал и база",
        items: [
          { name: "Толстовка оверсайз с начёсом", price: 13990 },
          { name: "Джинсы Regular / Slim", price: 15990 },
          { name: "Кардиган вязаный", price: 14990 },
        ],
      },
      {
        title: "Верхняя одежда",
        items: [
          { name: "Куртка-парка зимняя", price: 34990 },
          { name: "Набор футболок (2 шт.)", price: 7990 },
        ],
      },
    ],
  },
  {
    id: "us-polo-khanshatyr",
    name: "U.S. Polo Assn.",
    category: "clothes",
    cuisine: "Смарт-кэжуал · поло, трикотаж и верхняя одежда",
    districtId: "shopping",
    address: "пр. Туран, 37, ТРЦ «Хан Шатыр», 2 этаж",
    coords: { lng: 71.4042, lat: 51.1315 },
    avgCheck: 34000,
    rating: 4.8,
    reviews: 840,
    hours: "10:00–22:00",
    photos: [p("clothes"), p("clothes2"), p("window")],
    moods: ["business", "family", "quiet"],
    about:
      "Классический американский кэжуал с эстетикой конного спорта: знаменитые рубашки-поло из пике, джемперы, чиносы, куртки и обувь.",
    why: "Узнаваемый классический стиль, который отлично подходит для офиса без строгого дресс-кода и выходных.",
    features: ["Фирменные поло пике", "Мужская, женская и детская линии", "Обувь и ремни"],
    followers: 17900,
    logoDomain: "uspoloassn.com",
    menuUrl: "https://www.uspoloassn.com/",
    socials: [
      site("https://www.uspoloassn.com/", "uspoloassn.com"),
      ig("uspoloassn_kazakhstan"),
      gis("U.S. Polo Assn. Хан Шатыр Астана"),
    ],
    accent: "#1e3a8a",
    menu: [
      {
        title: "Классика бренда",
        items: [
          { name: "Рубашка-поло пике", price: 24900 },
          { name: "Джемпер с V-вырезом хлопковый", price: 32900 },
          { name: "Брюки чинос", price: 29900 },
        ],
      },
      {
        title: "Верхняя одежда и обувь",
        items: [
          { name: "Куртка-пуховик лёгкая", price: 64900 },
          { name: "Кеды кожаные с логотипом", price: 36900 },
        ],
      },
    ],
  },
  {
    id: "sportmaster-keruencity",
    name: "Спортмастер",
    category: "clothes",
    cuisine: "Спортивный гипермаркет · одежда, обувь и инвентарь",
    districtId: "embankment",
    address: "Коргалжинское шоссе, 1, ТРЦ KeruenCity, 2 этаж",
    coords: { lng: 71.4215, lat: 51.1445 },
    avgCheck: 29000,
    rating: 4.8,
    reviews: 2640,
    hours: "10:00–22:00",
    photos: [p("fitness"), p("sneakers"), p("clothes")],
    moods: ["family", "budget", "friends"],
    about:
      "Крупнейший спортивный магазин у набережной и парка: Columbia, Kappa, FILA, Demix, Puma, Outventure — тёплые пуховики для астанинской зимы, кроссовки и экипировка.",
    why: "Клубные бонусы, которыми можно оплатить до 30% следующей покупки, и огромный выбор зимней экипировки.",
    features: ["Клубная карта (до 30% бонусами)", "Columbia, Kappa, FILA", "Самовывоз за 30 мин"],
    followers: 44600,
    logoDomain: "sportmaster.kz",
    menuUrl: "https://www.sportmaster.kz/",
    socials: [
      site("https://www.sportmaster.kz/", "sportmaster.kz"),
      ig("sportmaster_kz"),
      gis("Спортмастер KeruenCity Астана"),
    ],
    accent: "#2563eb",
    menu: [
      {
        title: "Верхняя одежда и термобельё",
        items: [
          { name: "Куртка утеплённая Columbia / Outventure", price: 64900 },
          { name: "Термобельё зимнее (комплект)", price: 18900 },
          { name: "Толстовка флисовая Kappa / Demix", price: 19900 },
        ],
      },
      {
        title: "Обувь и аксессуары",
        items: [
          { name: "Кроссовки FILA / Puma", price: 34900 },
          { name: "Рюкзак городской спортивный", price: 14900 },
        ],
      },
    ],
  },
  {
    id: "respect-old",
    name: "Respect",
    category: "clothes",
    cuisine: "Обувь и кожгалантерея · классика и кэжуал",
    districtId: "old",
    address: "ул. Желтоксан, 2/2",
    coords: { lng: 71.4285, lat: 51.1635 },
    avgCheck: 45000,
    rating: 4.7,
    reviews: 760,
    hours: "10:00–20:00",
    photos: [p("sneakers"), p("clothes2"), p("window")],
    moods: ["business", "quiet", "date"],
    about:
      "Фирменный обувной салон на правом берегу: мужская и женская обувь из натуральной кожи, тёплые зимние ботинки на меху, лоферы, туфли и сумки.",
    why: "Проверенная зимняя и деловая обувь с натуральным мехом под суровые морозы Астаны.",
    features: ["Натуральная кожа и мех", "Дисконтная карта", "Kaspi 0-0-12", "Заказ на respect.kz"],
    followers: 15200,
    logoDomain: "respect-shoes.ru",
    menuUrl: "https://respect.kz/",
    socials: [
      site("https://respect.kz/", "respect.kz"),
      ig("respect_kazakhstan"),
      gis("Respect Желтоксан Астана"),
    ],
    accent: "#7c2d12",
    menu: [
      {
        title: "Обувь",
        items: [
          { name: "Ботинки зимние из натуральной кожи", price: 54900 },
          { name: "Лоферы / туфли офисные", price: 42900 },
          { name: "Кроссовки кожаные кэжуал", price: 39900 },
        ],
      },
      {
        title: "Сумки и уход",
        items: [
          { name: "Сумка из натуральной кожи", price: 46900 },
          { name: "Водоотталкивающий спрей и крем", price: 4500 },
        ],
      },
    ],
  },
  {
    id: "befree-astanamall",
    name: "Befree",
    category: "clothes",
    cuisine: "Молодёжная одежда · тренды и база",
    districtId: "old",
    address: "пр. Тәуелсіздік, 34, ТРЦ Astana Mall, 2 этаж",
    coords: { lng: 71.4645, lat: 51.1625 },
    avgCheck: 17500,
    rating: 4.7,
    reviews: 810,
    hours: "10:00–22:00",
    photos: [p("clothes2"), p("clothes"), p("people")],
    moods: ["friends", "budget", "party"],
    about:
      "Демократичный бренд молодёжной одежды на правом берегу: модные худи, оверсайз-футболки, деним, платья, базовый трикотаж и коллаборации с художниками.",
    why: "Свежие коллекции каждую неделю и дружелюбный ценник для студенческого и кэжуал-гардероба.",
    features: ["Мужская и женская линейки", "Клубная программа", "Частые капсулы", "Kaspi Pay"],
    followers: 18300,
    logoDomain: "befree.ru",
    menuUrl: "https://befree.ru/",
    socials: [
      site("https://befree.ru/", "befree.ru"),
      ig("befree_kz"),
      gis("Befree Astana Mall"),
    ],
    accent: "#7c3aed",
    menu: [
      {
        title: "Женское и мужское",
        items: [
          { name: "Худи свободного кроя", price: 17900 },
          { name: "Джинсы Wide / Mom", price: 18900 },
          { name: "Свитер фактурный вязаный", price: 16900 },
        ],
      },
      {
        title: "Футболки и верх",
        items: [
          { name: "Футболка с арт-принтом", price: 7900 },
          { name: "Куртка-косуха из экокожи", price: 29900 },
        ],
      },
    ],
  },
];

const ctaSite = (venueId: string, label = "Перейти на сайт"): Cta => {
  const s = rawClothesVenues.find((v) => v.id === venueId)?.socials.find((c) => c.kind === "site");
  const fallback = rawClothesVenues.find((v) => v.id === venueId)!.socials[0];
  return s ? { ...s, label } : { ...fallback, label };
};

const ctaIg = (venueId: string, label = "Открыть в Instagram"): Cta => {
  const s = rawClothesVenues.find((v) => v.id === venueId)?.socials.find((c) => c.kind === "instagram");
  const fallback = rawClothesVenues.find((v) => v.id === venueId)!.socials[0];
  return s ? { ...s, label } : { ...fallback, label };
};

const rawClothesPromos: Promo[] = [
  {
    id: "clothes-qr-club",
    venueId: "qazaq-republic",
    kind: "discount",
    title: "Скидка 15% на первый заказ и бонусы",
    subtitle: "На базовые худи, свитшоты Kunder и футболки Regular",
    badge: "−15%",
    discount: 15,
    pricePerPerson: 21165,
    oldPrice: 24900,
    schedule: "Каждый день, в магазине и на qazaqrepublic.com",
    validUntil: "2026-12-31",
    photo: p("clothes"),
    moods: ["friends", "family"],
    conditions: ["При регистрации в программе лояльности", "Действует на базовую линейку и аксессуары"],
    cta: ctaSite("qazaq-republic", "Заказать на сайте"),
    saves: 1420,
    hot: true,
  },
  {
    id: "clothes-zara-sale",
    venueId: "zara-mega",
    kind: "discount",
    title: "Межсезонный Sale до −40%",
    subtitle: "На выделенный ассортимент блейзеров, денима и верхней одежды",
    badge: "−40%",
    discount: 40,
    pricePerPerson: 15540,
    oldPrice: 25900,
    schedule: "Ежедневно до окончания размеров",
    validUntil: "2026-12-28",
    photo: p("clothes2"),
    moods: ["friends", "business"],
    conditions: ["На модели со специальными ценниками", "Наличие в MEGA Silk Way и в приложении Zara KZ"],
    cta: ctaSite("zara-mega", "Смотреть в каталоге"),
    saves: 1890,
    hot: true,
  },
  {
    id: "clothes-massimo-kaspi",
    venueId: "massimo-dutti",
    kind: "gift",
    title: "Kaspi 0-0-12 без переплаты",
    subtitle: "Рассрочка на пиджаки из шерсти, кашемир и кожаную обувь",
    badge: "0-0-12",
    pricePerPerson: 49900,
    schedule: "Ежедневно в бутике MEGA Silk Way",
    validUntil: "2026-12-31",
    photo: p("lounge"),
    moods: ["business", "quiet"],
    conditions: ["При оплате через Kaspi QR", "Одобрение в приложении за 1 минуту"],
    cta: ctaSite("massimo-dutti"),
    saves: 640,
  },
  {
    id: "clothes-pullbear-app",
    venueId: "pull-and-bear",
    kind: "discount",
    title: "−15% на первый заказ в приложении",
    subtitle: "На оверсайз-худи, baggy-джинсы и демисезонные бомберы",
    badge: "−15%",
    discount: 15,
    pricePerPerson: 18615,
    oldPrice: 21900,
    schedule: "Постоянно для новых пользователей",
    validUntil: "2026-12-31",
    photo: p("clothes"),
    moods: ["friends", "budget"],
    conditions: ["Промокод в приложении Pull&Bear KZ", "Бесплатный самовывоз из MEGA Silk Way"],
    cta: ctaSite("pull-and-bear", "Открыть Pull&Bear KZ"),
    saves: 780,
  },
  {
    id: "clothes-bershka-sale",
    venueId: "bershka-mega",
    kind: "discount",
    title: "Скидки до −50% на тренд-капсулы",
    subtitle: "Карго, куртки из экокожи и массивные ботинки со скидкой",
    badge: "−50%",
    discount: 50,
    pricePerPerson: 11450,
    oldPrice: 22900,
    schedule: "Каждый день в MEGA Silk Way",
    validUntil: "2026-12-25",
    photo: p("neon"),
    moods: ["party", "friends", "budget"],
    conditions: ["На выделенный сезонный ассортимент", "Количество размеров ограничено"],
    cta: ctaSite("bershka-mega", "Выбрать на сайте"),
    saves: 1120,
    hot: true,
  },
  {
    id: "clothes-stradivarius-denim",
    venueId: "stradivarius-mega",
    kind: "discount",
    title: "−30% на вторую пару денима и трикотаж",
    subtitle: "Джинсы Mom Fit, кардиганы и сатиновые платья миди",
    badge: "−30%",
    discount: 30,
    pricePerPerson: 13930,
    oldPrice: 19900,
    schedule: "Пт–Вс и онлайн на stradivarius.com/kz",
    validUntil: "2026-12-29",
    photo: p("window"),
    moods: ["date", "friends"],
    conditions: ["При покупке от 2 позиций", "Скидка применяется на товар меньшей стоимости"],
    cta: ctaSite("stradivarius-mega"),
    saves: 690,
  },
  {
    id: "clothes-oysho-sport",
    venueId: "oysho-mega",
    kind: "set",
    title: "Комплект для пилатеса −20%",
    subtitle: "Легинсы Compressive + спортивный топ-бра в наборе",
    badge: "−20%",
    discount: 20,
    pricePerPerson: 33440,
    oldPrice: 41800,
    schedule: "Каждый день в Oysho",
    validUntil: "2026-12-30",
    photo: p("fitness"),
    moods: ["quiet", "date"],
    conditions: ["При покупке топа и легинсов из линии Compressive в одном чеке"],
    cta: ctaSite("oysho-mega", "Перейти в Oysho KZ"),
    saves: 540,
  },
  {
    id: "clothes-hm-club",
    venueId: "hm-mega",
    kind: "discount",
    title: "Скидка 10% новым участникам H&M Club",
    subtitle: "Плюс бесплатная доставка на первый заказ и сезонный Sale −40%",
    badge: "−10% / −40%",
    discount: 40,
    pricePerPerson: 8940,
    oldPrice: 14900,
    schedule: "Весь месяц в MEGA Silk Way",
    validUntil: "2026-12-31",
    photo: p("clothes"),
    moods: ["family", "budget"],
    conditions: ["Регистрация в H&M Member", "Скидка 10% действует на первый чек, включая базовые позиции"],
    cta: ctaSite("hm-mega"),
    saves: 1310,
  },
  {
    id: "clothes-12storeez-bonus",
    venueId: "12-storeez",
    kind: "gift",
    title: "5 000 бонусов на первый заказ + Kaspi 0-0-12",
    subtitle: "Кэшбэк клубной программы и рассрочка на кашемир и пальто",
    badge: "5 000 ₸ бонус",
    pricePerPerson: 57900,
    oldPrice: 62900,
    schedule: "Ежедневно на 12storeez.kz и в MEGA Silk Way",
    validUntil: "2026-12-31",
    photo: p("clothes2"),
    moods: ["business", "quiet"],
    conditions: ["Приветственные бонусы начисляются при регистрации в клубе", "Списание до 20% от суммы чека"],
    cta: ctaSite("12-storeez", "Оформить на 12storeez.kz"),
    saves: 620,
  },
  {
    id: "clothes-nike-archive",
    venueId: "nike-mega",
    kind: "discount",
    title: "Сезонный дисконт до −35% на бег и стиль",
    subtitle: "На прошлые расцветки Air Max, Pegasus и толстовки Dri-FIT",
    badge: "−35%",
    discount: 35,
    pricePerPerson: 45435,
    oldPrice: 69900,
    schedule: "Ежедневно в MEGA Silk Way",
    validUntil: "2026-12-27",
    photo: p("sneakers"),
    moods: ["friends", "family"],
    conditions: ["На модели со специальными стикерами", "Доступна оплата в рассрочку Kaspi"],
    cta: ctaIg("nike-mega", "Смотреть новинки"),
    saves: 1580,
    hot: true,
  },
  {
    id: "clothes-puma-delivery",
    venueId: "puma-mega",
    kind: "discount",
    title: "−30% на коллекции сезона + бесплатная доставка",
    subtitle: "На кроссовки RS-X, костюмы Classics и линейку Motorsport",
    badge: "−30%",
    discount: 30,
    pricePerPerson: 34930,
    oldPrice: 49900,
    schedule: "На puma.kz и в MEGA Silk Way",
    validUntil: "2026-12-30",
    photo: p("sneakers"),
    moods: ["friends", "budget"],
    conditions: ["Бесплатная доставка по Казахстану при заказе от 30 000 ₸", "Оплата онлайн или через Kaspi"],
    cta: ctaSite("puma-mega", "Купить на puma.kz"),
    saves: 870,
  },
  {
    id: "clothes-adidas-club",
    venueId: "adidas-keruen",
    kind: "discount",
    title: "Скидка до −40% на прошлые сезоны",
    subtitle: "На беговые модели, форму для зала и выделенные пары Originals",
    badge: "−40%",
    discount: 40,
    pricePerPerson: 34740,
    oldPrice: 57900,
    schedule: "Каждый день в ТРЦ «Керуен»",
    validUntil: "2026-12-28",
    photo: p("sneakers"),
    moods: ["friends", "family"],
    conditions: ["На выделенный ассортимент в зале", "Возможна покупка через Kaspi Red"],
    cta: ctaSite("adidas-keruen", "Смотреть на adidas.kz"),
    saves: 1410,
    hot: true,
  },
  {
    id: "clothes-mango-sale",
    venueId: "mango-abudhabi",
    kind: "discount",
    title: "Сезонная распродажа −50% в MANGO",
    subtitle: "На костюмные жакеты, шерстяные пальто и вечерние платья",
    badge: "−50%",
    discount: 50,
    pricePerPerson: 24950,
    oldPrice: 49900,
    schedule: "В Abu Dhabi Plaza и на shop.mango.com/kz",
    validUntil: "2026-12-30",
    photo: p("clothes2"),
    moods: ["business", "date"],
    conditions: ["На позиции из раздела Sale", "Обмен и возврат в течение 30 дней"],
    cta: ctaSite("mango-abudhabi", "Перейти в MANGO KZ"),
    saves: 1260,
    hot: true,
  },
  {
    id: "clothes-lime-first",
    venueId: "lime-abudhabi",
    kind: "discount",
    title: "−15% на первый заказ и закрытый пресейл",
    subtitle: "На базовые жакеты, брюки из вискозы и кожаную обувь",
    badge: "−15%",
    discount: 15,
    pricePerPerson: 27965,
    oldPrice: 32900,
    schedule: "Постоянно для новых клиентов приложения",
    validUntil: "2026-12-31",
    photo: p("loft"),
    moods: ["date", "business"],
    conditions: ["При оформлении первого заказа на limestore.com", "Самовывоз в Abu Dhabi Plaza"],
    cta: ctaSite("lime-abudhabi", "Открыть LIMÉ"),
    saves: 690,
  },
  {
    id: "clothes-reserved-two",
    venueId: "reserved-abudhabi",
    kind: "oneplusone",
    title: "Акция 2+1 на базовые футболки и трикотаж",
    subtitle: "Берёте три вещи — третья с наименьшей ценой в подарок",
    badge: "2+1",
    discount: 33,
    pricePerPerson: 10600,
    oldPrice: 15900,
    schedule: "Ежедневно в Abu Dhabi Plaza",
    validUntil: "2026-12-26",
    photo: p("clothes"),
    moods: ["family", "budget"],
    conditions: ["Действует на отмеченные стикером базовые модели", "Скидка 100% на самую недорогую вещь в чеке"],
    cta: ctaSite("reserved-abudhabi"),
    saves: 940,
  },
  {
    id: "clothes-colins-second",
    venueId: "colins-abudhabi",
    kind: "oneplusone",
    title: "−50% на вторую пару джинсов",
    subtitle: "Любые мужские или женские посадки в одном чеке",
    badge: "1+½",
    discount: 25,
    pricePerPerson: 17925,
    oldPrice: 23900,
    schedule: "Весь месяц в Colin's",
    validUntil: "2026-12-31",
    photo: p("clothes"),
    moods: ["friends", "budget"],
    conditions: ["Скидка 50% на вторую пару меньшей или равной стоимости", "Дополнительный кэшбэк по карте Colin's"],
    cta: ctaSite("colins-abudhabi", "Выбрать на colins.kz"),
    saves: 830,
  },
  {
    id: "clothes-viled-vip",
    venueId: "viled-talan",
    kind: "gift",
    title: "Kaspi 0-0-12 и кэшбэк по карте VILED Club",
    subtitle: "Рассрочка на коллекции Balenciaga, BOSS, Golden Goose и Off-White",
    badge: "0-0-12 · VIP",
    pricePerPerson: 185000,
    schedule: "Ежедневно в Talan Gallery",
    validUntil: "2026-12-31",
    photo: p("twoFloor"),
    moods: ["business", "quiet", "date"],
    conditions: ["Кэшбэк до 10% бонусами на карту VILED Club", "Бесплатная примерка со стилистом"],
    cta: ctaSite("viled-talan", "Каталог viled.kz"),
    saves: 490,
  },
  {
    id: "clothes-nb-kaspi",
    venueId: "new-balance-khanshatyr",
    kind: "gift",
    title: "Kaspi 0-0-12 + 5% бонусов на клубную карту",
    subtitle: "На классику 574, 530 и премиальные серии 9060 / 1906R",
    badge: "0-0-12",
    pricePerPerson: 59900,
    schedule: "Каждый день в «Хан Шатыре» и на newbalance.kz",
    validUntil: "2026-12-31",
    photo: p("sneakers"),
    moods: ["friends", "family"],
    conditions: ["Рассрочка 0-0-12 при оплате Kaspi QR", "Клубные бонусы начисляются после оплаты"],
    cta: ctaSite("new-balance-khanshatyr", "Перейти на newbalance.kz"),
    saves: 1150,
  },
  {
    id: "clothes-intertop-plus",
    venueId: "intertop-khanshatyr",
    kind: "discount",
    title: "−30% на второй товар + кэшбэк INTERTOP PLUS",
    subtitle: "На обувь ECCO, Geox, Skechers, Timberland и верхнюю одежду",
    badge: "−30% · Бонус",
    discount: 30,
    pricePerPerson: 27930,
    oldPrice: 39900,
    schedule: "Каждый день в «Хан Шатыре»",
    validUntil: "2026-12-30",
    photo: p("sneakers"),
    moods: ["family", "business"],
    conditions: ["Доступна оплата в рассрочку Kaspi 0-0-12", "До 10% бонусами на карту INTERTOP PLUS"],
    cta: ctaSite("intertop-khanshatyr", "Заказать на intertop.kz"),
    saves: 1380,
    hot: true,
  },
  {
    id: "clothes-superstep-first",
    venueId: "superstep-khanshatyr",
    kind: "discount",
    title: "Скидка 10% на первый онлайн-заказ + Sale −35%",
    subtitle: "На кеды Converse, кроссовки Asics, Lacoste и Hoka",
    badge: "−35%",
    discount: 35,
    pricePerPerson: 29185,
    oldPrice: 44900,
    schedule: "В ТРЦ «Хан Шатыр» и на superstep.kz",
    validUntil: "2026-12-29",
    photo: p("sneakers"),
    moods: ["friends", "party"],
    conditions: ["Самовывоз из «Хан Шатыра» за 1 час", "Возможна оплата частями"],
    cta: ctaSite("superstep-khanshatyr", "Выбрать на superstep.kz"),
    saves: 920,
  },
  {
    id: "clothes-lcw-twoplusone",
    venueId: "lc-waikiki-khanshatyr",
    kind: "oneplusone",
    title: "2+1 на базовые футболки и детскую линейку",
    subtitle: "Три вещи по цене двух — выгодно обновить гардероб всей семье",
    badge: "2+1",
    discount: 33,
    pricePerPerson: 3325,
    oldPrice: 4990,
    schedule: "Ежедневно в «Хан Шатыре» и на lcwaikiki.kz",
    validUntil: "2026-12-31",
    photo: p("clothes"),
    moods: ["family", "budget"],
    conditions: ["Действует на выделенные группы товаров", "Подарочной считается вещь с минимальной ценой"],
    cta: ctaSite("lc-waikiki-khanshatyr", "Заказать на lcwaikiki.kz"),
    saves: 1740,
    hot: true,
  },
  {
    id: "clothes-koton-sale",
    venueId: "koton-khanshatyr",
    kind: "discount",
    title: "Сезонные скидки до −50% на трикотаж и пальто",
    subtitle: "Выгодное обновление осенне-зимней капсулы для всей семьи",
    badge: "−50%",
    discount: 50,
    pricePerPerson: 5995,
    oldPrice: 11990,
    schedule: "Каждый день на koton.kz и в «Хан Шатыре»",
    validUntil: "2026-12-28",
    photo: p("clothes2"),
    moods: ["family", "budget"],
    conditions: ["Дополнительные промокоды в приложении Koton KZ", "Оплата картой или Kaspi"],
    cta: ctaSite("koton-khanshatyr", "Перейти на koton.kz"),
    saves: 1050,
  },
  {
    id: "clothes-defacto-gift",
    venueId: "defacto-khanshatyr",
    kind: "discount",
    title: "−20% в приложении DeFacto + бесплатная доставка",
    subtitle: "На оверсайз-толстовки, джинсы и зимние куртки при заказе от 12 000 ₸",
    badge: "−20%",
    discount: 20,
    pricePerPerson: 11192,
    oldPrice: 13990,
    schedule: "В приложении и на defacto.kz",
    validUntil: "2026-12-31",
    photo: p("clothes"),
    moods: ["family", "budget"],
    conditions: ["Бесплатная доставка по Казахстану от 12 000 ₸", "Оплата при получении или онлайн"],
    cta: ctaSite("defacto-khanshatyr", "Открыть defacto.kz"),
    saves: 980,
  },
  {
    id: "clothes-uspolo-polo",
    venueId: "us-polo-khanshatyr",
    kind: "oneplusone",
    title: "Вторая вещь со скидкой −40% в U.S. Polo Assn.",
    subtitle: "На фирменные рубашки-поло, джемперы и брюки чинос",
    badge: "−40% на 2-ю",
    discount: 20,
    pricePerPerson: 19920,
    oldPrice: 24900,
    schedule: "Каждый день в ТРЦ «Хан Шатыр»",
    validUntil: "2026-12-30",
    photo: p("clothes2"),
    moods: ["business", "family"],
    conditions: ["При покупке 2 и более вещей из новой коллекции", "Не суммируется со скидочными позициями"],
    cta: ctaIg("us-polo-khanshatyr"),
    saves: 610,
  },
  {
    id: "clothes-sportmaster-club",
    venueId: "sportmaster-keruencity",
    kind: "gift",
    title: "Оплата до 30% бонусами Клубной карты",
    subtitle: "Плюс 2 000 приветственных бонусов на Columbia, FILA, Kappa и Demix",
    badge: "−30% бонусами",
    discount: 30,
    pricePerPerson: 13930,
    oldPrice: 19900,
    schedule: "Каждый день на sportmaster.kz и в KeruenCity",
    validUntil: "2026-12-31",
    photo: p("fitness"),
    moods: ["family", "budget", "friends"],
    conditions: ["1 бонус = 1 ₸ при оплате до 30% стоимости товара", "Бонусы не действуют на товары «Лучшая цена»"],
    cta: ctaSite("sportmaster-keruencity", "Выбрать на sportmaster.kz"),
    saves: 1520,
    hot: true,
  },
  {
    id: "clothes-respect-winter",
    venueId: "respect-old",
    kind: "discount",
    title: "Скидка до −35% на зимнюю обувь + Kaspi 0-0-12",
    subtitle: "Ботинки из натуральной кожи на меху и классические лоферы",
    badge: "−35%",
    discount: 35,
    pricePerPerson: 35685,
    oldPrice: 54900,
    schedule: "В салоне на Желтоксан, 2/2 и на respect.kz",
    validUntil: "2026-12-29",
    photo: p("sneakers"),
    moods: ["business", "quiet"],
    conditions: ["Скидка по дисконтной карте Respect суммируется на выделенные модели", "Рассрочка Kaspi 0-0-12"],
    cta: ctaSite("respect-old", "Заказать на respect.kz"),
    saves: 740,
  },
  {
    id: "clothes-befree-club",
    venueId: "befree-astanamall",
    kind: "discount",
    title: "−20% по клубной карте и Sale до −50%",
    subtitle: "На оверсайз-худи, арт-футболки и деним в Astana Mall",
    badge: "−20% · −50%",
    discount: 50,
    pricePerPerson: 8950,
    oldPrice: 17900,
    schedule: "Каждый день в ТРЦ Astana Mall",
    validUntil: "2026-12-31",
    photo: p("people"),
    moods: ["friends", "budget"],
    conditions: ["−20% на первый заказ с картой лояльности", "Скидки до −50% на выделенный сезонный ассортимент"],
    cta: ctaSite("befree-astanamall", "Смотреть каталог"),
    saves: 670,
  },
];

const BRAND_GALLERY: Record<string, [string, string, string]> = {
  "qazaq-republic": [p("hoodie1"), p("tshirt1"), p("clothes")],
  "zara-mega": [p("blazer1"), p("coat1"), p("dressRed")],
  "massimo-dutti": [p("coat1"), p("shirt1"), p("blazer1")],
  "pull-and-bear": [p("denim1"), p("hoodie2"), p("jacket1")],
  "bershka-mega": [p("jacket1"), p("denim1"), p("clothes2")],
  "stradivarius-mega": [p("dress1"), p("sweater1"), p("bag1")],
  "oysho-mega": [p("sportwear1"), p("sweater1"), p("clothes2")],
  "hm-mega": [p("basicsTees"), p("sweater1"), p("jeansStack")],
  "12-storeez": [p("coat1"), p("sweater1"), p("blazer1")],
  "nike-mega": [p("nikeAF1"), p("sneakers"), p("nike1")],
  "puma-mega": [p("puma1"), p("pumaCourt"), p("puma2")],
  "adidas-keruen": [p("adidas1"), p("adidas2"), p("adidasRun")],
  "mango-abudhabi": [p("dressBurgundy"), p("blazer1"), p("handbag")],
  "lime-abudhabi": [p("blazer1"), p("coat1"), p("dress1")],
  "reserved-abudhabi": [p("sweater1"), p("momJeans"), p("outfitFlat")],
  "colins-abudhabi": [p("jeansStack"), p("darkJeans"), p("shirt1")],
  "viled-talan": [p("coat1"), p("bag1"), p("blazer1")],
  "new-balance-khanshatyr": [p("nb2"), p("nb1"), p("joggers")],
  "intertop-khanshatyr": [p("boots1"), p("nb2"), p("coat1")],
  "superstep-khanshatyr": [p("nb1"), p("adidas2"), p("nike1")],
  "lc-waikiki-khanshatyr": [p("clothes2"), p("tshirt1"), p("darkJeans")],
  "koton-khanshatyr": [p("sweater1"), p("coat1"), p("clothes2")],
  "defacto-khanshatyr": [p("hoodie2"), p("momJeans"), p("bomber")],
  "us-polo-khanshatyr": [p("shirt1"), p("menFlat"), p("sweater1")],
  "sportmaster-keruencity": [p("sportwear1"), p("sneakersColor"), p("backpack")],
  "respect-old": [p("boots1"), p("bag1"), p("coat1")],
  "befree-astanamall": [p("hoodie1"), p("denim1"), p("tshirt1")],
};

function productPhotoFor(venueId: string, itemName: string, idx: number): string {
  const n = itemName.toLowerCase();
  // Строгое соответствие брендов кроссовок (никакого Nike на Adidas и наоборот!)
  if (venueId === "nike-mega") {
    if (n.includes("dunk") || n.includes("max")) return p("nike3");
    if (n.includes("pegasus") || n.includes("бег")) return p("sneakers");
    if (n.includes("худи") || n.includes("fleece")) return p("hoodie2");
    if (n.includes("футбол")) return p("tshirt1");
    return p("nike1");
  }
  if (venueId === "adidas-keruen") {
    if (n.includes("ultraboost") || n.includes("бег")) return p("adidasRun");
    if (n.includes("campus") || n.includes("superstar")) return p("adidas2");
    if (n.includes("олимпий") || n.includes("брюки")) return p("sportwear1");
    return p("adidas1");
  }
  if (venueId === "new-balance-khanshatyr") {
    if (n.includes("530") || n.includes("327")) return p("nb2");
    if (n.includes("9060") || n.includes("1906")) return p("nb1");
    if (n.includes("худи") || n.includes("штаны")) return p("hoodie2");
    return p("nb1");
  }
  if (venueId === "puma-mega") {
    if (n.includes("худи")) return p("hoodie2");
    if (n.includes("футбол")) return p("tshirt1");
    if (n.includes("костюм")) return p("sportwear1");
    if (n.includes("palermo") || n.includes("suede")) return p("puma2");
    return p("puma1");
  }
  // Общие категории одежды и обуви (нейтральные без чужих логотипов)
  if (n.includes("ботин") || n.includes("лофер") || n.includes("туфл") || n.includes("ботильон")) return p("boots1");
  if (n.includes("кроссов") || n.includes("кеды")) {
    // нейтральные кроссовки без логотипов чужих брендов
    return idx % 2 === 0 ? p("sneakersColor") : p("menFlat");
  }
  if (n.includes("худи") || n.includes("толстов") || n.includes("свитшот")) return idx % 2 === 0 ? p("hoodie1") : p("hoodie2");
  if (n.includes("футбол") || n.includes("топ") || n.includes("поло")) return p("tshirt1");
  if (n.includes("джинс") || n.includes("деним")) return [p("jeansStack"), p("momJeans"), p("darkJeans")][idx % 3];
  if (n.includes("пальто") || n.includes("тренч")) return p("coat1");
  if (n.includes("блейзер") || n.includes("пиджак") || n.includes("жакет") || n.includes("костюм")) return p("blazer1");
  if (n.includes("куртк") || n.includes("бомбер") || n.includes("пуховик") || n.includes("парка")) return p("jacket1");
  if (n.includes("рубаш")) return p("shirt1");
  if (n.includes("свитер") || n.includes("джемпер") || n.includes("кардиган") || n.includes("халат") || n.includes("пижам")) return p("sweater1");
  if (n.includes("платье")) return [p("dress1"), p("dressRed"), p("dressBurgundy")][idx % 3];
  if (n.includes("юбк")) return p("skirt");
  if (n.includes("очки")) return p("sunglasses");
  if (n.includes("часы")) return p("watch");
  if (n.includes("кепк") || n.includes("бейсболк") || n.includes("панам")) return p("cap");
  if (n.includes("носки")) return p("socks");
  if (n.includes("брюки") || n.includes("джоггер") || n.includes("штаны")) return p("joggers");
  if (n.includes("рюкзак")) return p("backpack");
  if (n.includes("сумк") || n.includes("шоппер")) return idx % 2 === 0 ? p("bag1") : p("handbag");
  if (n.includes("легинс") || n.includes("термо")) return p("sportwear1");
  return BRAND_GALLERY[venueId]?.[idx % 3] ?? p("clothes");
}

function sizesFor(sectionTitle: string, itemName: string): string[] {
  const n = `${sectionTitle} ${itemName}`.toLowerCase();
  if (
    n.includes("кроссов") ||
    n.includes("кеды") ||
    n.includes("обув") ||
    n.includes("ботин") ||
    n.includes("лофер") ||
    n.includes("туфл") ||
    n.includes("ботильон") ||
    n.includes("air force") ||
    n.includes("air max") ||
    n.includes("dunk") ||
    n.includes("pegasus") ||
    n.includes("samba") ||
    n.includes("gazelle") ||
    n.includes("campus") ||
    n.includes("ultraboost") ||
    n.includes("574") ||
    n.includes("530") ||
    n.includes("9060") ||
    n.includes("rs-x") ||
    n.includes("palermo") ||
    n.includes("converse") ||
    n.includes("asics") ||
    n.includes("hoka")
  ) {
    return ["38", "39", "40", "41", "42", "43"];
  }
  if (n.includes("сумк") || n.includes("шоппер") || n.includes("кепк") || n.includes("парфюм") || n.includes("шарф") || n.includes("уход") || n.includes("спрей") || n.includes("носки") || n.includes("рюкзак")) {
    return ["One Size"];
  }
  if (n.includes("детск")) return ["110", "122", "134", "146"];
  return ["XS", "S", "M", "L", "XL"];
}

type Seg = "mass" | "premium" | "sport" | "shoes" | "local" | "home";
/** Сегмент магазина → какие разделы добавить в каталог. */
const SEGMENT: Record<string, Seg> = {
  "qazaq-republic": "local",
  "zara-mega": "mass",
  "massimo-dutti": "premium",
  "pull-and-bear": "mass",
  "bershka-mega": "mass",
  "stradivarius-mega": "mass",
  "oysho-mega": "home",
  "hm-mega": "mass",
  "12-storeez": "premium",
  "nike-mega": "sport",
  "puma-mega": "sport",
  "adidas-keruen": "sport",
  "mango-abudhabi": "mass",
  "lime-abudhabi": "premium",
  "reserved-abudhabi": "mass",
  "colins-abudhabi": "mass",
  "viled-talan": "premium",
  "new-balance-khanshatyr": "sport",
  "intertop-khanshatyr": "shoes",
  "superstep-khanshatyr": "sport",
  "lc-waikiki-khanshatyr": "mass",
  "koton-khanshatyr": "mass",
  "defacto-khanshatyr": "mass",
  "us-polo-khanshatyr": "mass",
  "sportmaster-keruencity": "sport",
  "respect-old": "shoes",
  "befree-astanamall": "mass",
};

/** Фирменные фото обуви: на витрине бренда — только его модели. */
const BRAND_SHOES: Record<string, [string, string]> = {
  "nike-mega": [p("nikeAF1"), p("nike3")],
  "puma-mega": [p("pumaCourt"), p("puma1")],
  "adidas-keruen": [p("adidas1"), p("adidasRun")],
  "new-balance-khanshatyr": [p("nb2"), p("nb1")],
};

type Tpl = { name: string; k: number; photo: string; desc?: string };
/** Шаблоны позиций; k — множитель к базовой цене сегмента (цены округляются до 900 ₸ — как на ценниках). */
const NEW_IN: Record<Seg, Tpl[]> = {
  mass: [
    { name: "Платье миди с поясом", k: 1.1, photo: p("dressRed"), desc: "Вискоза, свободный силуэт" },
    { name: "Джинсы Mom fit", k: 0.95, photo: p("momJeans"), desc: "Высокая посадка, плотный деним" },
    { name: "Бомбер утеплённый", k: 1.6, photo: p("bomber") },
    { name: "Юбка плиссе мини", k: 0.75, photo: p("skirt") },
    { name: "Футболка oversize", k: 0.38, photo: p("teeBlack"), desc: "Хлопок 100%" },
  ],
  premium: [
    { name: "Костюм из шерсти", k: 2.4, photo: p("suit"), desc: "Пиджак и брюки, итальянская ткань" },
    { name: "Платье из вельвета", k: 1.3, photo: p("dressBurgundy") },
    { name: "Рубашка из хлопка поплин", k: 0.6, photo: p("shirt1") },
    { name: "Свитер из мериноса", k: 0.9, photo: p("sweater1") },
  ],
  sport: [
    { name: "Кроссовки lifestyle — новый цвет", k: 1.0, photo: "@shoe0", desc: "Лимитированная расцветка сезона" },
    { name: "Беговые кроссовки с амортизацией", k: 1.15, photo: "@shoe1", desc: "Для дистанций 5–21 км" },
    { name: "Брюки-джоггеры флис", k: 0.55, photo: p("joggers") },
    { name: "Ветровка лёгкая", k: 0.85, photo: p("bomber") },
  ],
  shoes: [
    { name: "Ботинки кожаные на зиму", k: 1.3, photo: p("boots1"), desc: "Натуральная кожа, мех" },
    { name: "Туфли на шпильке", k: 1.0, photo: p("heels") },
    { name: "Кеды кожаные белые", k: 0.8, photo: p("menFlat") },
    { name: "Кроссовки на платформе", k: 0.9, photo: p("sneakersColor") },
  ],
  local: [
    { name: "Худи Ulytau oversize", k: 1.0, photo: p("hoodie2"), desc: "Плотный футер 420 г/м²" },
    { name: "Футболка с орнаментом", k: 0.45, photo: p("teeBlack") },
    { name: "Бомбер Qazaq", k: 1.5, photo: p("bomber") },
    { name: "Джоггеры базовые", k: 0.8, photo: p("joggers") },
  ],
  home: [
    { name: "Пижама сатиновая", k: 1.0, photo: p("sweater1"), desc: "Рубашка и брюки" },
    { name: "Легинсы спортивные", k: 0.6, photo: p("sportwear1") },
    { name: "Носки набор 3 пары", k: 0.18, photo: p("socks") },
    { name: "Юбка-шорты для тенниса", k: 0.55, photo: p("skirt") },
  ],
};

const ACCESSORIES: Record<Seg, Tpl[]> = {
  mass: [
    { name: "Сумка-тоут из экокожи", k: 0.7, photo: p("handbag") },
    { name: "Солнцезащитные очки", k: 0.35, photo: p("sunglasses") },
    { name: "Носки набор 5 пар", k: 0.2, photo: p("socks") },
    { name: "Кепка базовая", k: 0.25, photo: p("cap") },
  ],
  premium: [
    { name: "Сумка из натуральной кожи", k: 1.4, photo: p("handbag") },
    { name: "Часы минималистичные", k: 1.1, photo: p("watch") },
    { name: "Солнцезащитные очки в металлической оправе", k: 0.5, photo: p("sunglasses") },
  ],
  sport: [
    { name: "Рюкзак городской 25 л", k: 0.45, photo: p("backpack") },
    { name: "Кепка спортивная", k: 0.22, photo: p("cap") },
    { name: "Носки набор 3 пары", k: 0.12, photo: p("socks") },
  ],
  shoes: [
    { name: "Сумка кросс-боди", k: 0.9, photo: p("bag1") },
    { name: "Крем и спрей для ухода за обувью", k: 0.12, photo: p("boots1") },
    { name: "Рюкзак кожаный", k: 1.0, photo: p("backpack") },
  ],
  local: [
    { name: "Кепка с вышивкой", k: 0.3, photo: p("cap") },
    { name: "Рюкзак Qazaq", k: 0.6, photo: p("backpack") },
    { name: "Носки с орнаментом", k: 0.1, photo: p("socks") },
  ],
  home: [
    { name: "Сумка для спортзала", k: 0.8, photo: p("backpack") },
    { name: "Кепка для бега", k: 0.3, photo: p("cap") },
  ],
};

const SALE: Record<Seg, Tpl[]> = {
  mass: [
    { name: "Пальто прошлого сезона", k: 2.0, photo: p("coat1") },
    { name: "Джинсы прямые", k: 0.9, photo: p("darkJeans") },
    { name: "Свитшот базовый", k: 0.7, photo: p("hoodie1") },
  ],
  premium: [
    { name: "Тренч классический", k: 2.2, photo: p("coat1") },
    { name: "Блейзер прошлой коллекции", k: 1.6, photo: p("blazer1") },
  ],
  sport: [
    { name: "Кроссовки прошлого сезона", k: 0.9, photo: "@shoe1" },
    { name: "Худи с капюшоном", k: 0.6, photo: p("hoodie2") },
    { name: "Футболка тренировочная", k: 0.3, photo: p("tshirt1") },
  ],
  shoes: [
    { name: "Ботильоны на каблуке", k: 1.2, photo: p("boots1") },
    { name: "Лоферы кожаные", k: 0.9, photo: p("menFlat") },
  ],
  local: [
    { name: "Свитшот Kunder (прошлый дроп)", k: 0.9, photo: p("hoodie1") },
    { name: "Футболка Regular", k: 0.4, photo: p("tshirt1") },
  ],
  home: [
    { name: "Халат вафельный", k: 0.9, photo: p("sweater1") },
    { name: "Топ спортивный", k: 0.4, photo: p("sportwear1") },
  ],
};

const SALE_OFF = [0.3, 0.4, 0.25];
const round900 = (n: number) => Math.max(1900, Math.round(n / 1000) * 1000 - 100);

function extraSections(v: Venue): MenuSection[] {
  const seg = SEGMENT[v.id];
  if (!seg) return [];
  const base = v.avgCheck * (seg === "sport" ? 0.85 : 0.6);
  const shoes = BRAND_SHOES[v.id] ?? [p("sneakersColor"), p("menFlat")];
  const existing = new Set((v.menu ?? []).flatMap((s) => s.items.map((i) => i.name.toLowerCase())));
  const fix = (t: Tpl) => (t.photo === "@shoe0" ? shoes[0] : t.photo === "@shoe1" ? shoes[1] : t.photo);
  const mk = (list: Tpl[], tag?: (i: number) => string | undefined): MenuItem[] =>
    list
      .filter((t) => !existing.has(t.name.toLowerCase()))
      .map((t, i) => ({ name: t.name, price: round900(base * t.k), desc: t.desc, photo: fix(t), tag: tag?.(i) }));
  return [
    { title: "Новинки сезона", items: mk(NEW_IN[seg], (i) => (i === 0 ? "Новинка" : undefined)) },
    { title: "Аксессуары", items: mk(ACCESSORIES[seg]) },
    {
      title: "Распродажа",
      items: mk(SALE[seg]).map((it, i) => {
        const off = SALE_OFF[i % SALE_OFF.length];
        return { ...it, oldPrice: it.price, price: round900(it.price * (1 - off)), tag: `−${Math.round(off * 100)}%` };
      }),
    },
  ].filter((s) => s.items.length > 0);
}

export const realClothesVenues: Venue[] = rawClothesVenues.map((v) => {
  const gallery = BRAND_GALLERY[v.id];
  let itemIdx = 0;
  return {
    ...v,
    photos: gallery ? [...gallery] : v.photos,
    menu: [...(v.menu ?? []), ...extraSections(v)].map((sec) => ({
      ...sec,
      items: sec.items.map((it) => {
        const idx = itemIdx++;
        return {
          ...it,
          photo: it.photo ?? productPhotoFor(v.id, it.name, idx),
          sizes: it.sizes ?? sizesFor(sec.title, it.name),
          tag: it.tag ?? (idx === 0 ? "Хит" : idx === 1 ? "В наличии" : undefined),
        };
      }),
    })),
  };
});

export const realClothesPromos: Promo[] = rawClothesPromos.map((pr) => {
  const gallery = BRAND_GALLERY[pr.venueId];
  return {
    ...pr,
    photo: gallery ? gallery[0] : pr.photo,
  };
});
