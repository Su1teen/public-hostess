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

/** Сколько боксов осталось прямо сейчас (с учётом брони пользователя). */
export function useDropsLeft() {
  const reserved = userStore.use((s) => s.reservedDrops);
  return eveningDrops.reduce(
    (sum, d) => sum + Math.max(0, d.leftBoxes - (reserved.some((r) => r.dropId === d.id) ? 1 : 0)),
    0,
  );
}

/**
 * Вечерние боксы без отдельного раздела: живут чипом в рабочей зоне ленты (рядом с категориями),
 * меткой на карте и в поиске. Чип открывает эту компактную шторку со списком — одна строка на бокс.
 */
export function DropsListSheet({
  open,
  onClose,
  onSelectDrop,
}: {
  open: boolean;
  onClose: () => void;
  onSelectDrop: (d: EveningDrop) => void;
}) {
  const reserved = userStore.use((s) => s.reservedDrops);
  const totalLeft = useDropsLeft();
  const y = useMotionValue(0);

  return (
    <AppPortal>
      <AnimatePresence>
        {open && (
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
              style={{ y, paddingBottom: "calc(var(--sab) + 18px)" }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(_, i) => (i.offset.y > 90 || i.velocity.y > 600 ? onClose() : animate(y, 0, spring.snappy))}
              onClick={(e) => e.stopPropagation()}
              className="no-scrollbar max-h-[82%] w-full overflow-y-auto rounded-t-[30px] bg-canvas shadow-[0_-20px_50px_-16px_rgb(18_19_22/0.4)]"
            >
              <div className="sticky top-0 z-10 bg-canvas/92 px-5 pb-3 pt-2.5 backdrop-blur-md">
                <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-stone-2" />
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="t-title flex items-center gap-1.5">
                      <Package className="size-[18px] text-[#d97706]" strokeWidth={ICON_STROKE} />
                      Вечерние боксы
                    </h2>
                    <p className="t-caption mt-0.5">Остатки со смены до −66% · самовывоз сегодня</p>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Закрыть"
                    className="press grid size-8 shrink-0 place-items-center rounded-full bg-stone text-ink"
                  >
                    <X className="size-4" strokeWidth={2} />
                  </button>
                </div>
                <div className="mt-2 inline-flex rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#92400e] t-num">
                  {totalLeft} осталось сегодня
                </div>
              </div>

              <div className="divide-y divide-line px-5">
                {eveningDrops.map((d) => {
                  const v = venueById[d.venueId];
                  const isReserved = reserved.some((r) => r.dropId === d.id);
                  const left = Math.max(0, d.leftBoxes - (isReserved ? 1 : 0));
                  const pct = Math.round((1 - d.dropPrice / d.originalPrice) * 100);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        haptic(6);
                        onSelectDrop(d);
                      }}
                      className="press flex w-full items-center gap-3 py-3 text-left"
                    >
                      <div className="relative shrink-0">
                        <Img src={d.photo} w={132} h={132} className="size-[66px] rounded-[16px] object-cover" />
                        <span className="absolute -left-1 -top-1 rounded-full bg-white px-1.5 py-0.5 text-[10.5px] font-semibold text-ink shadow-sm t-num">
                          −{pct}%
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-ink-3">
                          <VenueAvatar venue={v} size={16} />
                          <span className="truncate">{v.name}</span>
                          <span className="shrink-0">· {kmLabel(distanceKm(v.coords))}</span>
                        </div>
                        <div className="mt-0.5 truncate text-[14.5px] font-semibold tracking-[-0.015em] text-ink">
                          {d.title}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-[12px] t-num">
                          <span className="font-semibold text-ink">{tenge(d.dropPrice)}</span>
                          <span className="text-ink-3 line-through">{tenge(d.originalPrice)}</span>
                          <span className="inline-flex items-center gap-0.5 text-ink-3">
                            <Clock className="size-3" /> {d.pickupWindow.replace("Сегодня · ", "")}
                          </span>
                        </div>
                      </div>
                      <span
                        className={cx(
                          "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold t-num",
                          isReserved
                            ? "bg-live-soft text-live"
                            : left > 0
                              ? "bg-[#fef3c7] text-[#92400e]"
                              : "bg-stone text-ink-3",
                        )}
                      >
                        {isReserved ? (
                          <span className="inline-flex items-center gap-0.5">
                            <Check className="size-3" strokeWidth={2.6} /> QR
                          </span>
                        ) : left > 0 ? (
                          `${left} шт`
                        ) : (
                          "Нет"
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppPortal>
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
            <div className="text-[11.5px] text-ink-3">Обычная цена набора — {tenge(drop.originalPrice)}</div>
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
            <SlideToReserve label={`Потяните — забрать за ${tenge(drop.dropPrice)}`} onConfirm={handleReserve} />
            <div className="mt-2 text-center text-[11.5px] text-ink-3">
              Оплата при получении на кассе · бронь бесплатна
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SlideToReserve({ label, onConfirm }: { label: string; onConfirm: () => void }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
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
      className="relative flex h-[56px] w-full items-center overflow-hidden rounded-full bg-ink p-[6px] text-white shadow-[0_14px_30px_-14px_rgb(18_19_22/0.6)] select-none"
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
