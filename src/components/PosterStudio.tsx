import { AnimatePresence, motion } from "motion/react";
import { Download, Sparkles, Wand2, X } from "lucide-react";
import { useState } from "react";
import type { Venue } from "@/data/types";
import { cx, haptic } from "@/lib/utils";
import { AppPortal, Img, spring, toast } from "./ui";

const PRESETS = [
  { id: "editorial", label: "Editorial", badgeBg: "bg-white text-ink", overlay: "from-black/82 via-black/22 to-black/25" },
  { id: "obsidian", label: "Elite Gold", badgeBg: "bg-[#e5b95c] text-ink", overlay: "from-[#0d0e11]/92 via-black/35 to-black/35" },
  { id: "drop", label: "Evening Drop", badgeBg: "bg-[#d97706] text-white", overlay: "from-[#271406]/88 via-black/25 to-black/20" },
] as const;

export function PosterStudioSheet({
  venue,
  open,
  onClose,
}: {
  venue: Venue;
  open: boolean;
  onClose: () => void;
}) {
  const [photoIdx, setPhotoIdx] = useState(0);
  const [preset, setPreset] = useState<(typeof PRESETS)[number]["id"]>("editorial");
  const [format, setFormat] = useState<"4:5" | "9:16">("4:5");
  const [headline, setHeadline] = useState(`Сет вечера в ${venue.name}`);
  const [badge, setBadge] = useState("−35%");

  const activePreset = PRESETS.find((p) => p.id === preset)!;

  return (
    <AppPortal>
      <AnimatePresence>
        {open && (
          <motion.div
            className="absolute inset-0 z-[120] flex items-end bg-ink/55 backdrop-blur-[4px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={spring.sheet}
            onClick={(e) => e.stopPropagation()}
            className="no-scrollbar max-h-[90%] w-full overflow-y-auto rounded-t-[30px] bg-canvas px-5 pt-4 shadow-[0_-24px_60px_-16px_rgb(0_0_0/0.45)]"
            style={{ paddingBottom: "calc(var(--sab) + 24px)" }}
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <div className="t-micro flex items-center gap-1 !text-accent">
                  <Wand2 className="size-3" /> B2B · AI Poster Studio
                </div>
                <h3 className="t-title mt-0.5">Авто-верстка постера</h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть"
                className="press grid size-9 place-items-center rounded-full bg-stone text-ink"
              >
                <X className="size-4" strokeWidth={2.2} />
              </button>
            </div>

            {/* Переключатель формата: Лента 4:5 или Stories 9:16 */}
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      haptic(5);
                      setPreset(p.id);
                    }}
                    className={cx(
                      "press shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors",
                      preset === p.id ? "bg-ink text-white" : "bg-surface text-ink-2 shadow-[var(--shadow-hairline)]",
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="flex shrink-0 rounded-full bg-stone p-0.5 text-[11.5px] font-semibold">
                {(["4:5", "9:16"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFormat(f)}
                    className={cx(
                      "rounded-full px-2.5 py-1 transition-colors",
                      format === f ? "bg-surface text-ink shadow-xs" : "text-ink-3",
                    )}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Живое превью сгенерированного постера */}
            <div className="flex justify-center">
              <motion.div
                layout
                transition={spring.base}
                style={{ ["--glow" as string]: venue.accent }}
                className={cx(
                  "poster-ambient relative overflow-hidden rounded-[26px] bg-ink text-white",
                  format === "4:5" ? "aspect-[4/4.6] w-[240px]" : "aspect-[9/15] w-[198px]",
                )}
              >
                <Img src={venue.photos[photoIdx]} w={600} h={900} eager className="size-full object-cover" />
                <div className={cx("pointer-events-none absolute inset-0 bg-gradient-to-t", activePreset.overlay)} />

                <div className="absolute inset-x-3.5 top-3.5 flex items-center justify-between">
                  <span className="t-mono text-[9.5px] tracking-[0.14em] text-white/80">HOSTESS · ASTANA</span>
                  <span className={cx("rounded-full px-2.5 py-0.5 text-[13px] font-semibold t-num", activePreset.badgeBg)}>
                    {badge}
                  </span>
                </div>

                <div className="absolute inset-x-3.5 bottom-3.5">
                  <div className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#e5b95c]">
                    {venue.name}
                  </div>
                  <div className="mt-1 text-[20px] font-semibold leading-[1.08] tracking-[-0.025em] text-balance">
                    {headline}
                  </div>
                  <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-white/16 px-2.5 py-1 text-[10.5px] font-medium backdrop-blur-md">
                    <Sparkles className="size-3 text-[#e5b95c]" /> Купон в Hostess
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Быстрый выбор фото и текста */}
            <div className="mt-4 space-y-2.5">
              <div className="flex items-center gap-2">
                {venue.photos.map((ph, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setPhotoIdx(i)}
                    className={cx(
                      "press relative size-12 overflow-hidden rounded-[12px] ring-2 transition-all",
                      photoIdx === i ? "ring-accent scale-105" : "ring-transparent opacity-70",
                    )}
                  >
                    <Img src={ph} w={120} h={120} className="size-full object-cover" />
                  </button>
                ))}
                <input
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  aria-label="Скидка"
                  className="ml-auto h-10 w-24 rounded-[12px] bg-surface px-3 text-center text-[14px] font-semibold shadow-[var(--shadow-hairline)]"
                />
              </div>

              <input
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                aria-label="Заголовок постера"
                className="h-11 w-full rounded-[14px] bg-surface px-3.5 text-[14px] font-medium shadow-[var(--shadow-hairline)]"
              />

              <button
                type="button"
                onClick={() => {
                  haptic(12);
                  toast({
                    title: `Постер ${format} готов к публикации`,
                    body: "Опубликован в ленте Hostess и сохранён для Instagram Stories",
                  });
                  onClose();
                }}
                className="press flex h-12 w-full items-center justify-center gap-2 rounded-[16px] bg-ink text-[14px] font-semibold text-white"
              >
                <Download className="size-4" /> Опубликовать в ленту и Stories
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </AppPortal>
  );
}
