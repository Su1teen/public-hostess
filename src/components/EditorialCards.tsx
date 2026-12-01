import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from "motion/react";
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, Crown, MapPin, Ticket, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { cityEvents, nativeStories } from "@/data/experiences";
import { districtById, friends } from "@/data/meta";
import { promoById } from "@/data/promos";
import { venueById } from "@/data/venues";
import { sized } from "@/data/images";
import type { CityEvent, NativeStory, Promo, TimeYieldOffer } from "@/data/types";
import qrcodegen from "@/lib/qrcodegen";
import { actions, userStore } from "@/lib/store";
import { track } from "@/lib/analytics";
import { cx, distanceKm, haptic, kmLabel, plural, tenge, typograph } from "@/lib/utils";
import { AppPortal, Img, RollNumber, SaveButton, VenueAvatar, spring, toast, useOpen } from "./ui";

/**
 * 1. Editorial Poster Card (Hero Anchor — California Interface × Apple Today × DICE):
 * — ровно 2 чистых элемента сверху (место и сохранение);
 * — никаких лишних белых табличек посреди кадра;
 * — 6:1 типографический контраст и стеклянный скрам внизу.
 */
export function EditorialPosterCard({ promo, hero = false }: { promo: Promo; hero?: boolean }) {
  const v = venueById[promo.venueId];
  const open = useOpen();

  return (
    <article className={cx("px-5", hero ? "mb-8" : "mb-10")}>
      <motion.div
        whileTap={{ scale: 0.985 }}
        transition={spring.snappy}
        style={{ ["--glow" as string]: v.accent }}
        className="poster-ambient isolate relative overflow-hidden rounded-[30px] bg-ink text-white [transform:translateZ(0)]"
      >
        <div
          role="button"
          tabIndex={0}
          onClick={() => open.promo(promo)}
          onKeyDown={(e) => e.key === "Enter" && open.promo(promo)}
          className={cx("relative block w-full cursor-pointer text-left", hero ? "aspect-[4/4.85]" : "aspect-[4/4.4]")}
        >
          <Img src={promo.photo} w={860} h={1040} eager={hero} className="size-full object-cover" />

          {/* Деликатное верхнее затемнение и всего 2 элемента */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/55 to-transparent" />
          <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                open.venue(v);
              }}
              className="press frost-dark flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-left"
            >
              <VenueAvatar venue={v} size={26} />
              <span className="min-w-0">
                <span className="block truncate text-[12.5px] font-semibold leading-tight text-white">{v.name}</span>
                <span className="block text-[10.5px] leading-tight text-white/70">
                  {districtById[v.districtId].name} · {kmLabel(distanceKm(v.coords))}
                </span>
              </span>
            </button>
            <div onClick={(e) => e.stopPropagation()}>
              <SaveButton promo={promo} variant="glass" />
            </div>
          </div>

          {/* Нижний прогрессивный стеклянный скрам (строго обрезан по радиусу 30px) */}
          <div className="glass-bleed pointer-events-none absolute inset-x-0 bottom-0 h-[50%] rounded-b-[30px] bg-gradient-to-t from-black/82 via-black/45 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] rounded-b-[30px] bg-gradient-to-t from-black/86 via-black/32 to-transparent" />

          {/* Чистая журнальная композиция с контрастом 6:1 */}
          <div className="absolute inset-x-5 bottom-5">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <span className="text-[36px] font-semibold leading-none tracking-[-0.04em] text-white t-num">
                {promo.badge}
              </span>
              <span className="whitespace-nowrap text-[12.5px] font-medium text-white/75">{promo.schedule}</span>
            </div>

            <h2 className="mt-2.5 text-[27px] font-semibold leading-[1.07] tracking-[-0.03em] text-balance text-white">
              {typograph(promo.title)}
            </h2>
            <p className="mt-1.5 line-clamp-1 text-[14px] text-white/78">{typograph(promo.subtitle)}</p>

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/15 pt-3.5">
              <div className="flex items-baseline gap-2">
                <span className="text-[18px] font-semibold tracking-[-0.02em] text-white t-num">
                  {tenge(promo.pricePerPerson)}
                </span>
                {promo.oldPrice && (
                  <span className="text-[12.5px] text-white/50 line-through t-num">{tenge(promo.oldPrice)}</span>
                )}
              </div>

              <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => open.promo(promo)}
                  className="press h-10 rounded-full bg-white px-5 text-[13px] font-semibold text-ink shadow-md"
                >
                  Подробнее
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </article>
  );
}

