import { AnimatePresence, motion, useMotionValue, useTransform } from "motion/react";
import { Check, ChevronRight, Clock, Package, Sparkles, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { eveningDrops } from "@/data/experiences";
import { venueById } from "@/data/venues";
import type { EveningDrop } from "@/data/types";
import qrcodegen from "@/lib/qrcodegen";
import { actions, userStore } from "@/lib/store";
import { track } from "@/lib/analytics";
import { cx, distanceKm, haptic, kmLabel, tenge } from "@/lib/utils";
import { AppPortal, ICON_STROKE, Img, VenueAvatar, spring, toast, useOpen } from "./ui";

export function EveningDropsRail({ onSelectDrop }: { onSelectDrop: (d: EveningDrop) => void }) {
  const reserved = userStore.use((s) => s.reservedDrops);
  const totalLeft = eveningDrops.reduce(
    (sum, d) => sum + Math.max(0, d.leftBoxes - (reserved.some((r) => r.dropId === d.id) ? 1 : 0)),
    0,
  );

  return (
    <section className="mb-7">
      <div className="flex items-end justify-between px-4 pb-3">
        <div>
          <div className="t-micro mb-1 flex items-center gap-1.5 !text-[#b45309]">
            <span className="relative inline-flex size-1.5">
              <span
                className="absolute inset-0 rounded-full bg-[#d97706]"
                style={{ animation: "live-dot 2s ease-out infinite" }}
              />
              <span className="relative size-1.5 rounded-full bg-[#d97706]" />
            </span>
            Вечерние дропы · −65%
          </div>
          <h2 className="t-title">Свежие боксы со смены</h2>
        </div>
        <span className="rounded-full bg-[#fef3c7] px-2.5 py-1 text-[11.5px] font-semibold text-[#92400e] t-num">
          {totalLeft} боксов
        </span>
      </div>

      <div className="rail gap-3">
        {eveningDrops.map((d) => {
          const v = venueById[d.venueId];
          const isReserved = reserved.some((r) => r.dropId === d.id);
          const left = Math.max(0, d.leftBoxes - (isReserved ? 1 : 0));
          const pct = Math.round((1 - d.dropPrice / d.originalPrice) * 100);

          return (
            <motion.button
              key={d.id}
              type="button"
              whileTap={{ scale: 0.97 }}
              transition={spring.snappy}
              onClick={() => {
                haptic(6);
                onSelectDrop(d);
              }}
              style={{ ["--glow" as string]: d.accent }}
              className="poster-ambient group relative w-[258px] shrink-0 snap-start overflow-hidden rounded-[24px] bg-surface text-left"
            >
              <div className="relative aspect-[16/11] w-full overflow-hidden bg-stone">
                <Img src={d.photo} w={520} h={360} className="size-full object-cover" />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/15" />

                {/* Верхняя строка: скидка + статус */}
                <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
                  <span className="rounded-full bg-white px-2.5 py-1 text-[12.5px] font-semibold leading-none text-ink shadow-sm t-num">
                    −{pct}%
                  </span>
                  {isReserved ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-live px-2.5 py-1 text-[11px] font-semibold text-white">
                      <Check className="size-3" strokeWidth={2.5} /> Ваш бокс
                    </span>
                  ) : (
                    <span className="frost-dark inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-white t-num">
                      <Clock className="size-3" /> {d.pickupWindow.replace("Сегодня · ", "")}
                    </span>
                  )}
                </div>

                {/* Низ фото: заведение + название */}
                <div className="absolute inset-x-3 bottom-2.5 text-white">
                  <div className="flex items-center gap-1.5 text-[11.5px] text-white/80">
                    <VenueAvatar venue={v} size={18} />
                    <span className="truncate font-medium">{v.name}</span>
                    <span>· {kmLabel(distanceKm(v.coords))}</span>
                  </div>
                  <div className="mt-1 truncate text-[16px] font-semibold leading-tight tracking-[-0.018em]">
                    {d.title}
                  </div>
                </div>
              </div>

              {/* Нижняя часть карточки: состав, шкала слотов и якорная цена */}
              <div className="p-3">
                <p className="line-clamp-2 min-h-[32px] text-[12px] leading-snug text-ink-2">{d.contentsHint}</p>

                {/* Тактильные слоты оставшихся боксов */}
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: d.totalBoxes }, (_, i) => (
                      <span
                        key={i}
                        className={cx(
                          "h-1.5 w-3.5 rounded-full transition-colors",
                          i < left ? "bg-[#d97706]" : "bg-stone-2",
                        )}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-semibold text-ink-2 t-num">
                    {left > 0 ? `Осталось ${left} из ${d.totalBoxes}` : "Разобрано"}
                  </span>
                </div>

                <div className="mt-2.5 flex items-baseline justify-between border-t border-line pt-2.5">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[17px] font-semibold tracking-[-0.02em] text-ink t-num">
                      {tenge(d.dropPrice)}
                    </span>
                    <span className="text-[12px] text-ink-3 line-through t-num">{tenge(d.originalPrice)}</span>
                  </div>
                  <span className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-accent">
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
 * Шторка бронирования Вечернего дропа с тактильным Slide-to-Reserve и живым QR-кодом.
 * Всегда рендерится на z-[95] поверх всего интерфейса — ноль перекрытий!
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
      {/* Фото-шапка */}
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
            Вечерний дроп −{pct}%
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

        {/* Прозрачный состав бокса */}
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

        {/* Якорная цена и экономия */}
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

        {/* Либо активный QR-пасс, либо тактильный Slide-to-Reserve */}
        {reservedCode && qr ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={spring.base}
            className="obsidian-gold micro-grain mt-4 overflow-hidden rounded-[24px] p-4 text-white"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#e5b95c]">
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

/** Тактильный слайдер «Свайп чтобы забрать» (работает и свайпом, и быстрым нажатием по треку). */
function SlideToReserve({ label, onConfirm }: { label: string; onConfirm: () => void }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const [done, setDone] = useState(false);
  const maxDrag = 250;
  const textOpacity = useTransform(x, [0, 110], [1, 0]);
  const fillWidth = useTransform(x, [0, maxDrag], [56, 360]);

  return (
    <div
      ref={trackRef}
      onClick={() => {
        if (!done) {
          setDone(true);
          onConfirm();
        }
      }}
      className="relative flex h-[56px] w-full cursor-pointer items-center overflow-hidden rounded-full bg-ink p-1.5 text-white shadow-[0_14px_30px_-14px_rgb(18_19_22/0.6)] select-none"
    >
      <motion.div
        aria-hidden
        style={{ width: fillWidth }}
        className="pointer-events-none absolute inset-y-1.5 left-1.5 rounded-full bg-[#d97706]/30"
      />
      <motion.div
        style={{ opacity: textOpacity }}
        className="pointer-events-none absolute inset-0 grid place-items-center pl-8 text-[14px] font-semibold tracking-[-0.01em]"
      >
        {label}
      </motion.div>
      <motion.div
        drag="x"
        dragConstraints={{ left: 0, right: maxDrag }}
        dragElastic={0.05}
        style={{ x }}
        onClick={(e) => e.stopPropagation()}
        onDragEnd={(_, info) => {
          const width = (trackRef.current?.offsetWidth ?? 320) - 60;
          if (info.offset.x > width * 0.55) {
            setDone(true);
            onConfirm();
          } else {
            x.set(0);
          }
        }}
        className="relative z-10 grid size-[44px] place-items-center rounded-full bg-white text-ink shadow-md"
      >
        <ChevronRight className="size-5" strokeWidth={2.4} />
      </motion.div>
    </div>
  );
}
