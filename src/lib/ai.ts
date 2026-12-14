import { promos } from "@/data/promos";
import { venueById } from "@/data/venues";
import { categoryById, moodMeta } from "@/data/meta";
import type { CategoryId, Mood, Promo, Venue } from "@/data/types";
import { distanceKm, kmLabel, promoNow, tenge } from "./utils";

/**
 * ИИ-подбор. В демо работает локально: разбирает запрос (повод, бюджет, людей,
 * категорию, время) и ранжирует акции. Интерфейс `askConcierge` одинаковый —
 * его можно заменить на вызов LLM на сервере, отдавая ему те же акции как контекст.
 */
export type Intent = {
  moods: Mood[];
  categories: CategoryId[];
  budget?: number;
  people: number;
  now: boolean;
  raw: string;
};

const MOOD_WORDS: [RegExp, Mood][] = [
  [/свидан|романт|девушк|парн|вдвоём|вдвоем|любим|годовщин/, "date"],
  [/друз|компани|посидеть|тусов|пацан|девчонк/, "friends"],
  [/семь|дет|ребён|ребен|родител|мам|пап/, "family"],
  [/бизнес|делов|встреч|партн|переговор|обед с коллег|коллег/, "business"],
  [/вечерин|день рожд|днюх|отметить|праздн|туса|танц/, "party"],
  [/вид|панорам|красив|высот|руфтоп|закат|этаж/, "view"],
  [/тих|спокой|уют|поговорить|без шума|поработ|ноутбук/, "quiet"],
  [/дешев|недорог|бюджетн|эконом|сэконом/, "budget"],
  [/завтрак|утр|бранч|кофе|круассан/, "breakfast"],
  [/музык|джаз|живой|концерт|домбр/, "music"],
  [/террас|улиц|свеж|воздух|у воды|набережн/, "terrace"],
  [/ночь|ночью|поздн|после полуноч|до утра|допоздна/, "late"],
];

const CAT_WORDS: [RegExp, CategoryId][] = [
  [/ресторан|поужин|ужин|обед|поесть|кухн|стейк|суши|пицц|пельмен|бао|рамен|бургер/, "food"],
  [/бар|коктейл|вино|пиво|выпить|караоке|петь|кальян|лаунж/, "bar"],
  [/кофе|кофейн|пекарн|выпечк|круассан|десерт/, "coffee"],
  [/одежд|кроссовк|обув|шопинг|магазин|куртк|худи|джинс/, "clothes"],
  [/техник|электроник|смартфон|айфон|iphone|ноутбук|телевизор|сулпак|sulpak|технодом|мечта|днс|dns|наушник|гаджет|пылесос|dyson|xiaomi|samsung/, "tech"],
  [/мойк|автомойк|детейлинг|машин|авто|полировк|химчистк/, "auto"],
  [/комп|клуб|кибер|игр|cs|dota|bootcamp|плейстейшн|playstation/, "gaming"],
  [/спа|spa|массаж|хаммам|баня|барбер|стрижк|салон|бьюти|фитнес/, "spa"],
  [/кино|фильм|боулинг|картинг|квест|каток|развлечен/, "fun"],
];

export function parseIntent(q: string): Intent {
  const s = q.toLowerCase().replace(/ё/g, "е");
  const moods = MOOD_WORDS.filter(([re]) => re.test(s)).map(([, m]) => m);
  const categories = CAT_WORDS.filter(([re]) => re.test(s)).map(([, c]) => c);
  let budget: number | undefined;
  for (const m of s.matchAll(/(\d+(?:[\s.,]\d{3})*(?:[.,]\d+)?)\s*(тысяч|тыс|к(?![а-я])|k(?![a-z])|т(?![а-я])|₸|тг|тенге)?/g)) {
    let n = parseFloat(m[1].replace(/[\s]/g, "").replace(/[.,](\d{3})/g, "$1").replace(",", "."));
    const unit = m[2] ?? "";
    if (/тыс|тысяч|^к$|^k$|^т$/.test(unit)) n *= 1000;
    if (n >= 1000) {
      budget = n;
      break;
    }
  }
  let people = 1;
  if (/двоих|вдвоем|вдвоём|на двоих|пар|свидан/.test(s)) people = 2;
  const pm = s.match(/(\d+)\s*(человек|чел|гост|друз|персон)/) || s.match(/(?:на|из)\s*(\d{1,2})(?!\d|\s*(?:тыс|000|₸|тг|к\b))/);
  if (pm) people = Math.min(20, Math.max(1, parseInt(pm[1], 10)));
  if (/троих|втроем|втроём/.test(s)) people = 3;
  if (/четверых|вчетвером/.test(s)) people = 4;
  if (/компани/.test(s) && people < 3) people = 4;
  const now = /сейчас|сегодня|прямо|ближайш|рядом/.test(s);
  return { moods, categories, budget, people, now, raw: q };
}

/** Слова запроса → что искать в кухне, особенностях и названии акции. */
const KEYWORDS: [RegExp, RegExp][] = [
  [/мяс|шашлык|гриль|стейк|барбекю/, /гриль|стейк|мяс|огонь|углях|томагавк|шашлык/i],
  [/суши|ролл|япон/, /суши|япон|конвейер/i],
  [/пицц|итальян|паст/, /пицц|итальян|паст/i],
  [/вин|сомелье/, /вин|сомелье/i],
  [/джаз|музык/, /джаз|музык|домбр/i],
  [/кино|фильм/, /кино|показ/i],
  [/пельмен|манты|домашн/, /пельмен|манты|домашн/i],
  [/кальян|playstation|плейстейшн|приставк/, /кальян|playstation/i],
  [/розетк|ноутбук|поработ/, /розетк|ноутбук/i],
];

