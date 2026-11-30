import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, Bookmark, Map, RotateCcw, Send, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { AI_SUGGESTIONS, askConcierge, type ConciergeAnswer } from "@/lib/ai";
import { actions } from "@/lib/store";
import { cx, haptic, shareLink, tenge } from "@/lib/utils";
import { AiMark, AppPortal, ICON_STROKE, Img, LiveChip, spring, toast, useOpen } from "./ui";

const THINKING = ["Анализирую акции и бюджет…", "Подбираю лучшие места в Астане…"];

/**
 * Единая глобальная шторка ИИ-консьержа.
 * Открывается поверх любого экрана из центральной кнопки BottomNav —
 * не перекидывает насильно на вкладку Карта, пока сам пользователь не нажмёт «На карте».
 */
export function AiSheet({
  open,
  initialQuery,
  onClose,
}: {
  open: boolean;
  initialQuery?: string;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState("");
  const [answer, setAnswer] = useState<ConciergeAnswer | null>(null);
  const [thinking, setThinking] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const openPage = useOpen();
  const navigate = useNavigate();

  function submit(text: string) {
    const t = text.trim();
    if (!t) return;
    haptic(10);
    inputRef.current?.blur();
    setAsked(t);
    setQ("");
    setAnswer(null);
    setThinking(0);
    setTimeout(() => setThinking(1), 450);
    setTimeout(() => {
      setThinking(-1);
      setAnswer(askConcierge(t));
    }, 950);
  }

  useEffect(() => {
    if (!open) return;
    if (initialQuery && initialQuery.trim()) {
      submit(initialQuery);
    } else if (!answer) {
      const t = setTimeout(() => inputRef.current?.focus(), 240);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialQuery]);

  return (
    <AppPortal>
      <AnimatePresence>
        {open && (
          <motion.div
            className="absolute inset-0 z-[125] flex items-end bg-ink/45 backdrop-blur-[4px]"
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
              className="flex h-[88%] w-full flex-col rounded-t-[30px] bg-surface shadow-[0_-24px_60px_-18px_rgb(18_19_22/0.45)]"
              style={{ paddingBottom: "calc(var(--sab) + 14px)" }}
            >
              <div className="mx-auto mt-2.5 h-1 w-9 shrink-0 rounded-full bg-stone-2" />

              {/* Шапка */}
              <div className="flex items-center gap-3 px-4 pb-3 pt-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-white shadow-[0_8px_20px_-8px_rgb(18_19_22/0.55)]">
                  <AiMark size={19} tone="dark" thinking={thinking >= 0} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="t-headline">{answer || thinking >= 0 ? "ИИ-подбор Hostess" : "Куда пойдём сегодня?"}</div>
                  <div className="text-[12px] text-ink-3">Подберу места по бюджету, поводу и скидкам</div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Закрыть"
                  className="press grid size-9 shrink-0 place-items-center rounded-full bg-stone text-ink-2"
                >
                  <X className="size-4" strokeWidth={2} />
                </button>
              </div>

              {/* Тело чата */}
              <div className="scroll-y no-scrollbar flex-1 px-4">
                {asked && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={spring.base}
                    className="ml-auto mt-3 w-fit max-w-[85%] rounded-[22px] rounded-br-[6px] bg-ink px-4 py-2.5 text-[14.5px] leading-snug text-white shadow-sm"
                  >
                    {asked}
                  </motion.div>
                )}

                <AnimatePresence mode="wait">
                  {thinking >= 0 && (
                    <motion.div
                      key={thinking}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className="mt-4 inline-flex items-center gap-2 rounded-full bg-paper px-3.5 py-2"
                    >
                      <AiMark size={14} tone="accent" thinking />
                      <span className="ai-text-shine text-[13.5px] font-medium">{THINKING[thinking]}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {answer && thinking < 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={spring.base}
                    className="mt-4 pb-4"
                  >
                    <p className="text-[15px] leading-relaxed text-ink">{answer.intro}</p>

                    <div className="-mx-4 mt-4">
                      <div className="rail gap-3 pb-1">
                        {answer.picks.map((p, i) => (
                          <motion.div
                            key={p.promo.id}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.05, ...spring.base }}
                            className="w-[236px] shrink-0 snap-start"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                haptic(6);
                                onClose();
                                openPage.promo(p.promo);
                              }}
                              className="press block w-full text-left"
                            >
                              <div className="relative overflow-hidden rounded-[18px] bg-stone">
                                <Img src={p.promo.photo} w={472} h={310} className="aspect-[16/10.5] w-full object-cover" />
                                <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2.5 py-1 text-[12.5px] font-semibold leading-none text-ink shadow-sm t-num">
                                  {p.promo.badge}
                                </span>
                                <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-full border-2 border-white bg-accent text-[11.5px] font-bold text-white shadow-sm">
                                  {i + 1}
                                </span>
                              </div>
                              <div className="mt-2 line-clamp-1 text-[14.5px] font-semibold tracking-[-0.012em] text-ink">
                                {p.promo.title}
                              </div>
                              <div className="mt-1 flex items-center gap-2">
                                <LiveChip promo={p.promo} />
                                <span className="text-[13px] font-semibold text-ink t-num">
                                  {tenge(p.promo.pricePerPerson)}
                                </span>
                              </div>
                              <div className="mt-1 text-[12px] leading-snug text-ink-2">
                                <span className="font-semibold text-ink">{p.venue.name}</span>
                                {p.reasons.length > 1 ? ` · ${p.reasons.slice(1, 3).join(" · ")}` : ""}
                              </div>
                              <div className="mt-0.5 text-[12px] font-semibold text-accent t-num">
                                ≈ {tenge(p.total)}
                                {answer.intent.people > 1 ? ` на ${answer.intent.people}` : ""}
                              </div>
                            </button>
                          </motion.div>
                        ))}
                      </div>
                    </div>

                    <p className="mt-3.5 text-[14px] leading-relaxed text-ink-2">{answer.outro}</p>

                    {/* Главные действия с подборкой */}
                    <div className="mt-4 space-y-2">
                      <button
                        type="button"
                        onClick={() => {
                          haptic(8);
                          onClose();
                          navigate(`/map?ai_q=${encodeURIComponent(asked)}`);
                        }}
                        className="press flex h-11 w-full items-center justify-center gap-2 rounded-[15px] bg-ink text-[14px] font-semibold text-white"
                      >
                        <Map className="size-4" strokeWidth={ICON_STROKE} /> Показать маршрут на карте
                      </button>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            actions.saveCollection(
                              asked,
                              answer.picks.map((p) => p.promo.id),
                            );
                            haptic(12);
                            toast({ title: "Подборка сохранена", body: "Ждёт в «Кошелёк → Сохранённое»" });
                          }}
                          className="press flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[14px] bg-paper text-[13px] font-semibold text-ink"
                        >
                          <Bookmark className="size-4" strokeWidth={ICON_STROKE} /> Сохранить
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const txt = `${asked}\n\n${answer.picks
                              .map((p, i) => `${i + 1}. ${p.venue.name} — ${p.promo.title} (${p.promo.badge})`)
                              .join("\n")}`;
                            const r = await shareLink("Подборка Hostess", txt, `${location.origin}/map`);
                            if (r === "copied") toast({ title: "Подборка скопирована" });
                          }}
                          className="press flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[14px] bg-paper text-[13px] font-semibold text-ink"
                        >
                          <Send className="size-4" strokeWidth={ICON_STROKE} /> Другу
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAnswer(null);
                            setAsked("");
                            setTimeout(() => inputRef.current?.focus(), 60);
                          }}
                          aria-label="Новый вопрос"
                          className="press grid size-10 shrink-0 place-items-center rounded-[14px] bg-paper text-ink"
                        >
                          <RotateCcw className="size-4" strokeWidth={ICON_STROKE} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}

                {!answer && thinking < 0 && (
                  <div className="mt-3 space-y-2 pb-4">
                    <div className="text-[12.5px] font-medium text-ink-3">Например, спросите:</div>
                    {AI_SUGGESTIONS.map((s, i) => (
                      <motion.button
                        key={s}
                        type="button"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.035, duration: 0.2 }}
                        onClick={() => submit(s)}
                        className="press flex w-full items-center justify-between gap-3 rounded-[18px] bg-paper px-4 py-3 text-left text-[14px] leading-snug text-ink"
                      >
                        <span>{s}</span>
                        <ArrowUp className="size-3.5 shrink-0 rotate-45 text-ink-3" />
                      </motion.button>
                    ))}
                  </div>
                )}
              </div>

              {/* Закреплённый нижний композер */}
              <div className="shrink-0 border-t border-line bg-surface px-4 pt-3">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    submit(q);
                  }}
                  className="flex items-center gap-2 rounded-full bg-paper p-1.5 pl-4 focus-within:ring-2 focus-within:ring-accent/25"
                >
                  <input
                    ref={inputRef}
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Опишите повод, бюджет и компанию…"
                    className="min-w-0 flex-1 bg-transparent text-[14.5px] text-ink placeholder:text-ink-3"
                  />
                  <button
                    type="submit"
                    disabled={!q.trim()}
                    aria-label="Отправить"
                    className={cx(
                      "press grid size-10 shrink-0 place-items-center rounded-full transition-colors",
                      q.trim() ? "bg-ink text-white" : "bg-stone text-ink-3",
                    )}
                  >
                    <ArrowUp className="size-4" strokeWidth={2.2} />
                  </button>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppPortal>
  );
}
