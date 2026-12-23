import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeftRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  ExternalLink,
  Link2,
  Pause,
  Play,
  Plus,
  Send,
  Square,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { venueById, venues } from "@/data/venues";
import { studioFor } from "@/data/studio";
import { CreativeCanvas } from "@/components/studio/CreativeCanvas";
import { mln } from "@/components/studio/kit";
import { AppPortal, HostessWordmark, ICON_STROKE, ProgressiveBlur, VenueAvatar, spring, toast } from "@/components/ui";
import { actions, liveFollowersCount, userStore } from "@/lib/store";
import {
  applyVenueOverride,
  bizActions,
  businessStore,
  formatDuration,
  POST_STAGES,
  isoDateOffset,
  useVenueScheduledPosts,
  type PostStatus,
} from "@/lib/businessStore";
import { compact, cx, haptic, tenge } from "@/lib/utils";

const QUICK_DEMO_VENUES = ["pech", "panorama-18", "qazaq-republic", "nike-mega", "adidas-keruen", "orangery", "sky-360"];

const WEEKDAYS = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];

/** Основной путь поста для мини-прогресса (пауза рисуется как «В ленте»). */
const PIPELINE: PostStatus[] = ["draft", "review", "scheduled", "live", "ended"];
/** Порядок в списке «Все»: то, что требует внимания, — выше. */
const PIPELINE_ORDER: Record<PostStatus, number> = { review: 0, draft: 1, live: 2, paused: 3, scheduled: 4, ended: 5 };
const STATUS_PILL: Record<PostStatus, string> = {
  draft: "bg-stone text-ink-2",
  review: "bg-[#fef3c7] text-[#92400e]",
  scheduled: "bg-[#f9ebef] text-[#800020]",
  live: "bg-live-soft text-live",
  paused: "bg-stone text-ink-3",
  ended: "bg-stone text-ink-3",
};
const STATUS_DOT: Record<PostStatus, string> = {
  draft: "bg-ink-3",
  review: "bg-[#d97706]",
  scheduled: "bg-[#800020]",
  live: "bg-live",
  paused: "bg-ink-3",
  ended: "bg-stone-2",
};

function ActionBtn({ children, onClick, primary }: { children: React.ReactNode; onClick: () => void; primary?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => {
        haptic(6);
        onClick();
      }}
      className={cx(
        "press inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold",
        primary ? "bg-ink text-white" : "bg-surface text-ink shadow-[var(--shadow-hairline)]",
      )}
    >
      {children}
    </button>
  );
}

function next7Days() {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return {
      iso: isoDateOffset(i),
      dayShort: i === 0 ? "Сег" : WEEKDAYS[d.getDay()],
      dateNum: d.getDate(),
      label: i === 0 ? "Сегодня" : i === 1 ? "Завтра" : d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" }),
    };
  });
}

