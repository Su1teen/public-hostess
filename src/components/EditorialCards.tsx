import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from "motion/react";
import { ArrowUpRight, Calendar, Check, ChevronRight, Clock, Crown, Lock, MapPin, Sparkles, X } from "lucide-react";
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
import { cx, distanceKm, haptic, kmLabel, tenge } from "@/lib/utils";
import { openOutbound } from "./PromoCard";
import { AppPortal, Img, LiveChip, RollNumber, SaveButton, VenueAvatar, spring, toast, useOpen } from "./ui";

/**
 * 1. Editorial Poster Card (формат DICE × Apple Today):
 * — полноформатная афиша 4:5 с цветным атмосферным свечением (poster-ambient);
 * — стеклянный прогрессивный скрам снизу (glass-bleed);
 * — крупная архитектурная типографика скидки вместо мелкого бейджа.
 */
export function EditorialPosterCard({ promo }: { promo: Promo }) {
  const v = venueById[promo.venueId];
  const open = useOpen();
  const savedBy = friends.filter((f) => f.savedPromoIds.includes(promo.id));

  return (
    <article className="mb-7 px-4">
      <motion.div
        whileTap={{ scale: 0.985 }}
        transition={spring.snappy}
        style={{ ["--glow" as string]: v.accent }}
        className="poster-ambient relative overflow-hidden rounded-[30px] bg-ink text-white"
      >
        <div
          role="button"
          tabIndex={0}
          onClick={() => open.promo(promo)}
          onKeyDown={(e) => e.key === "Enter" && open.promo(promo)}
          className="relative block aspect-[4/4.85] w-full cursor-pointer text-left"
        >
          <Img src={promo.photo} w={860} h={1040} className="size-full object-cover" />

          {/* Верхний градиент + тонкая редакционная строка */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/62 via-black/22 to-transparent" />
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

          {/* Крупная кинетическая графика скидки в верхнем углу под шапкой */}
          <div className="pointer-events-none absolute left-4 top-[72px]">
            <div className="inline-flex items-baseline gap-2 rounded-[18px] bg-white/95 px-3.5 py-2 text-ink shadow-[0_14px_30px_-10px_rgb(0_0_0/0.45)]">
              <span className="text-[28px] font-semibold leading-none tracking-[-0.04em] t-num">{promo.badge}</span>
              <span className="t-micro !text-ink-2">HOSTESS DROP</span>
            </div>
          </div>

          {/* Нижний прогрессивный стеклянный скрам */}
          <div className="glass-bleed pointer-events-none absolute inset-x-0 bottom-0 h-[52%] bg-gradient-to-t from-black/82 via-black/48 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] bg-gradient-to-t from-black/82 via-black/32 to-transparent" />

          {/* Редакционный контент поверх нижнего стекла */}
          <div className="absolute inset-x-4 bottom-4">
            <div className="mb-2 flex items-center gap-2">
              <LiveChip promo={promo} />
              <span className="frost-dark rounded-full px-2.5 py-1 text-[11px] font-medium text-white/90">
                {promo.schedule}
              </span>
            </div>

            <h3 className="text-[28px] font-semibold leading-[1.06] tracking-[-0.032em] text-balance text-white">
              {promo.title}
            </h3>
            <p className="mt-1.5 line-clamp-2 text-[14px] leading-snug text-white/80">{promo.subtitle}</p>

            {/* Нижняя полоса цены, друзей и быстрого перехода */}
            <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/15 pt-3">
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-[19px] font-semibold tracking-[-0.02em] text-white t-num">
                    {tenge(promo.pricePerPerson)}
                  </span>
                  {promo.oldPrice && (
                    <span className="text-[12.5px] text-white/55 line-through t-num">{tenge(promo.oldPrice)}</span>
                  )}
                </div>
                {savedBy.length > 0 && (
                  <div className="mt-1 flex items-center gap-1.5 text-[11.5px] text-white/75">
                    <span className="flex -space-x-1.5">
                      {savedBy.slice(0, 2).map((f) => (
                        <img
                          key={f.id}
                          src={sized(f.avatar, 40, 40)}
                          className="size-4 rounded-full border border-black/40 object-cover"
                          alt=""
                        />
                      ))}
                    </span>
                    <span>{savedBy[0].name} в избранном</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => open.promo(promo)}
                  className="press h-10 rounded-full bg-white px-4 text-[13px] font-semibold text-ink shadow-md"
                >
                  Открыть
                </button>
                <button
                  type="button"
                  onClick={() => openOutbound(promo)}
                  aria-label={promo.cta.label}
                  className="press frost-dark grid size-10 place-items-center rounded-full text-white"
                >
                  <ArrowUpRight className="size-4" strokeWidth={2} />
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
 * 2. Time-Yield Card (формат Eatigo × First Table):
 * Гость нажимает на час → одометр мгновенно пересчитывает чек и фиксирует слот.
 */
export function TimeYieldCard({ offer }: { offer: TimeYieldOffer }) {
  const v = venueById[offer.venueId];
  const open = useOpen();
  const [idx, setIdx] = useState(0);
  const claimedTime = userStore.use((s) => s.claimedSlots[offer.id]);
  const slot = offer.slots[idx];
  const finalPrice = Math.round((offer.basePrice * (100 - slot.discount)) / 100);

  return (
    <section className="mb-7 px-4">
      <div className="overflow-hidden rounded-[26px] bg-surface p-4 shadow-[var(--shadow-soft)]">
        <div className="flex items-center gap-3">
          <Img src={offer.photo} w={160} h={160} className="size-14 shrink-0 rounded-[16px] object-cover" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-accent">
              <Clock className="size-3" /> Выгода по часам · {v.name}
            </div>
            <h3 className="mt-0.5 truncate text-[17px] font-semibold tracking-[-0.02em] text-ink">{offer.title}</h3>
            <p className="truncate text-[12px] text-ink-3">{offer.subtitle}</p>
          </div>
        </div>

        {/* Интерактивная сетка часов */}
        <div className="mt-3.5 grid grid-cols-4 gap-1.5">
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
                  "press relative rounded-[16px] px-2 py-2.5 text-center transition-colors",
                  on ? "bg-ink text-white shadow-sm" : "bg-paper text-ink hover:bg-stone",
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
                <div className={cx("mt-0.5 text-[10px]", on ? "text-white/60" : "text-ink-3")}>
                  {s.seatsLeft} стол.
                </div>
              </button>
            );
          })}
        </div>

        {/* Одометр цены и фиксация слота */}
        <div className="mt-3.5 flex items-center justify-between gap-3 rounded-[18px] bg-paper px-3.5 py-2.5">
          <div>
            <div className="text-[11px] text-ink-3">Средний чек в {slot.time}</div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[20px] font-semibold tracking-[-0.025em] text-ink">
                <RollNumber value={finalPrice} /> ₸
              </span>
              <span className="text-[12px] text-ink-3 line-through t-num">{tenge(offer.basePrice)}</span>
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
              <>Взять {slot.time}</>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}

/**
 * 3. Интерактивная нативная промо-история (Fever × Monocle × Apple Today):
 * Свайп-журнал прямо внутри ленты — показывает, как круто выглядит нативная реклама.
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
    <section className="mb-7 px-4">
      <div
        style={{ ["--glow" as string]: story.accent }}
        className="poster-ambient relative overflow-hidden rounded-[28px] bg-ink text-white"
      >
        {/* Сегментные полосы прогресса как в журналах / Stories */}
        <div className="absolute inset-x-4 top-3.5 z-20 flex gap-1.5">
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
                transition={{ duration: 0.3 }}
              />
            </button>
          ))}
        </div>

        {/* Тело слайда */}
        <div className="relative aspect-[4/4.3] w-full overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0"
            >
              <Img src={slide.photo} w={840} h={920} className="size-full object-cover" />
            </motion.div>
          </AnimatePresence>

          {/* Невидимые зоны тапа влево/вправо */}
          <button type="button" onClick={prev} aria-label="Назад" className="absolute inset-y-0 left-0 z-10 w-1/3" />
          <button type="button" onClick={next} aria-label="Вперёд" className="absolute inset-y-0 right-0 z-10 w-2/3" />

          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/65 to-transparent" />
          <div className="glass-bleed pointer-events-none absolute inset-x-0 bottom-0 h-[56%] bg-gradient-to-t from-black/88 via-black/48 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-t from-black/88 via-black/30 to-transparent" />

          {/* Метка спецпроекта */}
          <div className="pointer-events-none absolute inset-x-4 top-7 z-20 flex items-center justify-between">
            <span className="frost-dark rounded-full px-2.5 py-1 text-[10.5px] font-semibold tracking-[0.1em] text-white">
              {story.tag}
            </span>
            {slide.metric && (
              <span className="rounded-full bg-white/92 px-2.5 py-1 text-[11px] font-semibold text-ink t-num">
                {slide.metric}
              </span>
            )}
          </div>

          {/* Текст и CTA слайда */}
          <div className="absolute inset-x-4 bottom-4 z-20">
            <div className="t-mono text-[11px] font-medium tracking-[0.12em] text-white/70">{slide.kicker}</div>
            <h3 className="mt-1 text-[23px] font-semibold leading-[1.1] tracking-[-0.025em] text-balance">
              {slide.title}
            </h3>
            <p className="mt-1.5 text-[13.5px] leading-snug text-white/80">{slide.body}</p>

            <div className="mt-3.5 flex items-center justify-between gap-2">
              <span className="text-[11.5px] text-white/55">
                {story.sponsor} · {step + 1}/{story.slides.length}
              </span>
              {(promo || venue) && (
                <button
                  type="button"
                  onClick={() => (promo ? open.promo(promo) : venue && open.venue(venue))}
                  className="press inline-flex h-9 items-center gap-1 rounded-full bg-white px-3.5 text-[12.5px] font-semibold text-ink"
                >
                  {promo ? "Открыть акцию" : venue?.name} <ChevronRight className="size-3.5" />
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
 * 4. Бутиковая афиша событий (Hostess Elite × DICE × Sxodim):
 * Исправлен главный баг hostess-elite: по умолчанию всегда выбран ближайший активный день!
 */
export function EventsSection() {
  const days = useMemo(() => {
    const map = new Map<string, { key: string; label: string; dateNum: string; count: number }>();
    cityEvents.forEach((e) => {
      const cur = map.get(e.dayKey);
      if (cur) cur.count += 1;
      else map.set(e.dayKey, { key: e.dayKey, label: e.dayLabel, dateNum: e.dateNum, count: 1 });
    });
    return [{ key: "all", label: "Все дни", dateNum: `${cityEvents.length} соб.`, count: cityEvents.length }, ...map.values()];
  }, []);

  const [day, setDay] = useState("all");
  const [activeEvent, setActiveEvent] = useState<CityEvent | null>(null);
  const booked = userStore.use((s) => s.bookedEvents);
  const filtered = day === "all" ? cityEvents : cityEvents.filter((e) => e.dayKey === day);

  return (
    <>
      <section className="mb-7">
        <div className="flex items-end justify-between px-4 pb-3">
          <div>
            <div className="t-micro mb-1 flex items-center gap-1.5">
              <Calendar className="size-3 text-accent" /> Афиша · Астана
            </div>
            <h2 className="t-title">События и закрытые вечера</h2>
          </div>
        </div>

        {/* Полоса дат (Sxodim × Hostess Elite) */}
        <div className="rail gap-2 pb-3.5">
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
                  "press flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-left transition-colors",
                  on ? "bg-ink text-white shadow-sm" : "bg-surface text-ink shadow-[var(--shadow-hairline)]",
                )}
              >
                <span className="text-[13px] font-semibold">{d.label}</span>
                <span className={cx("text-[11.5px] t-num", on ? "text-white/65" : "text-ink-3")}>{d.dateNum}</span>
              </button>
            );
          })}
        </div>

        {/* Вертикальные постеры событий (DICE стандарт) */}
        <div className="rail gap-3">
          {filtered.map((ev) => {
            const v = venueById[ev.venueId];
            const isBooked = booked.some((b) => b.eventId === ev.id);
            const going = friends.filter((f) => ev.friendIds.includes(f.id));
            return (
              <motion.button
                key={ev.id}
                type="button"
                whileTap={{ scale: 0.97 }}
                transition={spring.snappy}
                onClick={() => {
                  haptic(6);
                  setActiveEvent(ev);
                }}
                style={{ ["--glow" as string]: ev.accent }}
                className="poster-ambient relative w-[238px] shrink-0 snap-start overflow-hidden rounded-[24px] bg-ink text-left text-white"
              >
                <div className="relative aspect-[4/5] w-full">
                  <Img src={ev.photo} w={480} h={600} className="size-full object-cover" />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/88 via-black/22 to-black/25" />

                  <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-1.5">
                    <span className="frost-dark rounded-full px-2.5 py-1 text-[11px] font-semibold text-white">
                      {ev.dayLabel} · {ev.time}
                    </span>
                    {ev.kaspi004 && (
                      <span className="rounded-full bg-[#e11d48] px-2 py-0.5 text-[10.5px] font-semibold text-white t-num">
                        0·0·4
                      </span>
                    )}
                  </div>

                  <div className="absolute inset-x-3.5 bottom-3.5">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#e5b95c]">
                      {ev.category} · {v.name}
                    </div>
                    <div className="mt-1 line-clamp-2 text-[18px] font-semibold leading-[1.12] tracking-[-0.02em]">
                      {ev.title}
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/15 pt-2.5">
                      <div>
                        <div className="text-[15px] font-semibold t-num">{tenge(ev.price)}</div>
                        <div className="text-[10.5px] text-white/65 t-num">
                          {isBooked ? "Билет в Кошельке" : `Осталось ${ev.spotsLeft} мест`}
                        </div>
                      </div>
                      {going.length > 0 && (
                        <div className="flex -space-x-1.5">
                          {going.map((f) => (
                            <img
                              key={f.id}
                              src={sized(f.avatar, 44, 44)}
                              className="size-6 rounded-full border border-white/70 object-cover"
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
              className="no-scrollbar max-h-[86%] w-full overflow-y-auto rounded-t-[30px] bg-canvas shadow-[0_-20px_50px_-16px_rgb(18_19_22/0.4)]"
              style={{ paddingBottom: "calc(var(--sab) + 22px)" }}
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
      <div className="relative h-[220px] overflow-hidden bg-ink">
        <Img src={event.photo} w={840} h={480} eager className="size-full object-cover" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#faf9f6] via-black/15 to-black/35" />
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

      <div className="-mt-7 px-5">
        <button
          type="button"
          onClick={onOpenVenue}
          className="press inline-flex items-center gap-2 rounded-full bg-surface py-1 pl-1.5 pr-3 shadow-[var(--shadow-soft)]"
        >
          <VenueAvatar venue={v} size={24} />
          <span className="text-[13px] font-semibold text-ink">{v.name}</span>
          <ChevronRight className="size-3.5 text-ink-3" />
        </button>

        <h3 className="t-display mt-3">{event.title}</h3>
        <p className="mt-1.5 text-[14.5px] leading-snug text-ink-2">{event.subtitle}</p>

        <div className="mt-3 flex items-center gap-2 text-[12.5px] text-ink-3">
          <MapPin className="size-3.5 shrink-0" />
          <span className="truncate">{v.address}</span>
        </div>

        {bookedCode && qr ? (
          <div className="obsidian-gold micro-grain mt-4 flex items-center justify-between gap-4 rounded-[24px] p-4 text-white">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#e5b95c]">
                Билет сохранён в Кошелёк
              </div>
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
          <div className="mt-5 flex items-center gap-3">
            <div className="min-w-0">
              <div className="text-[11.5px] text-ink-3">Билет · осталось {event.spotsLeft}</div>
              <div className="text-[22px] font-semibold tracking-[-0.025em] t-num">{tenge(event.price)}</div>
            </div>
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
              className="press ml-auto flex h-12 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-white shadow-md"
            >
              <Sparkles className="size-4 text-[#e5b95c]" /> Забронировать
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * 5. Закрытый дроп Hostess Elite (обсидиан + шампань-золото + 3D оптический блик):
 * Локальный люксовый физический объект на светлой ленте — мост в клубный слой.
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
  const glare = useMotionTemplate`radial-gradient(circle at ${gx} ${gy}, rgb(229 185 92 / 0.24) 0%, transparent 56%)`;

  const invited = userStore.use((s) => s.invited.length);
  const unlocked = invited >= 1;

  return (
    <section className="mb-7 px-4" style={{ perspective: 900 }}>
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
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e5b95c]/35 bg-[#e5b95c]/12 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#e5b95c]">
              <Crown className="size-3" /> Hostess Elite · Закрытый слой
            </span>
            <span className="t-mono text-[11px] text-white/50">PLATINUM PASS</span>
          </div>

          <h3 className="t-display mt-4 text-white">Закрытый ужин и кэшбэк до 15%</h3>
          <p className="mt-1.5 text-[13.5px] leading-snug text-white/70">
            Объедините карты лояльности Панорамы 18, Jazz Room и Оранжереи в один Apple Wallet пропуск. 1 балл = 1 ₸.
          </p>

          <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-3.5">
            <div className="flex items-center gap-2 text-[12px] text-white/70">
              {unlocked ? (
                <Sparkles className="size-4 text-[#e5b95c]" />
              ) : (
                <Lock className="size-4 text-[#e5b95c]" />
              )}
              <span>96 420 баллов готовы к списанию</span>
            </div>
            <button
              type="button"
              onClick={() => {
                haptic(8);
                onOpenWallet();
              }}
              className="press shrink-0 rounded-full bg-[#e5b95c] px-4 py-2 text-[12.5px] font-semibold text-ink"
            >
              Кошелёк
            </button>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
