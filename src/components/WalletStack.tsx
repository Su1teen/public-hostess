import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from "motion/react";
import { CalendarCheck2, Check, Crown, MapPin, Nfc, Package, QrCode, Smartphone, Ticket as TicketIcon, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { cityEvents, dropById, loyaltyCards } from "@/data/experiences";
import { venueById } from "@/data/venues";
import type { LoyaltyCard, Promo } from "@/data/types";
import qrcodegen from "@/lib/qrcodegen";
import { actions, userStore } from "@/lib/store";
import { cx, haptic, tenge } from "@/lib/utils";
import { AppPortal, ICON_STROKE, Img, VenueAvatar, spring, toast, useOpen } from "./ui";

/**
 * Hostess Wallet (референсы Turf Passbook на Refero + Pocket Pass на 21st.dev + Airbnb Card Split на 60fps.design):
 * — спокойная Platinum-карта баланса с 3D-бликом;
 * — стопка фото-карт лояльности, заправленных в тактильный Passbook-карман снизу;
 * — нажатие вытягивает карту и открывает чистый QR + Hostess NFC поверх всего (AppPortal z-[120]).
 */
export function WalletStack({ onOpenDrop }: { onOpenDrop?: (dropId: string) => void }) {
  const s = userStore.use();
  const [selectedCard, setSelectedCard] = useState<LoyaltyCard | null>(null);
  const [fanned, setFanned] = useState(false);
  const open = useOpen();
  const navigate = useNavigate();
  const activeBookings = s.bookings.filter((b) => b.status !== "declined");

  const totalPoints = loyaltyCards.reduce((sum, c) => sum + c.points, 0);
  const totalVisits = loyaltyCards.reduce((sum, c) => sum + c.visits, 0) + s.reservedDrops.length;
  const toBlack = Math.max(0, 91 - totalVisits);

  return (
    <div className="space-y-8">
      {/* 1. Карта резидента Hostess Platinum */}
      <ResidentPassCard
        points={totalPoints}
        visits={totalVisits}
        toBlack={toBlack}
        walletAdded={s.walletPassAdded}
        onAddWallet={() => {
          haptic(12);
          actions.setWalletPassAdded();
          toast({
            title: "Hostess Pass добавлен в Apple Wallet",
            body: "Карта напомнит о дропах и баллах в 300 м от любимых мест",
          });
        }}
      />

      {/* 2. Активные пропуска и брони на сегодня */}
      {(s.reservedDrops.length > 0 || s.bookedEvents.length > 0 || activeBookings.length > 0) && (
        <section>
          <h2 className="t-title mb-3">На сегодня</h2>
          <div className="space-y-2.5">
            {activeBookings.map((b) => {
              const v = venueById[b.venueId];
              if (!v) return null;
              const isConfirmed = b.status === "confirmed";
              const isLinkReady = b.status === "link_sent";
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => navigate(isLinkReady || isConfirmed ? `/booking/confirm/${b.id}` : `/venue/${v.id}`)}
                  className="press flex w-full items-center gap-3 rounded-[22px] bg-surface p-3 text-left shadow-[var(--shadow-soft)]"
                >
                  <Img src={v.photos[0]} w={120} h={120} className="size-14 shrink-0 rounded-[14px] object-cover" />
                  <div className="min-w-0 flex-1">
                    <div
                      className={cx(
                        "flex items-center gap-1.5 text-[11.5px] font-semibold",
                        isConfirmed ? "text-live" : isLinkReady ? "text-[#800020]" : "text-ink-3",
                      )}
                    >
                      <CalendarCheck2 className="size-3" />
                      {isConfirmed
                        ? "Бронь подтверждена"
                        : isLinkReady
                          ? "Нужно подтвердить бронь"
                          : "Ожидает оплаты в WhatsApp"}
                    </div>
                    <div className="truncate text-[14.5px] font-semibold text-ink">{v.name}</div>
                    <div className="text-[12px] text-ink-3 t-num">
                      {b.day}, {b.time} · {b.guests} чел.
                    </div>
                  </div>
                  <span
                    className={cx(
                      "shrink-0 rounded-full px-3 py-1.5 text-[11.5px] font-semibold",
                      isConfirmed
                        ? "bg-live-soft text-live"
                        : isLinkReady
                          ? "bg-[#800020] text-white"
                          : "bg-paper text-ink-2",
                    )}
                  >
                    {isConfirmed ? "Готово" : isLinkReady ? "Подтвердить" : "Открыть"}
                  </span>
                </button>
              );
            })}
            {s.reservedDrops.map((r) => {
              const d = dropById[r.dropId];
              if (!d) return null;
              const v = venueById[d.venueId];
              return (
                <button
                  key={r.dropId}
                  type="button"
                  onClick={() => onOpenDrop?.(d.id)}
                  className="press flex w-full items-center gap-3 rounded-[22px] bg-surface p-3 text-left shadow-[var(--shadow-soft)]"
                >
                  <Img src={d.photo} w={120} h={120} className="size-14 shrink-0 rounded-[14px] object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#b45309]">
                      <Package className="size-3" /> Бокс · {v.name}
                    </div>
                    <div className="truncate text-[14.5px] font-semibold text-ink">{d.title}</div>
                    <div className="text-[12px] text-ink-3">{d.pickupWindow}</div>
                  </div>
                  <span className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-ink text-white">
                    <QrCode className="size-4" strokeWidth={ICON_STROKE} />
                  </span>
                </button>
              );
            })}

            {s.bookedEvents.map((b) => {
              const ev = cityEvents.find((e) => e.id === b.eventId);
              if (!ev) return null;
              const v = venueById[ev.venueId];
              return (
                <div
                  key={b.eventId}
                  className="flex items-center gap-3 rounded-[22px] bg-surface p-3 shadow-[var(--shadow-soft)]"
                >
                  <Img src={ev.photo} w={120} h={120} className="size-14 shrink-0 rounded-[14px] object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-accent">
                      <TicketIcon className="size-3" /> {ev.dayLabel} · {ev.time}
                    </div>
                    <div className="truncate text-[14.5px] font-semibold text-ink">{ev.title}</div>
                    <div className="t-mono text-[11.5px] text-ink-3">
                      {b.code} · {v.name}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Turf × Pocket Pass: стопка карт лояльности в тактильном кармане Passbook */}
      <section>
        <div className="mb-4 flex items-baseline justify-between gap-2">
          <h2 className="t-title">Карты лояльности</h2>
          <button
            type="button"
            onClick={() => {
              haptic(6);
              setFanned((v) => !v);
            }}
            className="press shrink-0 whitespace-nowrap text-[12.5px] font-semibold text-accent"
          >
            {fanned ? "Свернуть" : "Показать все"}
          </button>
        </div>

        <div className="relative pt-1">
          {loyaltyCards.map((card, index) => {
            const v = venueById[card.venueId];
            return (
              <motion.button
                key={card.id}
                type="button"
                layout
                initial={false}
                animate={{
                  marginTop: index === 0 ? 0 : fanned ? 10 : -72,
                  scale: fanned ? 1 : 0.96 + index * 0.01,
                }}
                whileTap={{ scale: 0.98 }}
                whileHover={{ y: fanned ? -3 : -10 }}
                transition={spring.base}
                onClick={() => {
                  haptic(8);
                  setSelectedCard(card);
                }}
                style={{ zIndex: index + 1 }}
                className="relative block h-[132px] w-full overflow-hidden rounded-[24px] text-left text-white shadow-[0_-8px_22px_-12px_rgb(18_19_22/0.45),0_14px_28px_-16px_rgb(18_19_22/0.55)] ring-1 ring-white/18"
              >
                <Img src={card.photo} w={760} h={320} className="absolute inset-0 size-full object-cover" />
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: `linear-gradient(115deg, color-mix(in oklab, ${card.tint} 88%, #000) 0%, color-mix(in oklab, ${card.tint} 60%, transparent) 58%, rgb(10 10 14 / 0.86) 100%)`,
                  }}
                />

                <div className="relative flex h-full flex-col justify-between p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <VenueAvatar venue={v} size={28} />
                      <div className="min-w-0">
                        <div className="truncate text-[15.5px] font-semibold tracking-[-0.018em] text-white">
                          {v.name}
                        </div>
                        <div className="text-[11px] text-white/65">
                          Кэшбэк {card.cashbackPct}% · {card.visits} визитов
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="text-[16.5px] font-semibold tracking-[-0.02em] text-white t-num">
                        {tenge(card.points)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="t-mono text-[11px] tracking-[0.14em] text-white/55">{card.cardNo}</span>
                    <span
                      className={cx(
                        "rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em]",
                        card.tier === "Black"
                          ? "bg-[#e5b95c] text-ink"
                          : "border border-white/25 bg-white/12 text-white",
                      )}
                    >
                      {card.tier}
                    </span>
                  </div>
                </div>
              </motion.button>
            );
          })}

          {/* Тактильный карман Passbook (Turf × Pocket Pass) */}
          {!fanned && (
            <button
              type="button"
              onClick={() => {
                haptic(6);
                setFanned(true);
              }}
              className="passbook-pocket press relative z-20 -mt-10 flex h-[64px] w-full items-center justify-between rounded-[24px] px-5 text-white"
            >
              <span className="text-[13px] font-semibold tracking-[-0.01em] text-white/90">
                Ваши карты · {loyaltyCards.length} заведений
              </span>
              <span className="text-[11.5px] font-medium text-[#e5b95c] t-num">1 балл = 1&nbsp;₸</span>
            </button>
          )}
        </div>
      </section>

      <AppPortal>
        <AnimatePresence>
          {selectedCard && (
            <LoyaltyCardModal
              card={selectedCard}
              onClose={() => setSelectedCard(null)}
              onOpenVenue={() => {
                const v = venueById[selectedCard.venueId];
                setSelectedCard(null);
                open.venue(v);
              }}
            />
          )}
        </AnimatePresence>
      </AppPortal>
    </div>
  );
}

function ResidentPassCard({
  points,
  visits,
  toBlack,
  walletAdded,
  onAddWallet,
}: {
  points: number;
  visits: number;
  toBlack: number;
  walletAdded: boolean;
  onAddWallet: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const sx = useSpring(px, { stiffness: 180, damping: 24 });
  const sy = useSpring(py, { stiffness: 180, damping: 24 });
  const rotY = useTransform(sx, [0, 1], [-6, 6]);
  const rotX = useTransform(sy, [0, 1], [5, -5]);
  const gx = useTransform(sx, [0, 1], ["12%", "88%"]);
  const gy = useTransform(sy, [0, 1], ["12%", "88%"]);
  const glare = useMotionTemplate`radial-gradient(circle at ${gx} ${gy}, rgb(229 185 92 / 0.25) 0%, transparent 56%)`;

  const progress = Math.min(100, Math.round((visits / 91) * 100));

  return (
    <div style={{ perspective: 900 }}>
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
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#e5b95c]">
              <Crown className="size-3.5" /> Hostess Platinum
            </span>
            <span className="text-[11.5px] font-medium text-white/60 t-num">1 балл = 1&nbsp;₸</span>
          </div>

          <div className="mt-4 flex items-end justify-between gap-3">
            <div>
              <div className="text-[12px] text-white/60">Доступно к списанию</div>
              <div className="mt-1 text-[32px] font-semibold leading-none tracking-[-0.03em] text-white t-num">
                {tenge(points)}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[12px] text-white/60">Визиты</div>
              <div className="text-[20px] font-semibold text-white t-num">{visits}</div>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between text-[11.5px]">
              <span className="text-white/75">{toBlack > 0 ? `До статуса Black — ${toBlack} визита` : "Статус Black открыт"}</span>
              <span className="font-semibold text-[#e5b95c] t-num">{progress}%</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/14">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-[#e5b95c] to-[#f8df9d]"
                initial={false}
                animate={{ width: `${progress}%` }}
                transition={spring.base}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onAddWallet}
            className={cx(
              "press mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-[14px] text-[13px] font-semibold transition-colors",
              walletAdded ? "border border-white/15 bg-white/10 text-white" : "bg-white text-ink",
            )}
          >
            {walletAdded ? (
              <>
                <Check className="size-4 text-[#4ade80]" strokeWidth={2.4} /> В Apple Wallet · гео-напоминания вкл.
              </>
            ) : (
              <>
                <Smartphone className="size-4" strokeWidth={ICON_STROKE} /> Добавить в Apple Wallet
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/**
 * QR карты лояльности. Если передана акция — она «прикреплена» к QR:
 * официант сканирует карту, и скидка по акции применяется вместе с кэшбэком.
 */
export function LoyaltyCardModal({
  card,
  promo,
  onClose,
  onOpenVenue,
}: {
  card: LoyaltyCard;
  promo?: Promo;
  onClose: () => void;
  onOpenVenue?: () => void;
}) {
  const v = venueById[card.venueId];
  const [nfcDone, setNfcDone] = useState(false);

  const qr = useMemo(() => {
    const q = qrcodegen.QrCode.encodeText(
      `https://hostess.kz/loyalty/${card.id}/${card.cardNo.replace(/\s/g, "")}${promo ? `?promo=${promo.id}` : ""}`,
      qrcodegen.QrCode.Ecc.MEDIUM,
    );
    const cells: string[] = [];
    for (let y = 0; y < q.size; y++) {
      for (let x = 0; x < q.size; x++) {
        if (q.getModule(x, y)) cells.push(`M${x},${y}h1v1h-1z`);
      }
    }
    return { size: q.size, d: cells.join("") };
  }, [card.cardNo, card.id, promo]);

  return (
    <motion.div
      className="absolute inset-0 z-[120] flex items-end bg-ink/55 backdrop-blur-[5px]"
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
        className="w-full rounded-t-[30px] bg-canvas px-5 pt-4 shadow-[0_-24px_60px_-18px_rgb(0_0_0/0.5)]"
        style={{ paddingBottom: "calc(var(--sab) + 24px)" }}
      >
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <VenueAvatar venue={v} size={34} ring />
            <div>
              <div className="text-[16px] font-semibold tracking-[-0.015em] text-ink">{v.name}</div>
              <div className="text-[12px] text-ink-3">
                {card.tier} · кэшбэк {card.cashbackPct}% · {tenge(card.points)} доступно
              </div>
            </div>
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

        {promo && (
          <div className="mb-2.5 flex items-center gap-3 rounded-[18px] bg-surface p-2.5 shadow-[var(--shadow-hairline)]">
            <Img src={promo.photo} w={96} h={96} eager className="size-12 shrink-0 rounded-[12px] object-cover" />
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-semibold text-live">Акция прикреплена к карте</div>
              <div className="truncate text-[14px] font-semibold text-ink">{promo.title}</div>
            </div>
            <span className="shrink-0 rounded-full bg-ink px-2.5 py-1 text-[12px] font-semibold text-white t-num">{promo.badge}</span>
          </div>
        )}

        <div className="obsidian-gold micro-grain flex flex-col items-center rounded-[26px] p-5 text-center text-white">
          <div className="rounded-[18px] bg-white p-3.5 shadow-lg">
            <svg viewBox={`-1 -1 ${qr.size + 2} ${qr.size + 2}`} className="size-[164px]" aria-label={card.cardNo}>
              <rect x="-1" y="-1" width={qr.size + 2} height={qr.size + 2} fill="#ffffff" />
              <path d={qr.d} fill="#121316" />
            </svg>
          </div>
          <div className="t-mono mt-3 text-[15px] font-semibold tracking-[0.14em] text-[#e5b95c]">{card.cardNo}</div>
          <div className="mt-1 text-[12px] text-white/65">
            {promo
              ? `Покажите на кассе: скидка по акции + кэшбэк ${card.cashbackPct}% баллами`
              : "Покажите официанту для списания или начисления баллов"}
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              haptic(14);
              setNfcDone(true);
              toast({
                title: `NFC чекин · ${v.name}`,
                body: "+250 приветственных баллов начислено в ваш кошелёк",
              });
            }}
            className={cx(
              "press flex h-11 items-center justify-center gap-1.5 rounded-[15px] text-[13px] font-semibold transition-colors",
              nfcDone ? "bg-live text-white" : "bg-ink text-white",
            )}
          >
            {nfcDone ? (
              <>
                <Check className="size-4" strokeWidth={2.4} /> Чекин +250 б
              </>
            ) : (
              <>
                <Nfc className="size-4 text-[#e5b95c]" /> Hostess NFC
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenVenue ?? onClose}
            className="press flex h-11 items-center justify-center gap-1.5 rounded-[15px] bg-surface text-[13px] font-semibold text-ink shadow-[var(--shadow-hairline)]"
          >
            {onOpenVenue ? (
              <>
                <MapPin className="size-4 text-ink-2" /> Страница места
              </>
            ) : (
              "Готово"
            )}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
