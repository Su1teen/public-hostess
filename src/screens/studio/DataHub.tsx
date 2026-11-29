import { AnimatePresence, motion } from "motion/react";
import { Check, FileSpreadsheet, FileText, FileImage, Loader2, ShieldCheck, UploadCloud, Plug } from "lucide-react";
import { useRef, useState } from "react";
import { WORDS } from "@/data/studio";
import { ICON_STROKE, VenueAvatar, toast } from "@/components/ui";
import { studio, useConnected, useVenueList } from "@/lib/studioStore";
import { cx, haptic } from "@/lib/utils";
import { Panel, PanelHead, fmt } from "@/components/studio/kit";
import { useStudio } from "./Studio";

const INTEGRATIONS: { group: string; items: { id: string; name: string; what: string }[] }[] = [
  { group: "Касса и учёт", items: [
    { id: "iiko", name: "iiko", what: "Чеки, меню, техкарты" },
    { id: "rkeeper", name: "r_keeper", what: "Чеки и меню" },
    { id: "poster", name: "Poster POS", what: "Продажи и склад" },
    { id: "1c", name: "1С: Бухгалтерия", what: "P&L и расходы" },
  ] },
  { group: "Оплаты", items: [
    { id: "kaspi", name: "Kaspi Pay", what: "Оплаты QR и выписка" },
    { id: "halyk", name: "Halyk ePay", what: "Эквайринг" },
  ] },
  { group: "Соцсети", items: [
    { id: "instagram", name: "Instagram", what: "Публикация через Meta Graph API" },
    { id: "facebook", name: "Facebook", what: "Страница заведения" },
    { id: "tiktok", name: "TikTok", what: "Content Posting API" },
    { id: "telegram", name: "Telegram", what: "Канал через бота" },
  ] },
  { group: "Карты и брони", items: [
    { id: "2gis", name: "2ГИС", what: "Отзывы, карточка, сторис" },
    { id: "google", name: "Google Business", what: "Отзывы и рейтинг" },
    { id: "restoplace", name: "Restoplace", what: "Брони столов" },
  ] },
  { group: "Доставка", items: [
    { id: "wolt", name: "Wolt", what: "Меню и заказы" },
    { id: "glovo", name: "Glovo", what: "Меню и заказы" },
    { id: "yandex", name: "Яндекс Еда", what: "Меню и заказы" },
  ] },
];

type Job = { id: string; name: string; size: number; kind: string; step: number; found?: string };
const STEPS = ["Загружаю", "Распознаю текст и таблицы", "Нахожу позиции и цены", "Сверяю с iiko"];

function kindOf(name: string) {
  const n = name.toLowerCase();
  if (/\.(xlsx?|csv)$/.test(n)) return "Таблица";
  if (/\.(jpe?g|png|heic|webp)$/.test(n)) return "Фото";
  if (/\.pdf$/.test(n)) return "PDF";
  return "Документ";
}

