// Синхронизация заведений с каталогом 2ГИС (Catalog API 3.0).
// Для каждого заведения ищет филиал в Астане по названию (+ адрес) и сохраняет
// реальные координаты, адрес, id карточки, рейтинг и число отзывов 2ГИС в
// src/data/real/gis-sync.json. Приложение подмешивает их в venues при сборке.
//
// Запуск:  DGIS_API_KEY=... node scripts/sync-2gis.mjs   (или ключ в .env.local)
// Флаги:   --only=id1,id2   --force (перезапросить уже найденные)   --dry
import { build } from "esbuild";
import { existsSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = resolve(import.meta.dirname, "..");
const outFile = join(root, "src/data/real/gis-sync.json");
const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? true];
  }),
);

function readKey() {
  if (process.env.DGIS_API_KEY) return process.env.DGIS_API_KEY.trim();
  const env = join(root, ".env.local");
  if (existsSync(env)) {
    const m = readFileSync(env, "utf8").match(/^\s*DGIS_API_KEY\s*=\s*(.+)\s*$/m);
    if (m) return m[1].replace(/^["']|["']$/g, "").trim();
  }
  return null;
}

const KEY = readKey();
if (!KEY) {
  console.error("Нет DGIS_API_KEY. Добавьте строку DGIS_API_KEY=<ключ> в .env.local (ключ: platform.2gis.ru).");
  process.exit(1);
}

// 1. Загружаем venues.ts через esbuild (TS → ESM во временную папку)
const tmp = mkdtempSync(join(tmpdir(), "ph-gis-"));
const bundled = join(tmp, "venues.mjs");
await build({
  entryPoints: [join(root, "src/data/venues.ts")],
  bundle: true,
  format: "esm",
  platform: "node",
  outfile: bundled,
  alias: { "@": join(root, "src") },
  loader: { ".json": "json" },
  logLevel: "error",
});
const { venues } = await import(pathToFileURL(bundled).href);
rmSync(tmp, { recursive: true, force: true });

// 2. Поиск в каталоге 2ГИС
const ASTANA = { lng: 71.4304, lat: 51.1282 };
const FIELDS = ["items.point", "items.address", "items.reviews", "items.rubrics", "items.full_address_name"].join(",");

const norm = (s) =>
  String(s ?? "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[«»"'’`.,!?&()\-–—·|/\\]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

function similarity(a, b) {
  const A = new Set(norm(a).split(" ").filter((w) => w.length > 1));
  const B = new Set(norm(b).split(" ").filter((w) => w.length > 1));
  if (!A.size || !B.size) return 0;
  let hit = 0;
  for (const w of A) if (B.has(w) || [...B].some((x) => x.startsWith(w) || w.startsWith(x))) hit++;
  return hit / Math.min(A.size, B.size);
}

const distKm = (a, b) => {
  const r = Math.PI / 180;
  const x = (b.lng - a.lng) * r * Math.cos(((a.lat + b.lat) / 2) * r);
  const y = (b.lat - a.lat) * r;
  return Math.sqrt(x * x + y * y) * 6371;
};

async function search(q) {
  const url = new URL("https://catalog.api.2gis.com/3.0/items");
  url.searchParams.set("q", q);
  url.searchParams.set("type", "branch");
  url.searchParams.set("location", `${ASTANA.lng},${ASTANA.lat}`);
  url.searchParams.set("radius", "25000");
  url.searchParams.set("page_size", "10");
  url.searchParams.set("fields", FIELDS);
  url.searchParams.set("key", KEY);
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url);
    if (res.status === 429) {
      await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
      continue;
    }
    const json = await res.json();
    if (json.meta?.code === 404) return [];
    if (json.meta?.code !== 200) throw new Error(`2ГИС ${json.meta?.code}: ${json.meta?.error?.message}`);
    return json.result?.items ?? [];
  }
  return [];
}

function pick(venue, items) {
  let best = null;
  for (const it of items) {
    if (!it.point) continue;
    const nameScore = similarity(venue.name, it.name);
    const addrScore = venue.address ? similarity(venue.address, it.address_name ?? it.full_address_name ?? "") : 0;
    const d = distKm(venue.coords, { lng: it.point.lon, lat: it.point.lat });
    // Название важнее всего; адрес помогает выбрать нужный филиал сети; расстояние — тай-брейк
    const score = nameScore * 3 + addrScore * 1.5 - Math.min(d, 15) * 0.05;
    if (nameScore >= 0.5 && (!best || score > best.score)) best = { it, score, nameScore, addrScore, d };
  }
  return best;
}

const prev = existsSync(outFile) ? JSON.parse(readFileSync(outFile, "utf8")) : {};
const only = typeof args.only === "string" ? new Set(args.only.split(",")) : null;
const result = { ...prev };
const report = { matched: 0, kept: 0, missed: [] };

for (const v of venues) {
  if (only && !only.has(v.id)) continue;
  if (prev[v.id] && !args.force) {
    report.kept++;
    continue;
  }
  let best = null;
  for (const q of [`${v.name} ${v.address ?? ""}`, v.name]) {
    best = pick(v, await search(q));
    if (best) break;
    await new Promise((r) => setTimeout(r, 120));
  }
  if (!best) {
    report.missed.push(`${v.id} (${v.name})`);
    console.log(`✗ ${v.name}`);
    continue;
  }
  const it = best.it;
  result[v.id] = {
    gisId: it.id.split("_")[0],
    name: it.name,
    address: it.address_name ?? undefined,
    coords: { lng: +it.point.lon.toFixed(6), lat: +it.point.lat.toFixed(6) },
    rating: it.reviews?.general_rating ?? undefined,
    reviews: it.reviews?.general_review_count ?? undefined,
    movedKm: +best.d.toFixed(2),
    syncedAt: new Date().toISOString().slice(0, 10),
  };
  report.matched++;
  console.log(`✓ ${v.name} → ${it.name}, ${it.address_name ?? "—"} (сдвиг ${best.d.toFixed(2)} км)`);
  await new Promise((r) => setTimeout(r, 120));
}

if (!args.dry) writeFileSync(outFile, JSON.stringify(result, null, 2) + "\n");
console.log(
  `\nНайдено: ${report.matched}, уже было: ${report.kept}, не найдено: ${report.missed.length}` +
    (report.missed.length ? `\n  ${report.missed.join("\n  ")}` : "") +
    (args.dry ? "\n(--dry: файл не записан)" : `\nЗаписано в ${outFile}`),
);
