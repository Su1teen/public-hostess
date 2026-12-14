import { AnimatePresence, motion } from "motion/react";
import { Check, Download, Repeat2, Send, Sparkles, Star, Wand2, ImagePlus, Loader2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { photo, type PhotoKey } from "@/data/images";
import { promosOfVenue } from "@/data/promos";
import {
  AI_COPY,
  FORMAT_LABEL,
  GALLERY_TAGS,
  PALETTES,
  TEMPLATES,
  gallery,
  type CreativeSpec,
  type Format,
  type GalleryItem,
  type GalleryTag,
  type PaletteId,
  type TemplateId,
} from "@/data/creatives";
import { DAYS, type StudioData } from "@/data/studio";
import { ICON_STROKE, TokenCoin, toast } from "@/components/ui";
import { AI_TOKEN_COST, studio, studioStore, useVenueList, type PromoDraft } from "@/lib/studioStore";
import { cx, haptic } from "@/lib/utils";
import { CreativeCanvas } from "@/components/studio/CreativeCanvas";
import { Panel, Segmented, Sheet } from "@/components/studio/kit";
import { useStudio } from "./Studio";

const compactNum = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(".", ",").replace(",0", "")}K` : String(n));

const AI_PHOTOS: Record<StudioData["vertical"], PhotoKey[]> = {
  food: ["steakFries", "brunchTable", "pizzaTop", "chefHands", "cocktailsTrio", "pancakes", "eggsAvocado", "wraps", "cafeNight"],
  service: ["spaPool", "makeup", "detailing", "carwash3", "barber", "spa2", "gaming2"],
  retail: ["clothes", "clothes2", "sneakers", "techStore", "smartphone", "laptop", "headphones"],
};

function specFromDraft(d: StudioData, draft: PromoDraft): CreativeSpec {
  const t: Record<string, TemplateId> = { slot: "happy", combo: "combo", season: "cover", unit: "swiss", price: "editorial", manual: "editorial" };
  const template = t[draft.scenario] ?? "editorial";
  const timeMeta = draft.window.match(/\d{1,2}:\d{2}.\d{1,2}:\d{2}/)?.[0]?.replace("–", "—");
  return {
    template,
    format: "4:5",
    palette: template === "happy" ? "forest" : template === "combo" ? "lime" : template === "cover" ? "noir" : "cream",
    photo: d.v.photos[0],
    brand: d.v.name,
    headline: draft.title.replace(/\s−\d+%$/, ""),
    sub: `${draft.mechanic} · ${draft.window}`,
    badge: draft.discount ? `−${Math.round(draft.discount * 100)}%` : template === "combo" ? "1+1" : "Новое",
    meta: timeMeta ?? draft.window,
  };
}

function defaultSpec(d: StudioData): CreativeSpec {
  const p = promosOfVenue(d.v.id)[0];
  return {
    template: "editorial",
    format: "4:5",
    palette: "noir",
    photo: p?.photo ?? d.v.photos[0],
    brand: d.v.name,
    headline: p?.title ?? `Вечер в ${d.v.name}`,
    sub: p?.subtitle ?? d.v.why,
    badge: p?.badge ?? "Новое",
    meta: p?.schedule ?? d.v.address,
  };
}

export default function Creatives() {
  const { d, go, handoff, consume } = useStudio();
  const drafts = useVenueList("drafts", d.v.id);
  const mine = useVenueList("creatives", d.v.id);
  const [spec, setSpec] = useState<CreativeSpec>(() => defaultSpec(d));
  const [draftId, setDraftId] = useState<string | undefined>();
  const [publishOpen, setPublishOpen] = useState(false);
  const [variantsOpen, setVariantsOpen] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [openItem, setOpenItem] = useState<GalleryItem | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const promos = promosOfVenue(d.v.id);

  // Пришли из чата ИИ / из обзора с черновиком
  useEffect(() => {
    if (handoff?.to === "creatives") {
      const dr = handoff.draftId ? studioStore.get().drafts.find((x) => x.id === handoff.draftId) : undefined;
      if (dr) {
        setSpec(specFromDraft(d, dr));
        setDraftId(dr.id);
      }
      consume();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (patch: Partial<CreativeSpec>) => setSpec((s) => ({ ...s, ...patch }));
  const tpl = TEMPLATES.find((t) => t.id === spec.template)!;

  const remix = (it: GalleryItem) => {
    const p = promos[0];
    setSpec({
      ...it.spec,
      brand: d.v.name,
      photo: d.v.photos[0],
      headline: p?.title ?? it.spec.headline,
      sub: p?.subtitle ?? it.spec.sub,
      badge: p?.badge ?? it.spec.badge,
      meta: it.spec.template === "happy" ? `${d.slowSlot.from}:00—${d.slowSlot.to}:00` : p?.schedule ?? it.spec.meta,
      items: it.spec.items ? d.menu.slice(0, it.spec.items.length).map((m) => ({ name: m.name, price: `${m.price.toLocaleString("ru-RU")} ₸` })) : undefined,
    });
    setOpenItem(null);
    toast({ title: `Шаблон «${TEMPLATES.find((t) => t.id === it.spec.template)?.name}» применён`, body: "Подставили ваше фото, акцию и цены" });
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="space-y-3 px-4 pb-16 pt-4" ref={top}>
      {/* Источник: черновики из чата + акции в Hostess */}
      <div className="rail -mx-4 gap-1.5 px-4">
        {drafts.map((x) => (
          <SourceChip
            key={x.id}
            active={draftId === x.id}
            label={x.title}
            note="черновик"
            onClick={() => {
              setDraftId(x.id);
              setSpec(specFromDraft(d, x));
            }}
          />
        ))}
        {promos.slice(0, 4).map((p) => (
          <SourceChip
            key={p.id}
            active={!draftId && spec.headline === p.title}
            label={p.title}
            note="в Hostess"
            onClick={() => {
              setDraftId(undefined);
              set({ headline: p.title, sub: p.subtitle, badge: p.badge, photo: p.photo, meta: p.schedule });
            }}
          />
        ))}
      </div>

      {/* Превью */}
      <Panel className="!p-3">
        <div className="mx-auto" style={{ maxWidth: spec.format === "9:16" ? 228 : spec.format === "1:1" ? 300 : 280 }}>
          <motion.div key={spec.template + spec.format + spec.palette} initial={{ opacity: 0.4, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}>
            <CreativeCanvas spec={spec} className="shadow-[0_20px_40px_-20px_rgb(18_19_22/0.45)]" />
          </motion.div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 px-1">
          <div className="min-w-0">
            <div className="truncate text-[14px] font-semibold">{tpl.name}</div>
            <div className="truncate text-[12px] text-ink-3">{tpl.best}</div>
          </div>
          <Segmented
            value={spec.format}
            onChange={(f: Format) => set({ format: f })}
            layoutId="cr-format"
            className="shrink-0"
            options={(["4:5", "9:16", "1:1"] as Format[]).map((f) => ({ id: f, label: f }))}
          />
        </div>
      </Panel>

      {/* Шаблоны — живые миниатюры с вашим текстом */}
      <div>
        <h2 className="t-headline mb-2 mt-4">Шаблоны</h2>
        <div className="rail -mx-4 gap-2 px-4 pb-1">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                haptic(5);
                set({ template: t.id, format: t.formats.includes(spec.format) ? spec.format : t.formats[0] });
              }}
              className={cx("press w-[96px] shrink-0 text-left")}
              aria-pressed={spec.template === t.id}
            >
              <div className={cx("overflow-hidden rounded-[12px] ring-2 ring-offset-2 ring-offset-canvas transition-shadow", spec.template === t.id ? "ring-ink" : "ring-transparent")}>
                <CreativeCanvas spec={{ ...spec, template: t.id, format: "4:5" }} photoWidth={220} rounded={false} />
              </div>
              <div className={cx("mt-1.5 truncate text-[12px]", spec.template === t.id ? "font-semibold text-ink" : "text-ink-2")}>{t.name}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Палитра и фото */}
      <Panel>
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-semibold">Палитра</span>
          <span className="text-[12px] text-ink-3">{PALETTES[spec.palette].name}</span>
        </div>
        <div className="mt-2 flex gap-2">
          {(Object.keys(PALETTES) as PaletteId[]).map((k) => (
            <button
              key={k}
              type="button"
              aria-label={PALETTES[k].name}
              onClick={() => set({ palette: k })}
              className={cx("press relative size-9 overflow-hidden rounded-full ring-2 ring-offset-2 ring-offset-surface", spec.palette === k ? "ring-ink" : "ring-transparent")}
              style={{ background: PALETTES[k].bg }}
            >
              <span className="absolute bottom-0 right-0 size-4 rounded-tl-full" style={{ background: PALETTES[k].accent }} />
            </button>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between">
          <span className="text-[13px] font-semibold">Фото</span>
          <button
            type="button"
            onClick={() => {
              if (!studio.spendTokens(d.v.id, AI_TOKEN_COST, "ИИ-фото для креатива", "creative")) {
                toast({ title: "Недостаточно токенов", body: `Нужно ${AI_TOKEN_COST} токенов. Пополните баланс.` });
                go("billing");
                return;
              }
              setPhotoOpen(true);
            }}
            className="press inline-flex items-center gap-1.5 rounded-full bg-[#f9ebef] px-2.5 py-1 text-[12px] font-semibold text-[#800020] t-num"
          >
            <ImagePlus className="size-3.5" /> ИИ-фото · <TokenCoin size={13} /> {AI_TOKEN_COST}
          </button>
        </div>
        <div className="rail -mx-4 mt-2 gap-2 px-4">
          {[...new Set([...d.v.photos, ...promos.map((p) => p.photo)])].slice(0, 8).map((ph) => (
            <button
              key={ph}
              type="button"
              onClick={() => set({ photo: ph })}
              className={cx("press size-16 shrink-0 overflow-hidden rounded-[12px] ring-2 ring-offset-2 ring-offset-surface", spec.photo === ph ? "ring-ink" : "ring-transparent")}
            >
              <img src={`${ph}?auto=format&fit=crop&w=128&h=128&q=60`} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      </Panel>

      {/* Тексты */}
      <Panel>
        <div className="space-y-2.5">
          <Field label="Заголовок" value={spec.headline} onChange={(x) => set({ headline: x })} max={40} />
          <Field label="Подзаголовок" value={spec.sub} onChange={(x) => set({ sub: x })} max={70} />
          <div className="grid grid-cols-2 gap-2">
            <Field label="Бейдж" value={spec.badge ?? ""} onChange={(x) => set({ badge: x })} max={10} />
            <Field label="Время / дата" value={spec.meta ?? ""} onChange={(x) => set({ meta: x })} max={24} />
          </div>
        </div>
      </Panel>

      {/* Действия */}
      <div className="grid grid-cols-[1fr_1fr] gap-2 pt-1">
        <button
          type="button"
          onClick={() => {
            if (!studio.spendTokens(d.v.id, AI_TOKEN_COST, "ИИ-варианты креатива", "creative")) {
              toast({ title: "Недостаточно токенов", body: `Нужно ${AI_TOKEN_COST} токенов. Пополните баланс.` });
              go("billing");
              return;
            }
            setVariantsOpen(true);
          }}
          className="press border-beam flex h-12 items-center justify-center gap-1.5 rounded-[16px] bg-surface px-2 text-[13.5px] font-semibold shadow-[var(--shadow-soft)]"
        >
          <Wand2 className="size-4 shrink-0" strokeWidth={ICON_STROKE} />
          <span>ИИ-варианты</span>
          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#f9ebef] px-1.5 py-0.5 text-[11px] font-semibold text-[#800020] t-num">
            <TokenCoin size={12} /> {AI_TOKEN_COST}
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            studio.saveCreative(d.v.id, spec, draftId);
            toast({ title: "Креатив сохранён", body: "Он в «Моих креативах» ниже" });
          }}
          className="press flex h-12 items-center justify-center gap-2 rounded-[16px] bg-surface text-[14px] font-semibold shadow-[var(--shadow-soft)]"
        >
          <Download className="size-4" strokeWidth={ICON_STROKE} /> Сохранить
        </button>
        <button
          type="button"
          onClick={() => setPublishOpen(true)}
          className="press col-span-2 flex h-13 items-center justify-center gap-2 rounded-[16px] bg-ink py-3.5 text-[15px] font-semibold text-white"
        >
          <Send className="size-4" /> Опубликовать
        </button>
      </div>

      {mine.length > 0 && (
        <div>
          <h2 className="t-headline mb-2 mt-5">Мои креативы</h2>
          <div className="rail -mx-4 gap-2 px-4">
            {mine.map((c) => (
              <button key={c.id} type="button" onClick={() => setSpec(c.spec)} className="press w-[104px] shrink-0">
                <CreativeCanvas spec={{ ...c.spec, format: "4:5" }} photoWidth={220} />
              </button>
            ))}
          </div>
        </div>
      )}

      <Gallery onOpen={setOpenItem} />

      <VariantsSheet open={variantsOpen} onClose={() => setVariantsOpen(false)} d={d} base={spec} draftScenario={drafts.find((x) => x.id === draftId)?.scenario} onPick={(s) => { setSpec(s); setVariantsOpen(false); }} />
      <PhotoSheet open={photoOpen} onClose={() => setPhotoOpen(false)} d={d} onPick={(ph) => { set({ photo: ph }); setPhotoOpen(false); }} />
      <PublishSheet open={publishOpen} onClose={() => setPublishOpen(false)} d={d} spec={spec} draftId={draftId} />
      <Sheet open={!!openItem} onClose={() => setOpenItem(null)} title={openItem?.spec.brand ?? ""}>
        {openItem && <GalleryDetail it={openItem} onRemix={() => remix(openItem)} venueName={d.v.name} />}
      </Sheet>
    </div>
  );
}

function SourceChip({ label, note, active, onClick }: { label: string; note: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        "press flex h-10 max-w-[220px] shrink-0 items-center gap-2 rounded-full pl-3.5 pr-3 text-[13px] font-semibold transition-colors",
        active ? "bg-ink text-white" : "bg-surface text-ink shadow-[var(--shadow-hairline)]",
      )}
    >
      <span className="truncate">{label}</span>
      <span className={cx("shrink-0 text-[11px] font-medium", active ? "text-white/60" : "text-ink-3")}>{note}</span>
    </button>
  );
}

function Field({ label, value, onChange, max }: { label: string; value: string; onChange: (v: string) => void; max: number }) {
  return (
    <label className="block">
      <span className="flex justify-between text-[12px] text-ink-3">
        <span>{label}</span>
        <span className="t-num">{value.length}/{max}</span>
      </span>
      <input
        value={value}
        maxLength={max}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 h-11 w-full rounded-[12px] bg-paper px-3 text-[15px] outline-none ring-accent transition-shadow focus:ring-2"
      />
    </label>
  );
}

/* ─── ИИ-варианты: 4 макета с разными шаблонами и текстами ─ */
function VariantsSheet({
  open,
  onClose,
  d,
  base,
  draftScenario,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  d: StudioData;
  base: CreativeSpec;
  draftScenario?: string;
  onPick: (s: CreativeSpec) => void;
}) {
  const [seed, setSeed] = useState(0);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!open) return;
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 1600);
    return () => clearTimeout(t);
  }, [open, seed]);
  const variants = useMemo(() => {
    const copies = AI_COPY[draftScenario ?? ""] ?? AI_COPY.default;
    const tpls: TemplateId[] = ["editorial", "swiss", "cover", "happy", "combo", "film", "ticket", "countdown"];
    const pals: PaletteId[] = ["noir", "cream", "tomato", "forest", "cobalt", "blush", "sand", "lime"];
    return Array.from({ length: 4 }, (_, i) => {
      const k = i + seed * 4;
      const c = copies[k % copies.length];
      const t = tpls[(k * 3 + 1) % tpls.length];
      return {
        ...base,
        template: t,
        format: (t === "countdown" ? "9:16" : "4:5") as Format,
        palette: pals[(k * 5 + 2) % pals.length],
        headline: c.headline,
        sub: c.sub,
        meta: t === "happy" ? `${d.slowSlot.from}:00—${d.slowSlot.to}:00` : t === "countdown" ? "02:14:36" : base.meta,
        photo: k % 2 ? d.v.photos[k % d.v.photos.length] : base.photo,
      };
    });
  }, [seed, base, d, draftScenario]);

  return (
    <Sheet open={open} onClose={onClose} title="ИИ-варианты" tall>
      <p className="t-caption -mt-1">По вашей акции, фото и брендбуку. Нажмите вариант, чтобы взять его в работу.</p>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        {variants.map((s, i) =>
          loading ? (
            <div key={i} className="skeleton aspect-[4/5] rounded-[14px]" />
          ) : (
            <motion.button
              key={`${seed}-${i}`}
              type="button"
              onClick={() => onPick(s)}
              initial={{ opacity: 0, scale: 0.96, filter: "blur(6px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              transition={{ delay: i * 0.08, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="press text-left"
            >
              <CreativeCanvas spec={{ ...s, format: "4:5" }} photoWidth={360} />
              <div className="mt-1 truncate text-[12px] text-ink-2">{TEMPLATES.find((t) => t.id === s.template)?.name} · {PALETTES[s.palette].name}</div>
            </motion.button>
          ),
        )}
      </div>
      <button
        type="button"
        disabled={loading}
        onClick={() => setSeed((x) => x + 1)}
        className="press mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[16px] bg-ink text-[14.5px] font-semibold text-white disabled:opacity-50"
      >
        {loading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
        {loading ? "Генерирую…" : "Ещё 4 варианта"}
      </button>
    </Sheet>
  );
}

/* ─── ИИ-фото по описанию (демо: подбор из библиотеки) ──── */
function PhotoSheet({ open, onClose, d, onPick }: { open: boolean; onClose: () => void; d: StudioData; onPick: (url: string) => void }) {
  const presets =
    d.vertical === "food"
      ? ["Блюдо крупным планом, тёмный фон, тёплый свет", "Стол на компанию сверху", "Коктейли на барной стойке вечером"]
      : d.vertical === "service"
        ? ["Мастер за работой, мягкий свет", "Интерьер зала без людей", "Результат «до и после»"]
        : ["Образ на модели в городе", "Вешалка с коллекцией, минимализм", "Детали ткани крупно"];
  const [prompt, setPrompt] = useState(presets[0]);
  const [state, setState] = useState<"idle" | "gen" | "done">("idle");
  const [seed, setSeed] = useState(0);
  const pool = AI_PHOTOS[d.vertical];
  const results = [0, 1, 2, 3].map((i) => photo(pool[(i + seed * 2) % pool.length]));
  return (
    <Sheet open={open} onClose={onClose} title="ИИ-фото">
      <p className="t-caption -mt-1">Опишите кадр — сгенерируем 4 варианта в стиле вашего заведения.</p>
      <textarea
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        rows={2}
        className="mt-3 w-full resize-none rounded-[14px] bg-surface p-3 text-[15px] shadow-[var(--shadow-hairline)] outline-none focus:ring-2 focus:ring-accent"
      />
      <div className="rail -mx-5 mt-2 gap-1.5 px-5">
        {presets.map((p) => (
          <button key={p} type="button" onClick={() => setPrompt(p)} className="press h-8 shrink-0 rounded-full bg-stone px-3 text-[12px] font-medium">
            {p}
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled={state === "gen" || !prompt.trim()}
        onClick={() => {
          setState("gen");
          setSeed((x) => x + 1);
          setTimeout(() => setState("done"), 1800);
        }}
        className="press mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-[16px] bg-ink text-[14.5px] font-semibold text-white disabled:opacity-50"
      >
        {state === "gen" ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
        {state === "gen" ? "Генерирую…" : "Сгенерировать · 40 кредитов"}
      </button>
      {state !== "idle" && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {results.map((u, i) =>
            state === "gen" ? (
              <div key={i} className="skeleton aspect-square rounded-[14px]" />
            ) : (
              <motion.button
                key={u + i}
                type="button"
                onClick={() => onPick(u)}
                initial={{ opacity: 0, filter: "blur(10px)" }}
                animate={{ opacity: 1, filter: "blur(0px)" }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
                className="press relative aspect-square overflow-hidden rounded-[14px]"
              >
                <img src={`${u}?auto=format&fit=crop&w=360&h=360&q=70`} alt="" className="size-full object-cover" />
                <span className="absolute left-2 top-2 rounded-full bg-black/55 px-2 py-0.5 text-[10.5px] font-semibold text-white backdrop-blur">ИИ</span>
              </motion.button>
            ),
          )}
        </div>
      )}
    </Sheet>
  );
}

/* ─── Публикация по каналам (демо Meta Graph API и др.) ─── */
const CHANNELS = [
  { id: "ig", name: "Instagram · пост", api: "Meta Graph API", formats: ["4:5", "1:1"] },
  { id: "igs", name: "Instagram · сторис", api: "Meta Graph API", formats: ["9:16"] },
  { id: "fb", name: "Facebook", api: "Meta Graph API", formats: ["4:5", "1:1"] },
  { id: "tg", name: "Telegram-канал", api: "Bot API", formats: ["4:5", "1:1", "9:16"] },
  { id: "tt", name: "TikTok", api: "Content Posting API", formats: ["9:16"] },
  { id: "gis", name: "2ГИС · карточка", api: "2ГИС Бизнес", formats: ["4:5", "1:1"] },
  { id: "hostess", name: "Лента Hostess", api: "Hostess", formats: ["4:5", "9:16", "1:1"] },
] as const;

function PublishSheet({ open, onClose, d, spec, draftId }: { open: boolean; onClose: () => void; d: StudioData; spec: CreativeSpec; draftId?: string }) {
  const fits = (c: (typeof CHANNELS)[number]) => (c.formats as readonly string[]).includes(spec.format);
  const [sel, setSel] = useState<string[]>([]);
  const [when, setWhen] = useState<"now" | "best">("best");
  const [phase, setPhase] = useState<"edit" | "sending" | "done">("edit");
  const [step, setStep] = useState(0);
  const best = `${DAYS[(d.peakSlot.day + 6) % 7]}, ${Math.max(11, d.peakSlot.hour - 2)}:30`;
  const tag = d.v.cuisine.split("·")[0].trim().toLowerCase().replace(/[^a-zа-яё0-9]/gi, "");
  const [caption, setCaption] = useState("");

  useEffect(() => {
    if (!open) return;
    setSel(CHANNELS.filter(fits).map((c) => c.id).filter((x) => x !== "fb"));
    setPhase("edit");
    setStep(0);
    setCaption(`${spec.headline}\n${spec.sub}\n\n📍 ${d.v.address}\nБронь — в Hostess, ссылка в профиле\n\n#астана #hostess #${tag}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const chosen = CHANNELS.filter((c) => sel.includes(c.id));
  const STEPS = ["Загружаю медиа", "Создаю контейнер публикации", when === "now" ? "Публикую" : "Ставлю в расписание"];

  const send = () => {
    haptic(12);
    setPhase("sending");
    let s = 0;
    const tick = () => {
      s++;
      setStep(s);
      if (s < STEPS.length * chosen.length) setTimeout(tick, 260);
      else {
        const saved = studio.saveCreative(d.v.id, spec, draftId);
        studio.publish({ venueId: d.v.id, creativeId: saved.id, spec, channels: chosen.map((c) => c.name.split(" ·")[0]), caption, when: when === "now" ? "опубликовано" : `в ${best}` });
        if (draftId) studio.setDraftStatus(draftId, when === "now" ? "live" : "scheduled");
        setPhase("done");
      }
    };
    setTimeout(tick, 300);
  };

  return (
    <Sheet open={open} onClose={onClose} title={phase === "done" ? "Готово" : "Публикация"} tall>
      {phase === "edit" && (
        <>
          <div className="flex gap-3">
            <div className="w-[92px] shrink-0">
              <CreativeCanvas spec={spec} photoWidth={240} />
            </div>
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              rows={7}
              aria-label="Подпись к публикации"
              className="min-w-0 flex-1 resize-none rounded-[14px] bg-surface p-2.5 text-[13px] leading-snug shadow-[var(--shadow-hairline)] outline-none focus:ring-2 focus:ring-accent"
            />
          </div>

          <h4 className="mb-2 mt-5 text-[13px] font-semibold">Куда</h4>
          <div className="divide-y divide-line overflow-hidden rounded-[18px] bg-surface shadow-[var(--shadow-hairline)]">
            {CHANNELS.map((c) => {
              const ok = fits(c);
              const on = sel.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  disabled={!ok}
                  onClick={() => setSel((x) => (on ? x.filter((y) => y !== c.id) : [...x, c.id]))}
                  className="flex w-full items-center gap-3 px-3.5 py-3 text-left disabled:opacity-40"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-semibold">{c.name}</span>
                    <span className="block text-[11.5px] text-ink-3">{ok ? c.api : `Нужен формат ${c.formats.join(" / ")}`}</span>
                  </span>
                  <span className={cx("grid size-6 place-items-center rounded-full transition-colors", on && ok ? "bg-ink text-white" : "bg-stone")}>
                    {on && ok && <Check className="size-3.5" strokeWidth={3} />}
                  </span>
                </button>
              );
            })}
          </div>

          <h4 className="mb-2 mt-5 text-[13px] font-semibold">Когда</h4>
          <Segmented
            value={when}
            onChange={setWhen}
            layoutId="pub-when"
            options={[
              { id: "best", label: `ИИ: ${best}` },
              { id: "now", label: "Сейчас" },
            ]}
          />
          <p className="mt-2 text-[12px] text-ink-3">Лучшее время — за 2 часа до пика загрузки: так гости успевают забронировать.</p>

          <button
            type="button"
            disabled={!chosen.length}
            onClick={send}
            className="press mt-5 flex h-13 w-full items-center justify-center gap-2 rounded-[16px] bg-ink py-3.5 text-[15px] font-semibold text-white disabled:opacity-40"
          >
            <Send className="size-4" /> {when === "now" ? "Опубликовать" : "Запланировать"} · {chosen.length}
          </button>
          <p className="mt-2 text-center text-[11.5px] text-ink-3">Демо: соцсети не подключены, публикация имитируется</p>
        </>
      )}

      {phase !== "edit" && (
        <div className="space-y-2 pt-1">
          {chosen.map((c, ci) => {
            const doneSteps = Math.max(0, Math.min(STEPS.length, step - ci * STEPS.length));
            const finished = doneSteps >= STEPS.length;
            return (
              <div key={c.id} className="rounded-[16px] bg-surface p-3 shadow-[var(--shadow-hairline)]">
                <div className="flex items-center justify-between">
                  <span className="text-[14px] font-semibold">{c.name}</span>
                  {finished ? (
                    <span className="flex items-center gap-1 text-[12px] font-semibold text-live">
                      <Check className="size-3.5" strokeWidth={3} /> {when === "now" ? "Опубликовано" : best}
                    </span>
                  ) : doneSteps > 0 ? (
                    <Loader2 className="size-4 animate-spin text-ink-3" />
                  ) : (
                    <span className="text-[12px] text-ink-3">в очереди</span>
                  )}
                </div>
                <div className="mt-1 text-[11.5px] text-ink-3">{finished ? c.api : STEPS[Math.min(doneSteps, STEPS.length - 1)]}</div>
              </div>
            );
          })}
          <AnimatePresence>
            {phase === "done" && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="pt-3">
                <p className="text-[14px] leading-snug text-ink-2">
                  Статистика по публикациям появится во вкладке «Маркетинг», акция — в «Обзоре».
                </p>
                <button type="button" onClick={onClose} className="press mt-3 flex h-12 w-full items-center justify-center rounded-[16px] bg-ink text-[14.5px] font-semibold text-white">
                  Готово
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </Sheet>
  );
}

/* ─── Галерея «Тренды Hostess» ──────────────────────────── */
function Gallery({ onOpen }: { onOpen: (it: GalleryItem) => void }) {
  const [tag, setTag] = useState<GalleryTag | "all">("all");
  const list = gallery.filter((g) => tag === "all" || g.tags.includes(tag));
  const cols: GalleryItem[][] = [[], []];
  const heights = [0, 0];
  list.forEach((it) => {
    const h = it.spec.format === "9:16" ? 1.78 : it.spec.format === "1:1" ? 1 : 1.25;
    const c = heights[0] <= heights[1] ? 0 : 1;
    cols[c].push(it);
    heights[c] += h;
  });
  return (
    <section className="pt-6">
      <h2 className="t-display">Тренды Hostess</h2>
      <p className="t-caption mt-1">Креативы, которые залетели у заведений Астаны. Повторите любой в один тап — со своим фото и ценами.</p>
      <div className="rail -mx-4 mt-3 gap-1.5 px-4">
        {GALLERY_TAGS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTag(t.id)}
            className={cx(
              "press h-9 shrink-0 whitespace-nowrap rounded-full px-3.5 text-[13px] font-semibold transition-colors",
              tag === t.id ? "bg-ink text-white" : "bg-surface text-ink-2 shadow-[var(--shadow-hairline)]",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {cols.map((col, ci) => (
          <div key={ci} className="flex flex-col gap-2">
            <AnimatePresence mode="popLayout">
              {col.map((it) => (
                <motion.button
                  layout
                  key={it.id}
                  type="button"
                  onClick={() => onOpen(it)}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                  className="press relative text-left"
                >
                  <CreativeCanvas spec={it.spec} photoWidth={420} />
                  <span className="mt-1.5 flex items-center gap-2 px-0.5 text-[11.5px] text-ink-3 t-num">
                    <span className="flex items-center gap-0.5 font-semibold text-ink">
                      <Repeat2 className="size-3.5" /> {compactNum(it.uses)}
                    </span>
                    <span className="flex items-center gap-0.5">
                      <Sparkles className="size-3" /> {it.credits}
                    </span>
                    {it.popular && (
                      <span className="ml-auto flex items-center gap-0.5 font-semibold text-ink">
                        <Star className="size-3 fill-ink" strokeWidth={0} /> Топ
                      </span>
                    )}
                  </span>
                </motion.button>
              ))}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </section>
  );
}

function GalleryDetail({ it, onRemix, venueName }: { it: GalleryItem; onRemix: () => void; venueName: string }) {
  const t = TEMPLATES.find((x) => x.id === it.spec.template)!;
  return (
    <div>
      <div className="mx-auto" style={{ maxWidth: it.spec.format === "9:16" ? 250 : 320 }}>
        <CreativeCanvas spec={it.spec} photoWidth={720} className="shadow-[0_24px_48px_-24px_rgb(18_19_22/0.5)]" />
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-[14px] bg-surface p-2.5 shadow-[var(--shadow-hairline)]">
          <div className="text-[15px] font-semibold t-num">{compactNum(it.uses)}</div>
          <div className="text-[11px] text-ink-3">повторений</div>
        </div>
        <div className="rounded-[14px] bg-surface p-2.5 shadow-[var(--shadow-hairline)]">
          <div className="text-[15px] font-semibold">{t.name}</div>
          <div className="text-[11px] text-ink-3">{FORMAT_LABEL[it.spec.format]}</div>
        </div>
        <div className="rounded-[14px] bg-surface p-2.5 shadow-[var(--shadow-hairline)]">
          <div className="text-[15px] font-semibold t-num">{it.credits}</div>
          <div className="text-[11px] text-ink-3">кредитов</div>
        </div>
      </div>
      <div className="mt-3 rounded-[16px] bg-live-soft px-3.5 py-3 text-[13.5px] leading-snug text-[#0b6b3e]">
        <b>Результат:</b> {it.result}
      </div>
      <p className="mt-3 text-[12px] text-ink-3">Пример на платформе Hostess · {it.author}. Фото — Unsplash.</p>
      <button type="button" onClick={onRemix} className="press mt-4 flex h-13 w-full items-center justify-center gap-2 rounded-[16px] bg-ink py-3.5 text-[15px] font-semibold text-white">
        <Wand2 className="size-4" /> Повторить для {venueName}
      </button>
    </div>
  );
}