export default function DataHub() {
  const { d } = useStudio();
  const W = WORDS[d.vertical];
  const files = useVenueList("files", d.v.id);
  const connected = useConnected(d.v.id);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [drag, setDrag] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const LEGACY = [
    { name: `${W.menu}_зима_2025.pdf`, kind: "PDF", found: `${d.menu.length} позиций · ${new Set(d.menu.map((m) => m.section)).size} разделов` },
    { name: d.vertical === "food" ? "Продажи_iiko_2025-2026.xlsx" : d.vertical === "retail" ? "Продажи_1С_2025-2026.xlsx" : "Записи_и_оплаты_2025-2026.xlsx", kind: "Таблица", found: `${fmt(d.kpi.guestsMonth * 12)} чеков за 12 мес` },
    { name: d.vertical === "food" ? "Техкарты_кухня.xlsx" : "Себестоимость_материалов.xlsx", kind: "Таблица", found: "себестоимость по всем позициям" },
    { name: "Брендбук.pdf", kind: "PDF", found: "логотип, 3 цвета, тон общения" },
    { name: d.vertical === "food" ? "Фото_зал_и_блюда.zip" : d.vertical === "retail" ? "Фото_коллекции.zip" : "Фото_работ.zip", kind: "Фото", found: `${d.v.photos.length + 46} фото · 12 подходят для креативов` },
  ];

  const process = (list: FileList | null) => {
    if (!list?.length) return;
    haptic(10);
    const fresh: Job[] = [...list].slice(0, 6).map((f) => ({ id: Math.random().toString(36).slice(2), name: f.name, size: f.size, kind: kindOf(f.name), step: 0 }));
    setJobs((j) => [...fresh, ...j]);
    fresh.forEach((job, k) => {
      STEPS.forEach((_, s) => {
        setTimeout(() => setJobs((j) => j.map((x) => (x.id === job.id ? { ...x, step: s + 1 } : x))), 500 + k * 300 + s * 650);
      });
      setTimeout(() => {
        const n = 8 + ((job.name.length * 7) % 31);
        const found =
          job.kind === "Таблица"
            ? `${n} позиций, обновлено цен: ${Math.max(2, n % 9)}`
            : job.kind === "Фото"
              ? `${W.item === "блюдо" ? "блюдо" : "кадр"} распознано, добавлено в фото для креативов`
              : `${n} позиций в ${2 + (n % 5)} разделах`;
        setJobs((j) => j.map((x) => (x.id === job.id ? { ...x, found } : x)));
        studio.addFile({ venueId: d.v.id, name: job.name, kind: job.kind, size: job.size, found });
      }, 500 + k * 300 + STEPS.length * 650 + 200);
    });
  };

  return (
    <div className="space-y-3 px-4 pb-16 pt-4">
      {/* Загрузка legacy-файлов */}
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          process(e.dataTransfer.files);
        }}
        className={cx(
          "press flex cursor-pointer flex-col items-center rounded-[22px] border-[1.5px] border-dashed px-5 py-7 text-center transition-colors",
          drag ? "border-accent bg-accent-soft" : "border-line-strong bg-surface",
        )}
      >
        <span className="grid size-12 place-items-center rounded-full bg-ink text-white">
          <UploadCloud className="size-5" strokeWidth={ICON_STROKE} />
        </span>
        <span className="mt-3 text-[15.5px] font-semibold tracking-[-0.01em]">Загрузите старые файлы</span>
        <span className="mt-1 max-w-[280px] text-[12.5px] leading-snug text-ink-3">
          {W.menu} в PDF, выгрузки Excel, техкарты, фото {W.items === "блюда" ? "блюд и зала" : "работ"}. ИИ разберёт и обновит цены сам.
        </span>
        <span className="mt-3 rounded-full bg-paper px-3 py-1.5 text-[12px] font-semibold">PDF · XLSX · CSV · JPG · PNG</span>
        <input ref={input} type="file" multiple accept=".pdf,.xlsx,.xls,.csv,.jpg,.jpeg,.png,.webp,.heic,.docx" className="sr-only" onChange={(e) => { process(e.target.files); e.target.value = ""; }} />
      </label>

      <AnimatePresence initial={false}>
        {jobs.map((j) => (
          <motion.div key={j.id} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-[18px] bg-surface p-3 shadow-[var(--shadow-hairline)]">
            <div className="flex items-center gap-3">
              <FileIcon kind={j.kind} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13.5px] font-semibold">{j.name}</div>
                <div className="truncate text-[11.5px] text-ink-3">
                  {j.found ?? STEPS[Math.min(j.step, STEPS.length - 1)]} · {(j.size / 1024).toFixed(0)} КБ
                </div>
              </div>
              {j.found ? <Check className="size-4 text-live" strokeWidth={2.6} /> : <Loader2 className="size-4 animate-spin text-ink-3" />}
            </div>
            {!j.found && (
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-paper">
                <motion.div className="h-full rounded-full bg-accent" animate={{ width: `${(j.step / STEPS.length) * 100}%` }} transition={{ duration: 0.5 }} />
              </div>
            )}
          </motion.div>
        ))}
      </AnimatePresence>

      <Panel>
        <PanelHead title="Что знает ИИ" sub="Из этих источников строятся аналитика, акции и креативы" />
        <div className="mt-3 divide-y divide-line">
          {[...files.filter((f) => !jobs.some((j) => j.name === f.name)).map((f) => ({ name: f.name, kind: f.kind, found: f.found })), ...LEGACY].map((f, i) => (
            <div key={f.name + i} className="flex items-center gap-3 py-2.5">
              <FileIcon kind={f.kind} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13.5px] font-semibold">{f.name}</div>
                <div className="truncate text-[11.5px] text-ink-3">{f.found}</div>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel>
        <PanelHead title="Брендбук" sub="ИИ держит стиль в каждом креативе" />
        <div className="mt-3 flex items-center gap-3">
          <VenueAvatar venue={d.v} size={52} ring />
          <div className="flex gap-1.5">
            {[d.v.accent, "#121316", "#faf9f6"].map((c) => (
              <span key={c} className="size-9 rounded-full shadow-[var(--shadow-hairline)]" style={{ background: c }} title={c} />
            ))}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {["Тёплый", "На «вы»", "Без канцелярита", "Эмодзи — умеренно", "Казахский + русский"].map((t) => (
            <span key={t} className="rounded-full bg-paper px-3 py-1.5 text-[12.5px]">{t}</span>
          ))}
        </div>
      </Panel>

      {/* Интеграции */}
      <h2 className="t-headline pt-3">Интеграции</h2>
      {INTEGRATIONS.map((g) => (
        <div key={g.group}>
          <h3 className="mb-1.5 mt-2 text-[12.5px] font-semibold text-ink-2">{g.group}</h3>
          <div className="divide-y divide-line overflow-hidden rounded-[20px] bg-surface shadow-[var(--shadow-hairline)]">
            {g.items.map((it) => {
              const on = connected.includes(it.id);
              const busy = pending === it.id;
              return (
                <div key={it.id} className="flex items-center gap-3 px-3.5 py-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-[11px] bg-paper text-[12px] font-bold">{it.name.slice(0, 2)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-semibold">{it.name}</span>
                    <span className="block truncate text-[11.5px] text-ink-3">{on ? `Подключено · ${it.what}` : it.what}</span>
                  </span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      if (on) {
                        studio.toggleConnect(d.v.id, it.id);
                        return;
                      }
                      setPending(it.id);
                      setTimeout(() => {
                        studio.toggleConnect(d.v.id, it.id);
                        setPending(null);
                        toast({ title: `${it.name} подключён`, body: "Демо: реальный доступ не запрашивался" });
                      }, 1100);
                    }}
                    className={cx(
                      "press flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold transition-colors",
                      on ? "bg-live-soft text-live" : "bg-ink text-white",
                    )}
                  >
                    {busy ? <Loader2 className="size-3.5 animate-spin" /> : on ? <Check className="size-3.5" strokeWidth={2.6} /> : <Plug className="size-3.5" />}
                    {busy ? "Вход…" : on ? "Вкл" : "Подключить"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      <div className="flex gap-2.5 rounded-[18px] bg-paper p-3.5 text-[12.5px] leading-snug text-ink-2">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-live" />
        Данные заведения хранятся раздельно и не используются для обучения общих моделей. Доступ сотрудников — по ролям.
      </div>
    </div>
  );
}

function FileIcon({ kind }: { kind: string }) {
  const I = kind === "Таблица" ? FileSpreadsheet : kind === "Фото" ? FileImage : FileText;
  return (
    <span className={cx("grid size-9 shrink-0 place-items-center rounded-[11px]", kind === "Таблица" ? "bg-live-soft text-live" : kind === "Фото" ? "bg-accent-soft text-accent" : "bg-brass-soft text-brass")}>
      <I className="size-4.5" strokeWidth={ICON_STROKE} />
    </span>
  );
}