const PRIMARY: Mood[] = ["date", "business", "party", "family", "breakfast"];

export type Pick = { promo: Promo; venue: Venue; score: number; total: number; reasons: string[] };

export function rank(intent: Intent, limit = 5): Pick[] {
  const scored = promos.map((promo) => {
    const venue = venueById[promo.venueId];
    const tags = new Set<Mood>([...promo.moods, ...venue.moods]);
    let score = 0;
    const reasons: string[] = [];
    for (const md of intent.moods) {
      if (promo.moods.includes(md)) score += 3;
      else if (tags.has(md)) score += 1.6;
      else if (PRIMARY.includes(md)) score -= 5; // повод важнее скидки
    }
    if (intent.categories.length) score += intent.categories.includes(venue.category) ? 3 : -2;
    const total = promo.pricePerPerson * intent.people;
    if (intent.budget) {
      if (total <= intent.budget) {
        score += 2 + Math.min(1.5, (intent.budget - total) / intent.budget);
        reasons.push(`выйдет ~${tenge(total)}${intent.people > 1 ? ` на ${intent.people}` : ""} — в бюджете`);
      } else score -= 4 + ((total - intent.budget) / intent.budget) * 6;
    }
    if (promo.discount) score += promo.discount / 35;
    const text = `${venue.cuisine} ${venue.features.join(" ")} ${promo.title} ${promo.subtitle}`;
    const q = intent.raw.toLowerCase();
    for (const [qre, tre] of KEYWORDS) if (qre.test(q) && tre.test(text)) score += 5;
    if (/ланч|обед/.test(q) && promo.kind === "lunch") score += 4;
    if (intent.moods.includes("breakfast") && promo.hours && promo.hours[0] < 12) score += 2.5;
    score += (venue.rating - 4.5) * 2;
    const st = promoNow(promo);
    if (intent.now) score += st.live ? 2 : -1;
    const km = distanceKm(venue.coords);
    score -= km * 0.12;
    if (promo.badge) reasons.unshift(`${promo.badge} — ${promo.title.toLowerCase()}`);
    const matched = intent.moods.filter((md) => tags.has(md));
    if (matched.length) reasons.push(matched.map((x) => moodMeta[x].label.toLowerCase()).join(", "));
    if (venue.features[0]) reasons.push(venue.features[0].toLowerCase());
    reasons.push(`${kmLabel(km)} от вас`);
    return { promo, venue, score, total, reasons };
  });
  // одно заведение — один слот
  const seen = new Set<string>();
  const sorted = scored
    .sort((a, b) => b.score - a.score)
    .filter((x) => (seen.has(x.venue.id) ? false : (seen.add(x.venue.id), true)));
  const best = sorted[0]?.score ?? 0;
  // отсекаем «добивку»: явно слабые варианты не показываем
  const strong = sorted.filter((x, i) => i < 2 || (x.score > 0 && x.score >= best - 6));
  return strong.slice(0, limit);
}

export type ConciergeAnswer = { intent: Intent; intro: string; picks: Pick[]; outro: string };

export function askConcierge(q: string): ConciergeAnswer {
  const intent = parseIntent(q);
  const picks = rank(intent, 4);
  const parts: string[] = [];
  if (intent.moods.includes("date")) parts.push("для свидания");
  else if (intent.moods.includes("business")) parts.push("для деловой встречи");
  else if (intent.moods.includes("party")) parts.push("для вечеринки");
  else if (intent.moods.includes("family")) parts.push("для семьи");
  else if (intent.moods.includes("friends")) parts.push("для компании");
  if (intent.people > 1) parts.push(`на ${intent.people}`);
  if (intent.budget) parts.push(`до ${tenge(intent.budget)}`);
  const extra = intent.moods
    .filter((x) => ["view", "quiet", "music", "terrace", "late", "breakfast"].includes(x))
    .map((x) => moodMeta[x].label.toLowerCase());
  const cats = intent.categories.map((c) => categoryById[c].label.toLowerCase());
  const what = [parts.join(" "), extra.length ? `и чтобы было «${extra.join(", ")}»` : "", cats.length ? `(${cats.join(", ")})` : ""]
    .filter(Boolean)
    .join(" ");
  const intro = picks.length
    ? `Проверил ${promos.length} акций в ${new Set(promos.map((p) => p.venueId)).size} местах${what ? ` ${what}` : ""}. Вот что подходит лучше всего — отметил на карте:`
    : "Пока не нашёл ничего подходящего. Попробуйте сформулировать иначе.";
  const best = picks[0];
  const outro = best
    ? `Мой выбор — ${best.venue.name}: ${best.promo.title.toLowerCase()}${intent.budget ? `, уложитесь в ${tenge(best.total)}` : ""}. Сохранить подборку?`
    : "";
  return { intent, intro, picks, outro };
}

export const AI_SUGGESTIONS = [
  "Свидание на двоих, бюджет 10 тыс, где красиво?",
  "Компанией из 6 недорого поесть мяса",
  "Тихий бизнес-ланч рядом",
  "Куда пойти после полуночи?",
  "Завтрак с ребёнком на выходных",
  "Коктейли с видом на город",
];
