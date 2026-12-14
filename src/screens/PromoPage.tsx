import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { ArrowUpRight, CalendarClock, Check, ChevronRight, Clock, MapPin, MessageCircle, QrCode, Send, UserPlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { promoById } from "@/data/promos";
import { venueById } from "@/data/venues";
import { districtById, friends, kindLabel } from "@/data/meta";
import { sized } from "@/data/images";
import { BackButton, PageShell } from "@/components/PageShell";
import { EndlessGrid } from "@/components/Endless";
import { LoyaltyCardModal } from "@/components/WalletStack";
import { loyaltyCardFor } from "@/data/experiences";
import { openOutbound, sharePromo } from "@/components/PromoCard";
import {
  AppPortal,
  ICON_STROKE,
  Img,
  InviteTray,
  LiveChip,
  ProgressiveBlur,
  RollNumber,
  SaveButton,
  SubscribeButton,
  VenueAvatar,
  spring,
  useOpen,
} from "@/components/ui";
import { track, useDwell } from "@/lib/analytics";
import { liveFollowersCount, userStore } from "@/lib/store";
import { canBook, compact, cx, daysLeft, distanceKm, haptic, kmLabel, quoteText, savedVerb, tenge, typograph } from "@/lib/utils";
import { staticMap } from "@/lib/map";

const PARTY_SIZES = [1, 2, 4, 6] as const;

export function PromoPage() {
  const { id = "" } = useParams();
  const promo = promoById[id];
  const scrollRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll({ container: scrollRef });
  const heroScale = useTransform(scrollY, [-180, 0, 360], [1.18, 1, 1.08]);
  const heroY = useTransform(scrollY, [0, 360], [0, 100]);
  const headerBg = useTransform(scrollY, [240, 310], [0, 1]);
  const open = useOpen();
  const navigate = useNavigate();
  const [guests, setGuests] = useState<number>(promo?.moods.includes("date") ? 2 : 1);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const subs = userStore.use((s) => s.subscriptions);

  useDwell(promo?.venueId, promo?.id);
  useEffect(() => {
    if (promo) track("promo_view", promo.venueId, { promoId: promo.id });
  }, [promo]);

  if (!promo)
    return (
      <PageShell>
        <div className="p-6 pt-safe">
          <BackButton />
          <p className="t-title mt-6">Акция не найдена</p>
        </div>
      </PageShell>
    );

  const v = venueById[promo.venueId];
  const followers = liveFollowersCount(v, subs);
  const savedBy = friends.filter((f) => f.savedPromoIds.includes(promo.id));
  const totalPrice = promo.pricePerPerson * guests;
  const totalSavings = promo.oldPrice ? (promo.oldPrice - promo.pricePerPerson) * guests : 0;

  return (
    <>
      <PageShell scrollRef={scrollRef}>
        {/* Шапка поверх фото */}
        <div className="pointer-events-none sticky top-0 z-30 h-0">
          <motion.div style={{ opacity: headerBg }} className="absolute inset-x-0 top-0">
            <ProgressiveBlur edge="top" height={86} tint="#faf9f6" />
          </motion.div>
          <div className="pointer-events-auto absolute inset-x-0 top-0 flex items-center gap-2 px-4 pt-safe">
            <BackButton />
            <motion.div
              style={{ opacity: headerBg }}
              className="min-w-0 flex-1 truncate text-center text-[15px] font-semibold tracking-[-0.015em]"
            >
              {promo.title}
            </motion.div>
            <button
              type="button"
              onClick={() => {
                haptic(6);
                setInviteOpen(true);
              }}
              aria-label="Позвать друга"
              className="press liquid-glass grid size-10 place-items-center rounded-full text-ink"
            >
              <UserPlus className="size-[18px]" strokeWidth={ICON_STROKE} />
            </button>
            <button
              type="button"
              onClick={() => sharePromo(promo)}
              aria-label="Поделиться"
              className="press liquid-glass grid size-10 place-items-center rounded-full text-ink"
            >
              <Send className="size-[18px]" strokeWidth={ICON_STROKE} />
            </button>
          </div>
        </div>

        {/* Hero-фото с мягким переходом в тёплый алебастр */}
        <div className="relative h-[380px] overflow-hidden bg-stone">
          <motion.div style={{ scale: heroScale, y: heroY }} className="size-full">
            <Img src={promo.photo} w={960} h={1000} eager className="size-full object-cover" />
          </motion.div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#faf9f6] via-transparent to-black/25" />
        </div>

        <div className="relative -mt-12 px-4">
          {/* Кто публикует — как шапка поста: тап ведёт в заведение, подписка рядом */}
          <div className="mb-4 flex items-center gap-3 rounded-[20px] bg-surface/95 p-2.5 shadow-[var(--shadow-soft)] backdrop-blur-md">
            <button
              type="button"
              onClick={() => open.venue(v)}
              className="press flex min-w-0 flex-1 items-center gap-2.5 text-left"
            >
              <VenueAvatar venue={v} size={42} ring />
              <span className="min-w-0">
                <span className="flex items-center gap-1">
                  <span className="truncate text-[15px] font-semibold tracking-[-0.015em] text-ink">{v.name}</span>
                  <ChevronRight className="size-3.5 shrink-0 text-ink-3" strokeWidth={2.2} />
                </span>
                <span className="block truncate text-[12px] text-ink-3 t-num">
                  ★ {v.rating} · {compact(followers)} подписчиков · {kmLabel(distanceKm(v.coords))}
                </span>
              </span>
            </button>
            <SubscribeButton venue={v} variant="compact" />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-ink px-3 py-1 text-[13px] font-semibold text-white t-num">
              {promo.badge}
            </span>
            {kindLabel[promo.kind] !== promo.badge && (
              <span className="rounded-full bg-surface px-2.5 py-1 text-[12px] font-medium text-ink shadow-[var(--shadow-hairline)]">
                {kindLabel[promo.kind]}
              </span>
            )}
            <LiveChip promo={promo} />
            <span className="rounded-full bg-paper px-2.5 py-1 text-[12px] font-medium text-ink-2">
              {daysLeft(promo.validUntil)}
            </span>
          </div>

          <h1 className="t-hero mt-3.5 text-balance">{typograph(promo.title)}</h1>
          <p className="mt-2 text-[15px] leading-snug text-ink-2 text-pretty">{typograph(promo.subtitle)}</p>

          {/* Калькулятор выгоды на компанию с посимвольным одометром */}
          <div className="mt-5 rounded-[22px] bg-surface p-4 shadow-[var(--shadow-soft)]">
            <div className="flex items-center justify-between gap-2">
              <span className="t-micro shrink-0">Гостей</span>
              <div className="flex shrink-0 rounded-full bg-paper p-0.5">
                {PARTY_SIZES.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      haptic(6);
                      setGuests(n);
                    }}
                    className={cx(
                      "relative whitespace-nowrap rounded-full px-3 py-1 text-[12px] font-semibold transition-colors t-num",
                      guests === n ? "text-white" : "text-ink-2",
                    )}
                  >
                    {guests === n && (
                      <motion.span
                        layoutId="party-pill"
                        transition={spring.base}
                        className="absolute inset-0 rounded-full bg-ink"
                      />
                    )}
                    <span className="relative">{n} чел.</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3.5 flex items-end justify-between gap-3">
              <div>
                <div className="text-[32px] font-semibold leading-none tracking-[-0.035em]">
                  <RollNumber value={totalPrice} suffix={" ₸"} />
                </div>
                <div className="mt-1.5 text-[12.5px] text-ink-3 t-num">
                  {promo.oldPrice ? (
                    <>
                      <span className="line-through">{tenge(promo.oldPrice * guests)}</span> · на {guests}{" "}
                      {guests === 1 ? "гостя" : "гостей"}
                    </>
                  ) : (
                    `ориентировочно на ${guests} ${guests === 1 ? "гостя" : "гостей"}`
                  )}
                </div>
              </div>
              {totalSavings > 0 && (
                <div className="rounded-[14px] bg-live-soft px-3 py-2 text-right">
                  <div className="text-[11px] font-medium text-live">Экономия</div>
                  <div className="text-[16px] font-semibold text-live">
                    <RollNumber value={totalSavings} suffix={" ₸"} />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Бронь через WhatsApp — главный сценарий для ресторанов, баров и кофеен */}
          {canBook(v) && (
            <button
              type="button"
              onClick={() => {
                haptic(8);
                navigate(`/venue/${v.id}?book=1`);
              }}
              className="press mt-3.5 flex w-full items-center gap-3 rounded-[22px] bg-surface p-3.5 text-left shadow-[var(--shadow-soft)]"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-[#25d366] text-white">
                <MessageCircle className="size-5" strokeWidth={2} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14.5px] font-semibold text-ink">Забронировать столик</span>
                <span className="block text-[12px] leading-snug text-ink-3">
                  Дата и время → WhatsApp → подтверждение в Hostess
                </span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-ink-3" strokeWidth={2} />
            </button>
          )}

          {/* Вся детальная информация по акции и заведению (время работы, расписание, адрес, условия) */}
          <div className="mt-4 space-y-3.5 rounded-[22px] bg-surface p-4 shadow-[var(--shadow-hairline)]">
            <Row
              icon={<CalendarClock className="size-[18px]" strokeWidth={ICON_STROKE} />}
              title={promo.schedule}
              sub={`Действует до ${new Date(promo.validUntil).toLocaleDateString("ru-RU", { day: "numeric", month: "long" })}`}
            />
            <Row
              icon={<Clock className="size-[18px]" strokeWidth={ICON_STROKE} />}
              title={`Часы работы: ${v.hours}`}
              sub={v.cuisine}
            />
            <Row
              icon={<MapPin className="size-[18px]" strokeWidth={ICON_STROKE} />}
              title={v.address}
              sub={`${districtById[v.districtId].name} · ${kmLabel(distanceKm(v.coords))} от вас`}
            />
            {savedBy.length > 0 && (
              <Row
                icon={
                  <span className="flex -space-x-2">
                    {savedBy.slice(0, 2).map((f) => (
                      <img
                        key={f.id}
                        src={sized(f.avatar, 48, 48)}
                        alt=""
                        className="size-6 rounded-full border-2 border-white object-cover"
                      />
                    ))}
                  </span>
                }
                title={`${savedBy.map((f) => f.name).join(", ")} ${savedVerb(savedBy[0].gender, savedBy.length)}`}
                sub="Нажмите, чтобы позвать с собой"
                onClick={() => setInviteOpen(true)}
              />
            )}

            <div className="border-t border-line pt-3">
              <div className="mb-2 text-[12.5px] font-semibold text-ink-2">Условия</div>
              <ul className="space-y-2">
                {promo.conditions.map((c) => (
                  <li key={c} className="flex gap-2 text-[14px] leading-snug text-ink-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-live" strokeWidth={2.2} />
                    {c}
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => openOutbound(promo)}
              className="press flex w-full items-center justify-between rounded-[14px] bg-paper px-3.5 py-2.5 text-[13.5px] font-semibold text-ink"
            >
              <span>{promo.cta.label}</span>
              <ArrowUpRight className="size-4 text-ink-2" strokeWidth={2} />
            </button>
          </div>
        </div>

        <div className="mt-5 px-4">
          <div className="rounded-[22px] bg-paper p-4">
            <p className="text-[15px] font-medium leading-snug tracking-[-0.012em] text-ink text-pretty">
              {quoteText(v.why)}
            </p>
            <div className="mt-1.5 text-[12px] text-ink-3">— Редакция Hostess</div>
          </div>
        </div>

        <div className="mt-4 px-4">
          <a
            href={`https://2gis.kz/astana/geo/${v.coords.lng},${v.coords.lat}`}
            target="_blank"
            rel="noreferrer"
            className="press block overflow-hidden rounded-[22px] bg-stone shadow-[var(--shadow-hairline)]"
          >
            <img
              src={staticMap(v.coords, "#2754d4")}
              alt="Карта проезда в 2ГИС"
              className="h-[148px] w-full object-cover"
              loading="lazy"
            />
          </a>
        </div>

        <div className="mt-8">
          <div className="px-4 pb-3">
            <h2 className="t-title">Похожие акции</h2>
          </div>
          <EndlessGrid seedPromo={promo} scrollRoot={scrollRef} />
        </div>

        <div className="h-[104px]" />

        {/* Нижняя закреплённая панель: главный CTA ведёт прямо к купону внутри приложения */}
        <div className="pointer-events-none sticky bottom-0 z-30">
          <div
            className="pointer-events-auto relative px-4 pt-6"
            style={{ paddingBottom: "calc(var(--sab) + 12px)" }}
          >
            <ProgressiveBlur edge="bottom" height={96} tint="#faf9f6" />
            <div className="relative flex gap-2">
              <div className="grid size-[50px] shrink-0 place-items-center rounded-[16px] bg-stone">
                <SaveButton promo={promo} />
              </div>
              <button
                type="button"
                onClick={() => {
                  haptic(10);
                  setCardOpen(true);
                }}
                className={cx(
                  "press flex h-[50px] min-w-0 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-[16px] px-3 text-[14px] font-semibold",
                  canBook(v)
                    ? "bg-stone text-ink"
                    : "bg-ink text-white shadow-[0_14px_30px_-14px_rgb(18_19_22/0.75)]",
                )}
              >
                <QrCode className="size-4 shrink-0" strokeWidth={2} />
                <span className="truncate">{canBook(v) ? "QR-карта" : "Показать QR на кассе"}</span>
              </button>
              {canBook(v) && (
                <button
                  type="button"
                  onClick={() => {
                    haptic(12);
                    navigate(`/venue/${v.id}?book=1`);
                  }}
                  className="press flex h-[50px] min-w-0 flex-[1.3] items-center justify-center gap-2 whitespace-nowrap rounded-[16px] bg-[#800020] px-3 text-[14px] font-semibold text-white shadow-[0_14px_30px_-14px_rgb(128_0_32/0.7)]"
                >
                  <CalendarClock className="size-4 shrink-0" strokeWidth={2} />
                  <span className="truncate">Забронировать</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </PageShell>

      <AnimatePresence>
        {inviteOpen && <InviteTray promo={promo} onClose={() => setInviteOpen(false)} />}
      </AnimatePresence>

      {/* QR карты лояльности с прикреплённой акцией (вместо отдельного купона) */}
      <AppPortal>
        <AnimatePresence>
          {cardOpen && (
            <LoyaltyCardModal card={loyaltyCardFor(v.id)} promo={promo} onClose={() => setCardOpen(false)} />
          )}
        </AnimatePresence>
      </AppPortal>
    </>
  );
}

function Row({
  icon,
  title,
  sub,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  sub?: string;
  onClick?: () => void;
}) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cx("flex w-full items-center gap-3 text-left", onClick && "press")}
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-[12px] bg-paper text-ink-2">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14.5px] font-medium tracking-[-0.01em] text-ink">{title}</span>
        {sub && <span className="block text-[12.5px] text-ink-3">{sub}</span>}
      </span>
    </Comp>
  );
}
