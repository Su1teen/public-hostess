import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { ArrowUpRight, CalendarClock, Check, Clock, MapPin, QrCode, Send, ShoppingBag, UserPlus, UtensilsCrossed } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { promoById } from "@/data/promos";
import { venueById } from "@/data/venues";
import { districtById, friends, kindLabel } from "@/data/meta";
import { sized } from "@/data/images";
import { BackButton, PageShell } from "@/components/PageShell";
import { EndlessGrid } from "@/components/Endless";
import { Ticket } from "@/components/Ticket";
import { openOutbound, sharePromo } from "@/components/PromoCard";
import {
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
  toast,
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
  const couponRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll({ container: scrollRef });
  const heroScale = useTransform(scrollY, [-180, 0, 360], [1.18, 1, 1.08]);
  const heroY = useTransform(scrollY, [0, 360], [0, 100]);
  const headerBg = useTransform(scrollY, [240, 310], [0, 1]);
  const open = useOpen();
  const navigate = useNavigate();
  const [guests, setGuests] = useState<number>(promo?.moods.includes("date") ? 2 : 1);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [couponActive, setCouponActive] = useState(false);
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

          {/* Карточка заведения + число подписчиков + подписка + быстрый переход к меню / товарам */}
          <div className="mt-3.5 rounded-[22px] bg-surface p-3.5 shadow-[var(--shadow-soft)]">
            <div
              role="button"
              tabIndex={0}
              onClick={() => open.venue(v)}
              onKeyDown={(e) => e.key === "Enter" && open.venue(v)}
              className="press flex w-full cursor-pointer items-center gap-3 text-left"
            >
              <VenueAvatar venue={v} size={46} ring />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15.5px] font-semibold tracking-[-0.015em]">{v.name}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[12.5px] text-ink-2 t-num">
                  <span className="shrink-0 font-semibold text-ink">★ {v.rating}</span>
                  <span className="text-ink-3">·</span>
                  <span className="truncate">{compact(followers)} подписчиков</span>
                </div>
              </div>
              <span className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-paper px-3 text-[12px] font-semibold text-ink">
                {v.category === "clothes" ? (
                  <>
                    <ShoppingBag className="size-3.5 text-ink-2" /> Товары
                  </>
                ) : v.menu && v.menu.length > 0 ? (
                  <>
                    <UtensilsCrossed className="size-3.5 text-ink-2" /> Меню
                  </>
                ) : (
                  "О месте"
                )}
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
              <span className="truncate text-[12px] text-ink-3">Акции места выше в ленте</span>
              <SubscribeButton venue={v} compact />
            </div>
            {canBook(v) && (
              <button
                type="button"
                onClick={() => {
                  haptic(8);
                  navigate(`/venue/${v.id}?book=1`);
                }}
                className="press mt-2.5 flex h-11 w-full items-center justify-center gap-2 rounded-[14px] bg-[#800020] text-[13.5px] font-semibold text-white shadow-[0_12px_24px_-14px_rgb(128_0_32/0.7)]"
              >
                <CalendarClock className="size-4" strokeWidth={2} />
                Забронировать столик · WhatsApp
              </button>
            )}
          </div>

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

        <div ref={couponRef} className="scroll-mt-24">
          <h2 className="t-headline mb-3 mt-6 px-4">Ваш купон на кассе</h2>
          <Ticket
            promo={promo}
            venue={v}
            activated={couponActive}
            onToggleActivated={() => setCouponActive((a) => !a)}
          />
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
            <div className="relative flex gap-2.5">
              <SaveButton promo={promo} variant="pill" />
              <button
                type="button"
                onClick={() => {
                  haptic(12);
                  setCouponActive(true);
                  couponRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                  toast({ title: "Купон готов", body: "Покажите QR-код официанту или на кассе" });
                }}
                className="press flex h-[50px] min-w-0 flex-[1.9] items-center justify-center gap-2 whitespace-nowrap rounded-[16px] bg-ink px-4 text-[14.5px] font-semibold text-white shadow-[0_14px_30px_-14px_rgb(18_19_22/0.75)]"
              >
                <QrCode className="size-4 shrink-0" strokeWidth={2} />
                <span className="truncate">{couponActive ? "Купон активен" : "Показать купон"}</span>
              </button>
            </div>
          </div>
        </div>
      </PageShell>

      <AnimatePresence>
        {inviteOpen && <InviteTray promo={promo} onClose={() => setInviteOpen(false)} />}
      </AnimatePresence>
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