export function BusinessDashboard({
  onOpenAi,
  embedded = false,
  onCreatePost,
}: {
  onOpenAi: (scenario?: string) => void;
  embedded?: boolean;
  onCreatePost?: () => void;
}) {
  const navigate = useNavigate();
  const activeVenueId = businessStore.use((s) => s.activeVenueId);
  const overrides = businessStore.use((s) => s.overrides);
  const subs = userStore.use((s) => s.subscriptions);
  const allBookings = userStore.use((s) => s.bookings);
  const [selectedDay, setSelectedDay] = useState<string | "all">("all");
  const [switcherOpen, setSwitcherOpen] = useState(false);

  const rawVenue = venueById[activeVenueId] ?? venues[0];
  const venue = applyVenueOverride(rawVenue, overrides);
  const studioData = useMemo(() => studioFor(venue), [venue]);
  const followers = liveFollowersCount(venue, subs);
  const queue = useVenueScheduledPosts(venue.id);
  const days = useMemo(() => next7Days(), []);

  const venueBookings = useMemo(
    () => allBookings.filter((b) => b.venueId === venue.id && b.status !== "declined"),
    [allBookings, venue.id],
  );

  const [stage, setStage] = useState<PostStatus | "all">("all");
  const dayQueue = useMemo(
    () => (selectedDay === "all" ? queue : queue.filter((p) => p.dateIso === selectedDay)),
    [queue, selectedDay],
  );
  const filteredQueue = useMemo(
    () =>
      (stage === "all" ? dayQueue : dayQueue.filter((p) => p.status === stage)).sort(
        (a, b) => PIPELINE_ORDER[a.status] - PIPELINE_ORDER[b.status] || a.dateIso.localeCompare(b.dateIso),
      ),
    [dayQueue, stage],
  );

  const content = (
    <div className={cx("space-y-6", embedded ? "pt-1" : "px-5 pt-2")}>
      {/* Компактная сводка дня */}
          <div className="grid grid-cols-3 divide-x divide-line rounded-[22px] bg-surface py-3.5 text-center shadow-[var(--shadow-hairline)]">
            <button type="button" onClick={() => navigate("/biz/analytics")} className="press px-2">
              <div className="text-[17px] font-semibold tracking-[-0.02em] text-ink t-num">
                {mln(studioData.kpi.revenueMonth)}
              </div>
              <div className="mt-0.5 text-[11.5px] text-ink-3">Выручка</div>
            </button>
            <button type="button" onClick={() => navigate("/biz/profile")} className="press px-2">
              <div className="text-[17px] font-semibold tracking-[-0.02em] text-[#800020] t-num">
                {compact(followers)}
              </div>
              <div className="mt-0.5 text-[11.5px] text-ink-3">Подписчиков</div>
            </button>
            <button type="button" onClick={() => onOpenAi("slot")} className="press px-2">
              <div className="text-[17px] font-semibold tracking-[-0.02em] text-live t-num">
                {studioData.kpi.romi.toFixed(1)}×
              </div>
              <div className="mt-0.5 text-[11.5px] text-ink-3">ROMI</div>
            </button>
          </div>

          {/* 1. Очередь публикаций / Календарь запланированных постов */}
          <section>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="t-title">Очередь постов</h2>
              <button
                type="button"
                onClick={() => {
                  haptic(6);
                  if (onCreatePost) onCreatePost();
                  else navigate("/biz/creatives?create=post");
                }}
                className="press inline-flex h-8 items-center gap-1 rounded-full bg-ink px-3 text-[12px] font-semibold text-white"
              >
                <Plus className="size-3.5" strokeWidth={2.4} />
                Создать
              </button>
            </div>

            {/* Календарь на 7 дней */}
            <div className="rounded-[22px] bg-surface p-3 shadow-[var(--shadow-soft)]">
              <div className="rail -mx-3 gap-1.5 px-3">
                <button
                  type="button"
                  onClick={() => {
                    haptic(4);
                    setSelectedDay("all");
                  }}
                  className={cx(
                    "press flex h-[60px] w-[52px] shrink-0 flex-col items-center justify-center rounded-[15px] text-center transition-colors",
                    selectedDay === "all" ? "bg-ink text-white" : "bg-paper text-ink-2",
                  )}
                >
                  <span className="text-[11px] font-medium opacity-75">Все</span>
                  <span className="mt-0.5 text-[15px] font-semibold t-num">{queue.length}</span>
                </button>
                {days.map((d) => {
                  const count = queue.filter((p) => p.dateIso === d.iso).length;
                  const on = selectedDay === d.iso;
                  return (
                    <button
                      key={d.iso}
                      type="button"
                      onClick={() => {
                        haptic(4);
                        setSelectedDay(d.iso);
                      }}
                      className={cx(
                        "press flex h-[60px] w-[50px] shrink-0 flex-col items-center justify-center rounded-[15px] text-center transition-colors",
                        on ? "bg-ink text-white" : "bg-paper text-ink",
                      )}
                    >
                      <span className={cx("text-[10.5px] font-medium", on ? "text-white/70" : "text-ink-3")}>
                        {d.dayShort}
                      </span>
                      <span className="mt-0.5 text-[15px] font-semibold t-num">{d.dateNum}</span>
                      <span className="mt-1 flex h-1.5 items-center gap-0.5">
                        {count > 0 &&
                          Array.from({ length: Math.min(3, count) }, (_, idx) => (
                            <span
                              key={idx}
                              className={cx("size-1.5 rounded-full", on ? "bg-[#e5b95c]" : "bg-[#800020]")}
                            />
                          ))}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Этапы публикации: фильтр по статусу (как в Meta Business Suite) */}
              <div className="rail -mx-3 mt-3 gap-1.5 border-t border-line px-3 pt-3">
                {(["all", ...POST_STAGES.map((st) => st.id)] as const).map((id) => {
                  const count = id === "all" ? dayQueue.length : dayQueue.filter((p) => p.status === id).length;
                  if (id !== "all" && count === 0) return null;
                  const on = stage === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        haptic(4);
                        setStage(id);
                      }}
                      className={cx(
                        "press inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold transition-colors",
                        on ? "bg-ink text-white" : "bg-paper text-ink-2",
                      )}
                    >
                      {id !== "all" && <span className={cx("size-1.5 rounded-full", STATUS_DOT[id])} />}
                      {id === "all" ? "Все" : POST_STAGES.find((st) => st.id === id)!.label}
                      <span className={cx("t-num", on ? "text-white/70" : "text-ink-3")}>{count}</span>
                    </button>
                  );
                })}
              </div>

              {/* Список постов по этапам */}
              <div className="mt-3 space-y-2.5">
                {filteredQueue.length === 0 ? (
                  <div className="py-5 text-center">
                    <div className="text-[14px] font-semibold text-ink">Здесь пока пусто</div>
                    <p className="mt-0.5 text-[12px] text-ink-3">Соберите креатив и отправьте его на проверку</p>
                    <button
                      type="button"
                      onClick={() => (onCreatePost ? onCreatePost() : navigate("/biz/creatives?create=post"))}
                      className="press mt-3 inline-flex h-9 items-center gap-1.5 rounded-full bg-paper px-4 text-[12.5px] font-semibold text-ink"
                    >
                      <Plus className="size-3.5" /> Создать пост
                    </button>
                  </div>
                ) : (
                  filteredQueue.map((post) => {
                    const dayObj = days.find((d) => d.iso === post.dateIso);
                    const stageIdx = PIPELINE.indexOf(post.status === "paused" ? "live" : post.status);
                    return (
                      <motion.div
                        layout
                        key={post.id}
                        transition={spring.snappy}
                        className="rounded-[18px] bg-paper/85 p-2.5"
                      >
                        <div className="flex items-center gap-3">
                          <div className={cx("w-[54px] shrink-0 overflow-hidden rounded-[12px]", post.status === "ended" && "opacity-60 grayscale")}>
                            <CreativeCanvas spec={post.spec} photoWidth={180} rounded={false} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold", STATUS_PILL[post.status])}>
                                {post.status === "review" && (
                                  <motion.span
                                    animate={{ rotate: 360 }}
                                    transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                                    className="size-2.5 rounded-full border-[1.5px] border-current border-t-transparent"
                                  />
                                )}
                                {POST_STAGES.find((st) => st.id === post.status)?.short}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-2 t-num">
                                <Clock className="size-3 text-ink-3" />
                                {post.kind === "story" ? "Сторис · " : ""}
                                {formatDuration(post.durationHours)}
                              </span>
                            </div>
                            <div className="mt-1 truncate text-[14px] font-semibold text-ink">{post.spec.headline}</div>
                            <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-ink-3 t-num">
                              <Calendar className="size-3" />
                              <span>
                                {post.publishNow && post.status === "review"
                                  ? "сразу после проверки"
                                  : `${dayObj ? dayObj.label : post.dateIso.split("-").reverse().slice(0, 2).join(".")} · ${post.startTime}`}
                              </span>
                              <span>·</span>
                              <span className="font-semibold text-ink-2">{post.spec.badge}</span>
                            </div>
                          </div>
                        </div>

                        {/* Метки */}
                        {(post.tags?.length ?? 0) > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {post.tags!.map((t) => (
                              <span key={t} className="rounded-full bg-surface px-2 py-0.5 text-[10.5px] font-semibold text-ink-2 shadow-[var(--shadow-hairline)]">
                                #{t}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Мини-прогресс этапов */}
                        <div className="mt-2.5 flex items-center gap-1">
                          {PIPELINE.map((st, i) => (
                            <span
                              key={st}
                              className={cx(
                                "h-1 flex-1 rounded-full transition-colors",
                                i <= stageIdx ? (post.status === "paused" ? "bg-ink-3" : "bg-[#800020]") : "bg-stone-2",
                              )}
                            />
                          ))}
                        </div>

                        {/* Действия по этапу */}
                        <div className="mt-2.5 flex items-center gap-1.5">
                          {post.status === "draft" && (
                            <ActionBtn primary onClick={() => {
                              bizActions.submitForReview(post.id);
                              toast({ title: "Отправлено на проверку", body: post.spec.headline });
                            }}>
                              <Send className="size-3.5" /> На проверку
                            </ActionBtn>
                          )}
                          {post.status === "review" && (
                            <span className="flex-1 text-[11.5px] text-ink-3">Модерация Hostess · обычно до минуты</span>
                          )}
                          {post.status === "scheduled" && (
                            <ActionBtn primary onClick={() => {
                              bizActions.setPostStatus(post.id, "live");
                              toast({ title: "Пост опубликован сейчас", body: post.spec.headline });
                            }}>
                              <Play className="size-3 fill-current" strokeWidth={0} /> Опубликовать сейчас
                            </ActionBtn>
                          )}
                          {(post.status === "live" || post.status === "paused") && (
                            <ActionBtn primary={post.status === "paused"} onClick={() => bizActions.togglePostStatus(post.id)}>
                              {post.status === "live" ? (
                                <>
                                  <Pause className="size-3.5" strokeWidth={2} /> Пауза
                                </>
                              ) : (
                                <>
                                  <Play className="size-3 fill-current" strokeWidth={0} /> Вернуть в ленту
                                </>
                              )}
                            </ActionBtn>
                          )}
                          {post.status === "live" && (
                            <ActionBtn onClick={() => {
                              bizActions.setPostStatus(post.id, "ended");
                              toast({ title: "Пост снят с ленты", body: "Найдёте его в «Завершены»" });
                            }}>
                              <Square className="size-3" strokeWidth={2.2} /> Завершить
                            </ActionBtn>
                          )}
                          {post.status === "ended" && (
                            <ActionBtn primary onClick={() => {
                              bizActions.duplicatePost(post.id);
                              setStage("draft");
                              toast({ title: "Копия в черновиках", body: "Поменяйте дату и отправьте на проверку" });
                            }}>
                              <Copy className="size-3.5" /> Повторить
                            </ActionBtn>
                          )}
                          <button
                            type="button"
                            aria-label="Удалить пост"
                            onClick={() => {
                              haptic(6);
                              bizActions.removeScheduledPost(post.id);
                              toast({ title: "Пост удалён" });
                            }}
                            className="press ml-auto grid size-8 shrink-0 place-items-center rounded-full bg-surface text-ink-3 shadow-[var(--shadow-hairline)]"
                          >
                            <Trash2 className="size-3.5" strokeWidth={ICON_STROKE} />
                          </button>
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </div>
            </div>
          </section>

          {/* 2. Входящие брони (WhatsApp → Предоплата → Ссылка подтверждения) */}
          <section>
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h2 className="t-title">Бронирования (WhatsApp)</h2>
              <span className="text-[12px] text-ink-3 t-num">{venueBookings.length} активн.</span>
            </div>

            {venueBookings.length === 0 ? (
              <div className="rounded-[22px] bg-surface p-4 text-center shadow-[var(--shadow-hairline)]">
                <div className="text-[14px] font-semibold text-ink">Пока нет новых заявок для «{venue.name}»</div>
                <p className="mt-1 text-[12.5px] text-ink-3">
                  Оформите бронь на странице ресторана в режиме «Гость» — заявка сразу появится здесь.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    haptic(6);
                    actions.createBooking({
                      venueId: venue.id,
                      day: "Сегодня",
                      time: "20:00",
                      guests: 4,
                      guestName: "Айгерим",
                      note: "У окна",
                      prepaymentAmount: 10000,
                    });
                    toast({ title: "Создана демо-заявка от гостя" });
                  }}
                  className="press mt-3 inline-flex h-9 items-center gap-1.5 rounded-full bg-paper px-4 text-[12.5px] font-semibold text-ink"
                >
                  + Создать тестовую заявку
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {venueBookings.map((b) => {
                  const confirmUrl = `${location.origin}/booking/confirm/${b.id}`;
                  return (
                    <div key={b.id} className="rounded-[22px] bg-surface p-4 shadow-[var(--shadow-soft)]">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[15px] font-semibold text-ink">{b.guestName}</span>
                            <span className="t-mono text-[11px] text-ink-3">
                              #{b.id.replace(/[^a-z0-9]/gi, "").slice(-5).toUpperCase()}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[12.5px] text-ink-2 t-num">
                            <span>
                              {b.day}, {b.time}
                            </span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <Users className="size-3.5 text-ink-3" /> {b.guests} чел.
                            </span>
                            <span>·</span>
                            <span>предоплата {tenge(b.prepaymentAmount)}</span>
                          </div>
                          {b.note && <div className="mt-1 text-[12px] text-ink-3">«{b.note}»</div>}
                        </div>

                        <span
                          className={cx(
                            "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                            b.status === "confirmed"
                              ? "bg-live-soft text-live"
                              : b.status === "link_sent"
                                ? "bg-accent-soft text-accent"
                                : "bg-[#f9ebef] text-[#800020]",
                          )}
                        >
                          {b.status === "confirmed"
                            ? "Подтверждена"
                            : b.status === "link_sent"
                              ? "Ссылка отправлена"
                              : "Ждёт предоплаты"}
                        </span>
                      </div>

                      {b.status === "whatsapp_sent" && (
                        <div className="mt-3.5 border-t border-line pt-3">
                          <p className="mb-2.5 text-[12px] leading-snug text-ink-3">
                            После общения и получения предоплаты в WhatsApp отправьте гостю ссылку подтверждения в Hostess:
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              haptic(12);
                              actions.sendBookingConfirmLink(b.id, venue.name);
                              toast({
                                title: "Ссылка отправлена гостю",
                                body: "Гость увидит кнопку «Подтвердить» в Hostess",
                              });
                            }}
                            className="press flex h-11 w-full items-center justify-center gap-2 rounded-[14px] bg-[#800020] text-[13.5px] font-semibold text-white"
                          >
                            <Link2 className="size-4" strokeWidth={2} />
                            Предоплата получена → отправить ссылку
                          </button>
                        </div>
                      )}

                      {b.status === "link_sent" && (
                        <div className="mt-3.5 space-y-2 border-t border-line pt-3">
                          <div className="flex items-center gap-2 rounded-[12px] bg-paper px-3 py-2">
                            <span className="t-mono min-w-0 flex-1 truncate text-[11px] text-ink-2">
                              {confirmUrl}
                            </span>
                            <button
                              type="button"
                              onClick={async () => {
                                haptic(6);
                                try {
                                  await navigator.clipboard.writeText(confirmUrl);
                                } catch {
                                  /* ignore */
                                }
                                toast({ title: "Ссылка скопирована", body: "Отправьте её гостю в WhatsApp" });
                              }}
                              className="press inline-flex shrink-0 items-center gap-1 rounded-full bg-surface px-2.5 py-1 text-[11.5px] font-semibold text-ink shadow-[var(--shadow-hairline)]"
                            >
                              <Copy className="size-3" /> Копия
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              haptic(8);
                              actions.setRole("guest");
                              navigate(`/booking/confirm/${b.id}`);
                            }}
                            className="press flex h-10 w-full items-center justify-center gap-1.5 rounded-[13px] bg-ink text-[12.5px] font-semibold text-white"
                          >
                            <ExternalLink className="size-3.5" />
                            Демо: открыть ссылку от лица гостя
                          </button>
                        </div>
                      )}

                      {b.status === "confirmed" && (
                        <div className="mt-3 flex items-center gap-2 border-t border-line pt-3 text-[12.5px] font-semibold text-live">
                          <CheckCircle2 className="size-4" />
                          Гость подтвердил бронь в Hostess — столик закреплён
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
    </div>
  );

  if (embedded) return content;

  return (
    <div className="relative h-full bg-canvas">
      <div className="scroll-y no-scrollbar h-full bg-canvas pb-nav">
        {/* Шапка бизнеса */}
        <header className="sticky top-0 z-20">
          <ProgressiveBlur edge="top" height={96} tint="#faf9f6" />
          <div className="relative flex items-center justify-between gap-2 px-5 pb-3 pt-safe">
            <button
              type="button"
              onClick={() => {
                haptic(6);
                setSwitcherOpen(true);
              }}
              className="press flex min-w-0 items-center gap-2.5 text-left"
            >
              <VenueAvatar venue={venue} size={38} ring />
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <span className="truncate text-[17px] font-semibold tracking-[-0.02em] text-ink">{venue.name}</span>
                  <ChevronDown className="size-4 shrink-0 text-ink-3" strokeWidth={2} />
                </div>
                <div className="text-[12px] text-ink-3">
                  <HostessWordmark className="text-[12px]" /> Бизнес
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                haptic(8);
                actions.setRole("guest");
                navigate("/", { replace: true });
              }}
              className="press inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-surface px-3 text-[12px] font-semibold text-ink shadow-[var(--shadow-hairline)]"
            >
              <ArrowLeftRight className="size-3.5 text-ink-2" strokeWidth={ICON_STROKE} />
              Гость
            </button>
          </div>
        </header>
        {content}
      </div>

      {/* Модалка смены демо-заведения */}
      <AppPortal>
        <AnimatePresence>
          {switcherOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-[120] flex items-end bg-ink/40 backdrop-blur-xs"
              onClick={() => setSwitcherOpen(false)}
            >
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={spring.sheet}
                onClick={(e) => e.stopPropagation()}
                className="w-full rounded-t-[28px] bg-canvas px-5 pb-8 pt-4 shadow-2xl"
              >
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="t-title">Выберите аккаунт бизнеса</h3>
                  <button
                    type="button"
                    onClick={() => setSwitcherOpen(false)}
                    className="press grid size-8 place-items-center rounded-full bg-paper text-ink"
                  >
                    <X className="size-4" />
                  </button>
                </div>
                <div className="max-h-[55vh] space-y-2 overflow-y-auto pb-2">
                  {QUICK_DEMO_VENUES.map((vid) => {
                    const item = venueById[vid];
                    if (!item) return null;
                    const on = item.id === venue.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          haptic(6);
                          bizActions.setActiveVenue(item.id);
                          setSwitcherOpen(false);
                          toast({ title: `Аккаунт: ${item.name}` });
                        }}
                        className={cx(
                          "press flex w-full items-center gap-3 rounded-[18px] p-3 text-left",
                          on ? "bg-ink text-white" : "bg-surface text-ink shadow-[var(--shadow-hairline)]",
                        )}
                      >
                        <VenueAvatar venue={item} size={40} ring />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[14.5px] font-semibold">{item.name}</div>
                          <div className={cx("truncate text-[12px]", on ? "text-white/65" : "text-ink-3")}>
                            {item.cuisine}
                          </div>
                        </div>
                        {on && <Check className="size-4 text-[#e5b95c]" strokeWidth={2.5} />}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </AppPortal>
    </div>
  );
}
