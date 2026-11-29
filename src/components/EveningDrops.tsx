import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { Check, ChevronRight, Clock, Package, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { eveningDrops } from "@/data/experiences";
import { venueById } from "@/data/venues";
import type { EveningDrop } from "@/data/types";
import qrcodegen from "@/lib/qrcodegen";
import { actions, userStore } from "@/lib/store";
import { track } from "@/lib/analytics";
import { cx, distanceKm, haptic, kmLabel, tenge } from "@/lib/utils";
import { AppPortal, ICON_STROKE, Img, VenueAvatar, spring, toast, useOpen } from "./ui";

/**
 * Полноценный спокойный экран-линза «Дропы» (вечерние боксы со смены −65%):
 * — крупные полноширинные фото без перегрузки бейджами;
 * — прозрачный состав, тактильные слоты и моментальный Slide-to-Reserve.
 */
export function EveningDropsList({ onSelectDrop }: { onSelectDrop: (d: EveningDrop) => void }) {
  const reserved = userStore.use((s) => s.reservedDrops);
  const totalLeft = eveningDrops.reduce(
    (sum, d) => sum + Math.max(0, d.leftBoxes - (reserved.some((r) => r.dropId === d.id) ? 1 : 0)),
    0,
  );

  return (
    <section className="px-5 pb-6">
      <div className="mb-5 flex items-end justify-between gap-3">
        <div>
          <h2 className="t-display">Боксы со смены</h2>
          <p className="t-caption mt-1">Свежая выпечка, роллы и боулы перед закрытием</p>
        </div>
        <span className="shrink-0 rounded-full bg-[#fef3c7] px-3 py-1 text-[12px] font-semibold text-[#92400e] t-num">
          {totalLeft} осталось
        </span>
      </div>

      <div className="space-y-8">
        {eveningDrops.map((d) => {
          const v = venueById[d.venueId];
          const isReserved = reserved.some((r) => r.dropId === d.id);
          const left = Math.max(0, d.leftBoxes - (isReserved ? 1 : 0));
          const pct = Math.round((1 - d.dropPrice / d.originalPrice) * 100);

          return (
            <motion.button
              key={d.id}
              type="button"
              whileTap={{ scale: 0.98 }}
              transition={spring.snappy}
              onClick={() => {
                haptic(6);
                onSelectDrop(d);
              }}
              className="block w-full text-left"
            >
              {/* Чистое фото — ровно 2 сигнала */}
              <div className="relative overflow-hidden rounded-[24px] bg-stone shadow-[0_14px_32px_-20px_rgb(18_19_22/0.3)]">
                <Img src={d.photo} w={760} h={460} className="aspect-[16/10] w-full object-cover" />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15" />

                <span className="absolute left-3.5 top-3.5 rounded-full bg-white/95 px-3 py-1 text-[13px] font-semibold text-ink shadow-sm t-num">
                  −{pct}%
                </span>
                {isReserved ? (
                  <span className="absolute right-3.5 top-3.5 inline-flex items-center gap-1 rounded-full bg-live px-3 py-1 text-[11.5px] font-semibold text-white">
                    <Check className="size-3.5" strokeWidth={2.5} /> Забронирован
                  </span>
                ) : (
                  <span className="frost-dark absolute right-3.5 top-3.5 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11.5px] font-medium text-white t-num">
                    <Clock className="size-3" /> {d.pickupWindow.replace("Сегодня · ", "")}
                  </span>
                )}
              </div>

              {/* Чистая типографика прямо на холсте */}
              <div className="mt-3">
                <div className="flex items-center gap-2 text-[12.5px] font-medium text-ink-2">
                  <VenueAvatar venue={v} size={20} />
                  <span>{v.name}</span>
                  <span>· {kmLabel(distanceKm(v.coords))}</span>
                  <span>· {d.dietaryTag}</span>
                </div>
                <h3 className="mt-1 text-[19px] font-semibold leading-tight tracking-[-0.02em] text-ink">{d.title}</h3>
                <p className="mt-1 text-[13.5px] leading-snug text-ink-2">{d.contentsHint}</p>

                <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-[18px] font-semibold tracking-[-0.02em] text-ink t-num">
                        {tenge(d.dropPrice)}
                      </span>
                      <span className="text-[12.5px] text-ink-3 line-through t-num">{tenge(d.originalPrice)}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5">
                      {Array.from({ length: d.totalBoxes }, (_, i) => (
                        <span
                          key={i}
                          className={cx("h-1.5 w-3.5 rounded-full", i < left ? "bg-[#d97706]" : "bg-stone-2")}
                        />
                      ))}
                      <span className="ml-1 text-[11.5px] font-medium text-ink-3 t-num">
                        {left > 0 ? `${left} из ${d.totalBoxes}` : "Разобрано"}
                      </span>
                    </div>
                  </div>

                  <span className="inline-flex h-10 items-center gap-1 rounded-full bg-ink px-4 text-[13px] font-semibold text-white">
                    {isReserved ? "Открыть QR" : "Забрать"} <ChevronRight className="size-3.5" />
                  </span>
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}

/**
 * Компактная строка-тизер Вечерних дропов для главной линзы «Сегодня» (референс Uber Status Bar на 60fps.design).
 */
export function EveningDropsTeaser({ onOpenDrops }: { onOpenDrops: () => void }) {
  const reserved = userStore.use((s) => s.reservedDrops);
  const totalLeft = eveningDrops.reduce(
    (sum, d) => sum + Math.max(0, d.leftBoxes - (reserved.some((r) => r.dropId === d.id) ? 1 : 0)),
    0,
  );

  return (
    <div className="mb-8 px-5">
      <button
        type="button"
        onClick={() => {
          haptic(6);
          onOpenDrops();
        }}
        className="press flex w-full items-center gap-3.5 rounded-[22px] bg-surface p-3.5 text-left shadow-[var(--shadow-soft)]"
      >
        <div className="flex shrink-0 -space-x-3">
          {eveningDrops.slice(0, 3).map((d) => (
            <Img
              key={d.id}
              src={d.photo}
              w={88}
              h={88}
              className="size-9 shrink-0 rounded-full border-2 border-surface object-cover"
            />
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14.5px] font-semibold tracking-[-0.015em] text-ink">
            Вечерние боксы со смены
          </div>
          <div className="mt-0.5 truncate text-[12.5px] text-ink-2 t-num">
            {totalLeft} боксов сегодня · до −66%
          </div>
        </div>
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-paper text-ink">
          <ChevronRight className="size-4" strokeWidth={2} />
        </span>
      </button>
    </div>
  );
}

/**
 * Шторка бронирования Вечернего дропа с тактильным Slide-to-Reserve и живым QR-кодом.
 * Порталируется в #app-frame на z-[120] поверх BottomNav.
 */
export function DropSheet({ drop, onClose }: { drop: EveningDrop | null; onClose: () => void }) {
  const reserved = userStore.use((s) => (drop ? s.reservedDrops.find((r) => r.dropId === drop.id) : undefined));
  const open = useOpen();

  return (
    <AppPortal>
      <AnimatePresence>
        {drop && (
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
              className="no-scrollbar max-h-[88%] w-full overflow-y-auto rounded-t-[30px] bg-canvas shadow-[0_-20px_50px_-16px_rgb(18_19_22/0.4)]"
              style={{ paddingBottom: "calc(var(--sab) + 22px)" }}
            >
              <DropSheetBody
                drop={drop}
                reservedCode={reserved?.code}
                onClose={onClose}
                onOpenVenue={() => {
                  onClose();
                  open.venue(venueById[drop.venueId]);
                }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppPortal>
  );
}

function DropSheetBody({
  drop,
  reservedCode,
  onClose,
  onOpenVenue,
}: {
  drop: EveningDrop;
  reservedCode?: string;
  onClose: () => void;
  onOpenVenue: () => void;
}) {
  const v = venueById[drop.venueId];
  const pct = Math.round((1 - drop.dropPrice / drop.originalPrice) * 100);
  const left = Math.max(0, drop.leftBoxes - (reservedCode ? 1 : 0));

  const qr = useMemo(() => {
    if (!reservedCode) return null;
    const q = qrcodegen.QrCode.encodeText(`https://hostess.kz/drop/${reservedCode}`, qrcodegen.QrCode.Ecc.MEDIUM);
    const cells: string[] = [];
    for (let y = 0; y < q.size; y++) {
      for (let x = 0; x < q.size; x++) {
        if (q.getModule(x, y)) cells.push(`M${x},${y}h1v1h-1z`);
      }
    }
    return { size: q.size, d: cells.join("") };
  }, [reservedCode]);

  const handleReserve = () => {
    haptic(14);
    const code = actions.reserveDrop(drop.id);
    track("outbound_click", v.id);
    actions.pushNotification({
      title: `Бокс забронирован · ${v.name}`,
      body: `Покажите код ${code} на кассе (${drop.pickupWindow}).`,
      venueId: v.id,
    });
    toast({ title: "Вечерний бокс забронирован!", body: `${v.name} · ${drop.pickupWindow}` });
  };

  return (
    <div>
      <div className="relative h-[220px] overflow-hidden bg-ink">
        <Img src={drop.photo} w={840} h={480} eager className="size-full object-cover" />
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
          <span className="rounded-full bg-[#d97706] px-3 py-1 text-[12px] font-semibold text-white t-num">
            −{pct}%
          </span>
          <span className="frost-dark rounded-full px-2.5 py-1 text-[11.5px] font-medium text-white">
            {drop.dietaryTag}
          </span>
        </div>
      </div>

      <div className="relative -mt-7 px-5">
        <button
          type="button"
          onClick={onOpenVenue}
          className="press inline-flex items-center gap-2 rounded-full bg-white py-1.5 pl-1.5 pr-3 text-ink shadow-[var(--shadow-soft)]"
        >
          <VenueAvatar venue={v} size={24} />
          <span className="text-[13px] font-semibold text-ink">{v.name}</span>
          <ChevronRight className="size-3.5 text-ink-3" />
        </button>

        <h3 className="t-display mt-3">{drop.title}</h3>

        <div className="mt-3 rounded-[20px] bg-surface p-3.5 shadow-[var(--shadow-hairline)]">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-ink-2">
            <Package className="size-4 text-[#d97706]" strokeWidth={ICON_STROKE} />
            Что обычно внутри
          </div>
          <p className="mt-1.5 text-[14px] leading-snug text-ink">{drop.contentsHint}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-2.5 text-[12px] text-ink-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-paper px-2.5 py-1 font-medium">
              <Clock className="size-3.5 text-ink-3" /> {drop.pickupWindow}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#fef3c7] px-2.5 py-1 font-semibold text-[#92400e] t-num">
              Осталось {left} из {drop.totalBoxes}
            </span>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-[20px] bg-paper px-4 py-3">
          <div>
            <div className="text-[11.5px] text-ink-3">Наполнение витрины на ~{tenge(drop.originalPrice)}</div>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="text-[24px] font-semibold tracking-[-0.03em] text-ink t-num">{tenge(drop.dropPrice)}</span>
              <span className="rounded-full bg-live-soft px-2 py-0.5 text-[11.5px] font-semibold text-live t-num">
                Экономия {tenge(drop.originalPrice - drop.dropPrice)}
              </span>
            </div>
          </div>
        </div>

        {reservedCode && qr ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={spring.base}
            className="obsidian-gold micro-grain mt-4 overflow-hidden rounded-[24px] p-4 text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#e5b95c]">
                  <Sparkles className="size-3.5" /> Бокс закреплён за вами
                </div>
                <div className="t-mono mt-1.5 text-[18px] font-semibold tracking-[0.06em]">{reservedCode}</div>
                <div className="mt-1 text-[12px] text-white/65">Покажите этот QR на кассе · оплата при выдаче</div>
                <button
                  type="button"
                  onClick={() => {
                    haptic(8);
                    actions.cancelDrop(drop.id);
                    toast({ title: "Бронь отменена", body: "Бокс снова доступен другим гостям" });
                  }}
                  className="mt-3 text-[12px] font-medium text-white/55 underline underline-offset-4"
                >
                  Отменить бронь
                </button>
              </div>
              <div className="shrink-0 rounded-[14px] bg-white p-2">
                <svg viewBox={`-1 -1 ${qr.size + 2} ${qr.size + 2}`} className="size-[76px]" aria-label={reservedCode}>
                  <rect x="-1" y="-1" width={qr.size + 2} height={qr.size + 2} fill="#ffffff" />
                  <path d={qr.d} fill="#121316" />
                </svg>
              </div>
            </div>
          </motion.div>
        ) : (
          <div className="mt-4">
            <SlideToReserve label={`Свайп · забрать за ${tenge(drop.dropPrice)}`} onConfirm={handleReserve} />
          </div>
        )}
      </div>
    </div>
  );
}

function SlideToReserve({ label, onConfirm }: { label: string; onConfirm: () => void }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const [done, setDone] = useState(false);
  const [maxDrag, setMaxDrag] = useState(250);

  // Точно измеряем реальную ширину трека: белый кружок (44px) + 6px отступы с каждой стороны = 56px
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const measure = () => setMaxDrag(Math.max(120, el.clientWidth - 56));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Заливка строго привязана к правому краю бегунка (x + 44px) — ноль вылетания и неравномерности!
  const fillWidth = useTransform(x, (v) => Math.max(44, Math.min(maxDrag + 44, v + 44)));
  const textOpacity = useTransform(x, [0, Math.min(110, maxDrag * 0.45)], [1, 0]);

  return (
    <div
      ref={trackRef}
      onClick={() => {
        if (!done) {
          setDone(true);
          animate(x, maxDrag, { duration: 0.28, ease: [0.16, 1, 0.3, 1] });
          setTimeout(onConfirm, 140);
        }
      }}
      className="relative flex h-[56px] w-full cursor-pointer items-center overflow-hidden rounded-full bg-ink p-[6px] text-white shadow-[0_14px_30px_-14px_rgb(18_19_22/0.6)] select-none"
    >
      <motion.div
        aria-hidden
        style={{ width: fillWidth }}
        className="pointer-events-none absolute bottom-[6px] left-[6px] top-[6px] rounded-full bg-[#d97706]/35"
      />
      <motion.div
        style={{ opacity: textOpacity }}
        className="pointer-events-none absolute inset-0 grid place-items-center pl-9 text-[14px] font-semibold tracking-[-0.01em]"
      >
        {label}
      </motion.div>
      <motion.div
        drag="x"
        dragConstraints={{ left: 0, right: maxDrag }}
        dragElastic={0}
        dragMomentum={false}
        style={{ x }}
        onClick={(e) => e.stopPropagation()}
        onDragEnd={(_, info) => {
          if (x.get() > maxDrag * 0.62 || info.velocity.x > 550) {
            setDone(true);
            animate(x, maxDrag, spring.snappy);
            setTimeout(onConfirm, 120);
          } else {
            animate(x, 0, spring.base);
          }
        }}
        className="relative z-10 grid size-[44px] shrink-0 place-items-center rounded-full bg-white text-ink shadow-md"
      >
        <ChevronRight className="size-5" strokeWidth={2.4} />
      </motion.div>
    </div>
  );
}