/**
 * 2. Time-Yield (Eatigo × First Table) — без вложенных коробок и eyebrows.
 */
export function TimeYieldCard({ offer }: { offer: TimeYieldOffer }) {
  const v = venueById[offer.venueId];
  const open = useOpen();
  const [idx, setIdx] = useState(0);
  const claimedTime = userStore.use((s) => s.claimedSlots[offer.id]);
  const slot = offer.slots[idx];
  const finalPrice = Math.round((offer.basePrice * (100 - slot.discount)) / 100);

  return (
    <section className="mb-10 px-5">
      <div className="border-y border-line py-6">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h2 className="t-title">Скидка по времени</h2>
          <span className="text-[12px] text-ink-3">Раньше — выгоднее</span>
        </div>
        <div className="flex items-center gap-3">
          <Img src={offer.photo} w={140} h={140} eager className="size-13 shrink-0 rounded-[15px] object-cover" />
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-[17px] font-semibold tracking-[-0.02em] text-ink">{offer.title}</h3>
            <p className="mt-0.5 truncate text-[13px] text-ink-2">
              {v.name} · выберите время посадки
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-4 gap-2">
          {offer.slots.map((s, i) => {
            const on = i === idx;
            return (
              <button
                key={s.time}
                type="button"
                onClick={() => {
                  haptic(6);
                  setIdx(i);
                }}
                className={cx(
                  "press rounded-[16px] px-2 py-2.5 text-center transition-colors",
                  on ? "bg-ink text-white" : "bg-surface text-ink shadow-[var(--shadow-hairline)]",
                )}
              >
                <div className="t-mono text-[12.5px] font-semibold">{s.time}</div>
                <div
                  className={cx(
                    "mt-0.5 text-[13px] font-semibold t-num",
                    on ? "text-[#e5b95c]" : s.discount >= 35 ? "text-live" : "text-ink-2",
                  )}
                >
                  −{s.discount}%
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-[21px] font-semibold tracking-[-0.025em] text-ink">
                <RollNumber value={finalPrice} suffix={" ₸"} />
              </span>
              <span className="text-[12.5px] text-ink-3 line-through t-num">{tenge(offer.basePrice)}</span>
            </div>
            <div className="mt-0.5 text-[12px] text-ink-3">
              В {slot.time} свободно {plural(slot.seatsLeft, ["столик", "столика", "столиков"])}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              haptic(10);
              actions.claimSlot(offer.id, slot.time);
              track("details_click", v.id, { promoId: offer.promoId });
              toast({
                title: `Слот ${slot.time} (−${slot.discount}%) закреплён`,
                body: `${v.name} · покажите купон Hostess хостесу`,
              });
              const p = promoById[offer.promoId];
              if (p) open.promo(p);
            }}
            className={cx(
              "press flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition-colors",
              claimedTime === slot.time ? "bg-live text-white" : "bg-ink text-white",
            )}
          >
            {claimedTime === slot.time ? (
              <>
                <Check className="size-3.5" strokeWidth={2.4} /> Закреплено
              </>
            ) : (
              <>Бронь на {slot.time}</>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}

/**
 * 3. Интерактивная нативная промо-история (Fever × Monocle):
 * 3 свайп-слайда, минимум текста, чистая журнальная композиция.
 */
export function NativeStoryCard({ story = nativeStories[0] }: { story?: NativeStory }) {
  const [step, setStep] = useState(0);
  const open = useOpen();
  const slide = story.slides[step];
  const venue = slide.venueId ? venueById[slide.venueId] : null;
  const promo = slide.promoId ? promoById[slide.promoId] : null;

  const next = () => {
    haptic(4);
    setStep((s) => (s + 1) % story.slides.length);
  };
  const prev = () => {
    haptic(4);
    setStep((s) => (s - 1 + story.slides.length) % story.slides.length);
  };

  return (
    <section className="mb-10 px-5">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="t-title">Готовый маршрут</h2>
        <span className="text-[12px] text-ink-3">Листайте {step + 1} из {story.slides.length}</span>
      </div>
      <div
        style={{ ["--glow" as string]: story.accent }}
        className="poster-ambient isolate relative overflow-hidden rounded-[28px] bg-ink text-white [transform:translateZ(0)]"
      >
        <div className="absolute inset-x-4 top-4 z-20 flex gap-1.5">
          {story.slides.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Слайд ${i + 1}`}
              onClick={() => setStep(i)}
              className="h-1 flex-1 overflow-hidden rounded-full bg-white/25"
            >
              <motion.span
                className="block h-full rounded-full bg-white"
                initial={false}
                animate={{ width: i <= step ? "100%" : "0%" }}
                transition={{ duration: 0.28 }}
              />
            </button>
          ))}
        </div>

        <div className="relative aspect-[4/4.2] w-full overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, scale: 1.03 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0"
            >
              <Img src={slide.photo} w={840} h={900} eager className="size-full object-cover" />
            </motion.div>
          </AnimatePresence>

          <button type="button" onClick={prev} aria-label="Назад" className="absolute inset-y-0 left-0 z-10 w-1/3" />
          <button type="button" onClick={next} aria-label="Вперёд" className="absolute inset-y-0 right-0 z-10 w-2/3" />

          <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/60 to-transparent" />
          <div className="glass-bleed pointer-events-none absolute inset-x-0 bottom-0 h-[54%] bg-gradient-to-t from-black/88 via-black/48 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-t from-black/88 via-black/30 to-transparent" />

          {slide.metric && (
            <div className="pointer-events-none absolute right-4 top-8 z-20">
              <span className="rounded-full bg-white/94 px-3 py-1 text-[11.5px] font-semibold text-ink t-num">
                {slide.metric}
              </span>
            </div>
          )}

          <div className="absolute inset-x-5 bottom-5 z-20">
            <div className="t-mono text-[11px] tracking-[0.1em] text-white/70">{slide.kicker}</div>
            <h3 className="mt-1.5 text-[23px] font-semibold leading-[1.1] tracking-[-0.025em] text-balance">
              {typograph(slide.title)}
            </h3>
            <p className="mt-1.5 text-[13.5px] leading-snug text-white/80 text-pretty">{typograph(slide.body)}</p>

            <div className="mt-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={prev}
                  aria-label="Предыдущий шаг"
                  className="press frost-dark grid size-8 place-items-center rounded-full text-white"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={next}
                  aria-label="Следующий шаг"
                  className="press frost-dark grid size-8 place-items-center rounded-full text-white"
                >
                  <ChevronRight className="size-4" />
                </button>
                <span className="ml-1 text-[12px] text-white/65 t-num">
                  {step + 1}/{story.slides.length}
                </span>
              </div>
              {(promo || venue) && (
                <button
                  type="button"
                  onClick={() => (promo ? open.promo(promo) : venue && open.venue(venue))}
                  className="press inline-flex h-9 items-center gap-1 rounded-full bg-white px-4 text-[12.5px] font-semibold text-ink"
                >
                  {promo ? "К акции" : venue?.name} <ChevronRight className="size-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * 4. Бутиковая афиша событий (Hostess Elite × DICE × District):
 * Полноценная спокойная линза «Афиша» — дата сверху, крупные чистые постеры ниже.
 */
export function EventsSection({ variant = "full" }: { variant?: "full" | "rail" }) {
  const days = useMemo(() => {
    const map = new Map<string, { key: string; label: string; dateNum: string; count: number }>();
    cityEvents.forEach((e) => {
      const cur = map.get(e.dayKey);
      if (cur) cur.count += 1;
      else map.set(e.dayKey, { key: e.dayKey, label: e.dayLabel, dateNum: e.dateNum, count: 1 });
    });
    return [{ key: "all", label: "Все", dateNum: `${cityEvents.length}`, count: cityEvents.length }, ...map.values()];
  }, []);

  const [day, setDay] = useState("all");
  const [activeEvent, setActiveEvent] = useState<CityEvent | null>(null);
  const booked = userStore.use((s) => s.bookedEvents);
  const filtered = day === "all" ? cityEvents : cityEvents.filter((e) => e.dayKey === day);

  return (
    <>
      <section className={cx(variant === "full" ? "pb-6" : "mb-10")}>
        <div className="px-5 pb-3">
          <h2 className="t-display">События в Астане</h2>
          <p className="t-caption mt-1">Дегустации, камерный джаз и закрытые ужины</p>
        </div>

        {/* Полоса дат */}
        <div className="rail gap-2 px-5 pb-5">
          {days.map((d) => {
            const on = day === d.key;
            return (
              <button
                key={d.key}
                type="button"
                onClick={() => {
                  haptic(5);
                  setDay(d.key);
                }}
                className={cx(
                  "press flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 transition-colors",
                  on ? "bg-ink text-white" : "bg-surface text-ink shadow-[var(--shadow-hairline)]",
                )}
              >
                <span className="text-[13px] font-semibold">{d.label}</span>
                <span className={cx("text-[12px] t-num", on ? "text-white/80" : "text-ink-3")}>{d.dateNum}</span>
              </button>
            );
          })}
        </div>

        {/* Список постеров событий */}
        <div className={cx(variant === "full" ? "space-y-6 px-5" : "rail gap-3 px-5")}>
          {filtered.map((ev) => {
            const v = venueById[ev.venueId];
            const isBooked = booked.some((b) => b.eventId === ev.id);
            const going = friends.filter((f) => ev.friendIds.includes(f.id));
            return (
              <motion.button
                key={ev.id}
                type="button"
                whileTap={{ scale: 0.98 }}
                transition={spring.snappy}
                onClick={() => {
                  haptic(6);
                  setActiveEvent(ev);
                }}
                style={{ ["--glow" as string]: ev.accent }}
                className={cx(
                  "poster-ambient relative overflow-hidden rounded-[26px] bg-ink text-left text-white",
                  variant === "full" ? "block w-full" : "w-[244px] shrink-0 snap-start",
                )}
              >
                <div className={cx("relative w-full", variant === "full" ? "aspect-[16/11]" : "aspect-[4/4.8]")}>
                  <Img src={ev.photo} w={760} h={560} className="size-full object-cover" />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/86 via-black/22 to-black/22" />

                  <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
                    <span className="frost-dark rounded-full px-3 py-1 text-[11.5px] font-semibold text-white">
                      {ev.dayLabel} · {ev.time}
                    </span>
                    {ev.kaspi004 && (
                      <span className="rounded-full bg-[#e11d48] px-2.5 py-1 text-[11px] font-semibold text-white t-num">
                        Kaspi 0·0·4
                      </span>
                    )}
                  </div>

                  <div className="absolute inset-x-4 bottom-4">
                    <div className="truncate text-[12px] font-medium text-white/75">
                      {ev.category} · {ev.venueName ?? v.name}
                    </div>
                    <div className="mt-1 text-[20px] font-semibold leading-[1.12] tracking-[-0.024em] text-balance">
                      {ev.title}
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/15 pt-2.5">
                      <div className="flex items-baseline gap-2">
                        <span className="text-[16px] font-semibold t-num">
                          {ev.price === 0 ? "Бесплатно" : `от ${tenge(ev.price)}`}
                        </span>
                        <span className="text-[12px] text-white/65 t-num">
                          {isBooked ? "Билет в Кошельке" : ev.dateNum}
                        </span>
                      </div>
                      {going.length > 0 && (
                        <div className="flex -space-x-1.5">
                          {going.map((f) => (
                            <img
                              key={f.id}
                              src={sized(f.avatar, 44, 44)}
                              className="size-6 rounded-full border border-white/75 object-cover"
                              alt={f.name}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      <EventSheet event={activeEvent} onClose={() => setActiveEvent(null)} />
    </>
  );
}

function EventSheet({ event, onClose }: { event: CityEvent | null; onClose: () => void }) {
  const booked = userStore.use((s) => (event ? s.bookedEvents.find((b) => b.eventId === event.id) : undefined));
  const open = useOpen();

  return (
    <AppPortal>
      <AnimatePresence>
        {event && (
          <motion.div
            className="absolute inset-0 z-[120] flex items-end bg-ink/45 backdrop-blur-[4px]"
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
              className="no-scrollbar min-h-[78%] max-h-[92%] w-full overflow-y-auto rounded-t-[30px] bg-canvas shadow-[0_-20px_50px_-16px_rgb(18_19_22/0.4)]"
              style={{ paddingBottom: "calc(var(--sab) + 26px)" }}
            >
              <EventSheetBody
                event={event}
                bookedCode={booked?.code}
                onClose={onClose}
                onOpenVenue={() => {
                  onClose();
                  open.venue(venueById[event.venueId]);
                }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppPortal>
  );
}

function EventSheetBody({
  event,
  bookedCode,
  onClose,
  onOpenVenue,
}: {
  event: CityEvent;
  bookedCode?: string;
  onClose: () => void;
  onOpenVenue: () => void;
}) {
  const v = venueById[event.venueId];
  const qr = useMemo(() => {
    if (!bookedCode) return null;
    const q = qrcodegen.QrCode.encodeText(`https://hostess.kz/event/${bookedCode}`, qrcodegen.QrCode.Ecc.MEDIUM);
    const cells: string[] = [];
    for (let y = 0; y < q.size; y++) {
      for (let x = 0; x < q.size; x++) {
        if (q.getModule(x, y)) cells.push(`M${x},${y}h1v1h-1z`);
      }
    }
    return { size: q.size, d: cells.join("") };
  }, [bookedCode]);

  return (
    <div>
      <div className="relative h-[340px] overflow-hidden bg-ink">
        <Img src={event.photo} w={880} h={720} eager className="size-full object-cover" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#faf9f6] via-black/10 to-black/35" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть"
          className="press liquid-glass absolute right-4 top-4 grid size-9 place-items-center rounded-full text-ink"
        >
          <X className="size-4" strokeWidth={2.2} />
        </button>
        <div className="absolute left-4 top-4 flex items-center gap-2">
          <span className="frost-dark rounded-full px-3 py-1 text-[11.5px] font-semibold text-white">
            {event.dayLabel}, {event.dateNum} · {event.time}
          </span>
          {event.kaspi004 && (
            <span className="rounded-full bg-[#e11d48] px-2.5 py-1 text-[11px] font-semibold text-white t-num">
              Kaspi 0·0·4
            </span>
          )}
        </div>
      </div>

      <div className="relative -mt-7 px-5">
        {event.venueName ? (
          <div className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-ink shadow-[var(--shadow-soft)]">
            <MapPin className="size-3.5 text-accent" />
            <span className="text-[13px] font-semibold text-ink">{event.venueName.split(" · ")[0]}</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpenVenue}
            className="press inline-flex items-center gap-2 rounded-full bg-white py-1.5 pl-1.5 pr-3 text-ink shadow-[var(--shadow-soft)]"
          >
            <VenueAvatar venue={v} size={24} />
            <span className="text-[13px] font-semibold text-ink">{v.name}</span>
            <ChevronRight className="size-3.5 text-ink-3" />
          </button>
        )}

        <h3 className="t-display mt-3">{event.title}</h3>
        <p className="mt-1.5 text-[14.5px] leading-snug text-ink-2">{event.subtitle}</p>

        <div className="mt-3 flex items-center gap-2 text-[12.5px] text-ink-3">
          <MapPin className="size-3.5 shrink-0" />
          <span className="truncate">{event.venueName ?? v.address}</span>
        </div>

        {bookedCode && qr ? (
          <div className="obsidian-gold micro-grain mt-4 flex items-center justify-between gap-4 rounded-[24px] p-4 text-white">
            <div>
              <div className="text-[12px] font-semibold text-[#e5b95c]">Билет в Кошельке</div>
              <div className="t-mono mt-1 text-[18px] font-semibold tracking-[0.06em]">{bookedCode}</div>
              <div className="mt-1 text-[12px] text-white/65">
                {event.dayLabel} · {event.time} · вход по QR
              </div>
            </div>
            <div className="shrink-0 rounded-[14px] bg-white p-2">
              <svg viewBox={`-1 -1 ${qr.size + 2} ${qr.size + 2}`} className="size-[72px]" aria-label={bookedCode}>
                <rect x="-1" y="-1" width={qr.size + 2} height={qr.size + 2} fill="#ffffff" />
                <path d={qr.d} fill="#121316" />
              </svg>
            </div>
          </div>
        ) : (
          <div className="mt-5 flex items-center gap-2">
            <div className="min-w-0">
              <div className="text-[12px] text-ink-3">Билет</div>
              <div className="text-[21px] font-semibold tracking-[-0.025em] t-num">
                {event.price === 0 ? "Бесплатно" : `от\u00A0${tenge(event.price)}`}
              </div>
            </div>
            <div className="ml-auto flex items-center gap-2">
              {event.url && (
                <a
                  href={event.url}
                  target="_blank"
                  rel="noreferrer"
                  className="press inline-flex h-11 items-center gap-1 rounded-full bg-stone px-3.5 text-[13px] font-semibold text-ink"
                >
                  На Sxodim <ArrowUpRight className="size-3.5" />
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  haptic(12);
                  const code = actions.bookEvent(event.id, 1);
                  actions.pushNotification({
                    title: `Билет оформлен · ${event.title}`,
                    body: `Код ${code} добавлен в ваш Кошелёк Hostess.`,
                    venueId: v.id,
                  });
                  toast({ title: "Билет добавлен в Кошелёк!", body: `${event.title} · ${event.time}` });
                }}
                className="press flex h-11 items-center gap-1.5 rounded-full bg-ink px-4 text-[13.5px] font-semibold text-white shadow-md"
              >
                <Ticket className="size-4 text-[#e5b95c]" /> Взять билет
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * 5. Hostess Elite Pass Bridge — спокойный обсидиановый акцент без лишних бейджей.
 */
export function EliteSecretDropCard({ onOpenWallet }: { onOpenWallet: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const sx = useSpring(px, { stiffness: 170, damping: 24 });
  const sy = useSpring(py, { stiffness: 170, damping: 24 });
  const rotY = useTransform(sx, [0, 1], [-5, 5]);
  const rotX = useTransform(sy, [0, 1], [4, -4]);
  const gx = useTransform(sx, [0, 1], ["15%", "85%"]);
  const gy = useTransform(sy, [0, 1], ["15%", "85%"]);
  const glare = useMotionTemplate`radial-gradient(circle at ${gx} ${gy}, rgb(229 185 92 / 0.22) 0%, transparent 56%)`;

  return (
    <section className="mb-10 px-5" style={{ perspective: 900 }}>
      <motion.div
        ref={ref}
        onPointerMove={(e) => {
          const r = ref.current?.getBoundingClientRect();
          if (!r) return;
          px.set((e.clientX - r.left) / r.width);
          py.set((e.clientY - r.top) / r.height);
        }}
        onPointerLeave={() => {
          px.set(0.5);
          py.set(0.5);
        }}
        style={{ rotateX: rotX, rotateY: rotY, transformStyle: "preserve-3d" }}
        className="obsidian-gold micro-grain relative overflow-hidden rounded-[28px] p-5 text-white"
      >
        <motion.div className="pointer-events-none absolute inset-0" style={{ background: glare }} />
        <div className="relative">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#e5b95c]">
              <Crown className="size-3.5" /> Hostess Platinum
            </span>
            <span className="t-mono text-[11px] text-white/50">1 б = 1 ₸</span>
          </div>

          <h3 className="t-display mt-3.5 text-white">Кэшбэк до 15% в одном кошельке</h3>
          <p className="mt-1.5 text-[13.5px] leading-snug text-white/70">
            Карты Панорамы 18, Оранжереи и Jazz Room уже собраны — 96 420 баллов готовы к списанию.
          </p>

          <button
            type="button"
            onClick={() => {
              haptic(8);
              onOpenWallet();
            }}
            className="press mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-[#e5b95c] px-4.5 text-[13px] font-semibold text-ink"
          >
            Открыть Кошелёк <ChevronRight className="size-4" />
          </button>
        </div>
      </motion.div>
    </section>
  );
}
