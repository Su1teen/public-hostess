import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import {
  ArrowUpRight,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Globe,
  Link2,
  MapPin,
  MessageCircle,
  Minus,
  Navigation,
  Plus,
  Send,
  ShoppingBag,
  Smartphone,
  Users,
  UtensilsCrossed,
  QrCode,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { venueById } from "@/data/venues";
import { loyaltyCardFor } from "@/data/experiences";
import { LoyaltyCardModal } from "@/components/WalletStack";
import { promosOfVenue } from "@/data/promos";
import { districtById, friends, moodMeta } from "@/data/meta";
import { sized } from "@/data/images";
import type { Cta, MenuSection, Promo, Venue } from "@/data/types";
import { BackButton, PageShell } from "@/components/PageShell";
import { EndlessGrid } from "@/components/Endless";
import {
  CategoryIcon,
  ICON_STROKE,
  Img,
  LiveChip,
  ProgressiveBlur,
  AppPortal,
  FollowBell,
  SubscribeButton,
  VenueAvatar,
  spring,
  toast,
  useOpen,
} from "@/components/ui";
import { track, useDwell } from "@/lib/analytics";
import { actions, liveFollowersCount, userStore } from "@/lib/store";
import { applyVenueOverride, bizActions, businessStore } from "@/lib/businessStore";
import { canBook, cx, distanceKm, haptic, kmLabel, quoteText, shareLink, tenge, typograph } from "@/lib/utils";
import { staticMap } from "@/lib/map";

const Instagram = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
  </svg>
);

const ctaIcon = (k: Cta["kind"]) =>
  k === "instagram" ? (
    <Instagram className="size-4" />
  ) : k === "site" ? (
    <Globe className="size-4" strokeWidth={ICON_STROKE} />
  ) : k === "app" ? (
    <Smartphone className="size-4" strokeWidth={ICON_STROKE} />
  ) : (
    <Navigation className="size-4" strokeWidth={ICON_STROKE} />
  );

export function VenuePage() {
  const { id = "" } = useParams();
  const rawVenue = venueById[id];
  const overrides = businessStore.use((s) => s.overrides);
  const subs = userStore.use((s) => s.subscriptions);
  const v = rawVenue ? applyVenueOverride(rawVenue, overrides) : undefined;
  const scrollRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll({ container: scrollRef });
  const heroScale = useTransform(scrollY, [-180, 0], [1.18, 1]);
  const heroY = useTransform(scrollY, [0, 380], [0, 110]);
  const headerBg = useTransform(scrollY, [250, 320], [0, 1]);
  const [slide, setSlide] = useState(0);
  const promosRef = useRef<HTMLDivElement>(null);
  const bookingRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const infoRef = useRef<HTMLDivElement>(null);

  const [params] = useSearchParams();
  const wantsBooking = params.get("book") === "1";

  useDwell(v?.id);
  useEffect(() => {
    if (v) track("venue_view", v.id);
  }, [v]);
  // Пришли из акции по кнопке «Забронировать» — сразу к форме брони
  useEffect(() => {
    if (!wantsBooking) return;
    const t = setTimeout(() => bookingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 420);
    return () => clearTimeout(t);
  }, [wantsBooking]);
  if (!v) return null;

  const promos = promosOfVenue(v.id);
  const isRestaurant = canBook(v);
  const isClothes = v.category === "clothes" || v.category === "tech";
  const hasMenu = Boolean(v.menu && v.menu.length > 0);
  const followers = liveFollowersCount(v, subs);
  const fansFriends = friends.filter((f) => f.savedPromoIds.some((pid) => promos.some((p) => p.id === pid)));

  return (
    <PageShell scrollRef={scrollRef}>
      <div className="pointer-events-none sticky top-0 z-30 h-0">
        <motion.div style={{ opacity: headerBg }} className="absolute inset-x-0 top-0">
          <ProgressiveBlur edge="top" height={86} tint="#faf9f6" />
        </motion.div>
        <div className="pointer-events-auto absolute inset-x-0 top-0 flex items-center gap-2 px-4 pt-safe">
          <BackButton />
          <motion.div
            style={{ opacity: headerBg }}
            className="flex-1 truncate text-center text-[15px] font-semibold tracking-[-0.015em]"
          >
            {v.name}
          </motion.div>
          <button
            type="button"
            onClick={async () => {
              haptic(6);
              track("share", v.id);
              const r = await shareLink(v.name, v.why, `${location.origin}/venue/${v.id}`);
              if (r === "copied") toast({ title: "Ссылка скопирована" });
            }}
            aria-label="Поделиться"
            className="press liquid-glass grid size-10 place-items-center rounded-full text-ink"
          >
            <Send className="size-[18px]" strokeWidth={ICON_STROKE} />
          </button>
        </div>
      </div>

      {/* Галерея */}
      <div className="relative h-[420px] overflow-hidden bg-stone">
        <motion.div style={{ scale: heroScale, y: heroY }} className="absolute inset-0">
          <div
            className="no-scrollbar flex size-full snap-x snap-mandatory overflow-x-auto"
            onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          >
            {v.photos.map((ph, i) => (
              <div key={i} className="size-full shrink-0 snap-center">
                <Img src={ph} w={960} h={1100} eager={i === 0} className="size-full object-cover" />
              </div>
            ))}
          </div>
        </motion.div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#faf9f6] via-transparent to-black/25" />
        <div className="absolute bottom-14 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/30 px-2.5 py-1.5 backdrop-blur-sm">
          {v.photos.map((_, i) => (
            <motion.span
              key={i}
              animate={{ width: i === slide ? 16 : 6, opacity: i === slide ? 1 : 0.55 }}
              transition={spring.base}
              className="h-1.5 rounded-full bg-white"
            />
          ))}
        </div>
      </div>

      <div className="relative -mt-12 px-4">
        {/* Шапка профиля места как в Instagram: логотип, имя, счётчики, действия */}
        <div className="flex items-end gap-3">
          <span className="rounded-full bg-canvas p-1 shadow-[var(--shadow-soft)]">
            <VenueAvatar venue={v} size={72} ring />
          </span>
          <div className="min-w-0 flex-1 pb-1">
            <div className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-surface px-2.5 py-0.5 text-[11.5px] font-medium text-ink-2 shadow-[var(--shadow-hairline)]">
              <CategoryIcon id={v.category} className="size-3 shrink-0 text-ink" />
              <span className="truncate">{v.cuisine}</span>
            </div>
          </div>
        </div>

        <h1 className="t-hero mt-2.5">{v.name}</h1>
        <div className="mt-1 text-[12.5px] text-ink-3 t-num">
          {districtById[v.districtId].name} · {kmLabel(distanceKm(v.coords))} · {v.hours}
        </div>

        <VenueFollowRow
          venue={v}
          followers={followers}
          promosCount={promos.length}
          onBook={isRestaurant ? () => bookingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }) : undefined}
        />

        {/* Навигация внутри страницы */}
        <div className="mt-3.5 flex rounded-[16px] bg-stone/90 p-1">
          <button
            type="button"
            onClick={() => promosRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
            className="press flex-1 rounded-[12px] bg-surface py-2 text-center text-[12.5px] font-semibold text-ink shadow-[var(--shadow-soft)]"
          >
            Акции · {promos.length}
          </button>
          {isRestaurant && (
            <button
              type="button"
              onClick={() => bookingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
              className="press flex-1 rounded-[12px] py-2 text-center text-[12.5px] font-semibold text-ink-2 hover:text-ink"
            >
              Бронь
            </button>
          )}
          {hasMenu && (
            <button
              type="button"
              onClick={() => menuRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
              className="press flex-1 rounded-[12px] py-2 text-center text-[12.5px] font-semibold text-ink-2 hover:text-ink"
            >
              {isClothes
                ? "Товары"
                : v.category === "food" || v.category === "coffee" || v.category === "bar"
                  ? "Меню"
                  : "Прайс"}
            </button>
          )}
          <button
            type="button"
            onClick={() => infoRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
            className="press flex-1 rounded-[12px] py-2 text-center text-[12.5px] font-semibold text-ink-2 hover:text-ink"
          >
            Адрес
          </button>
        </div>

        {fansFriends.length > 0 && (
          <div className="mt-4 flex items-center gap-2.5 text-[13px] text-ink-2">
            <span className="flex -space-x-2">
              {fansFriends.slice(0, 4).map((f) => (
                <img
                  key={f.id}
                  src={sized(f.avatar, 56, 56)}
                  alt=""
                  className="size-6 rounded-full border-2 border-canvas object-cover"
                />
              ))}
            </span>
            {fansFriends.map((f) => f.name).join(", ")}{" "}
            {fansFriends.length === 1 ? "следит за акциями" : "следят за акциями"}
          </div>
        )}
      </div>

      {/* Акции заведения */}
      <div ref={promosRef} className="mt-8 scroll-mt-24">
        <div className="px-4 pb-3">
          <h2 className="t-title">Акции · {promos.length}</h2>
        </div>
        <div className="space-y-2.5 px-4">
          {promos.map((p) => (
            <VenuePromoRow key={p.id} promo={p} />
          ))}
        </div>
      </div>

      {/* Главное о ресторане: ланч, залы, банкеты, сервисы */}
      {v.dining && (
        <div className="mt-8 px-4">
          <DiningFacts venue={v} />
        </div>
      )}

      {/* Бронирование столика → WhatsApp + двухсторонняя демо-система подтверждения */}
      {isRestaurant && (
        <div ref={bookingRef} className="mt-8 scroll-mt-24 px-4">
          <RestaurantBookingCard venue={v} />
        </div>
      )}

      {/* Каталог товаров (для одежды) или Меню/Прайс (для ресторанов и сервисов) */}
      {v.menu && v.menu.length > 0 && (
        <div ref={menuRef} className="mt-8 scroll-mt-24 px-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="t-title">
              {isClothes
                ? "Товары"
                : v.category === "food" || v.category === "coffee" || v.category === "bar"
                  ? "Меню и цены"
                  : "Прайс и позиции"}
            </h2>
            {v.menuUrl && (
              <a
                href={v.menuUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => track("outbound_click", v.id)}
                className="press inline-flex items-center gap-1 rounded-full bg-paper px-3 py-1.5 text-[12px] font-semibold text-ink"
              >
                {isClothes ? (
                  <ShoppingBag className="size-3.5 text-ink-2" />
                ) : (
                  <UtensilsCrossed className="size-3.5 text-ink-2" />
                )}
                {isClothes ? "Весь каталог" : "Полное меню"}
                <ArrowUpRight className="size-3.5 text-ink-3" />
              </a>
            )}
          </div>

          {isClothes ? (
            <ClothesCatalog venue={v} />
          ) : (
            <RestaurantMenu sections={v.menu} />
          )}
        </div>
      )}

      {/* О месте: заметка редакции, теги и ссылки — ниже основного */}
      <div className="mt-8 px-4">
        <h2 className="t-title mb-3">О месте</h2>
        {/* Внешние ссылки */}
        <div className={cx("mt-2.5 grid gap-2", v.socials.length === 2 ? "grid-cols-2" : "grid-cols-3")}>
          {v.socials.map((s) => (
            <a
              key={s.kind}
              href={s.url}
              target="_blank"
              rel="noreferrer"
              onClick={() => track("outbound_click", v.id)}
              className={cx(
                "press flex h-10 items-center justify-center rounded-[14px] bg-paper font-medium text-ink",
                v.socials.length === 3 ? "gap-1 px-2 text-[12px]" : "gap-1.5 px-2.5 text-[13px]",
              )}
            >
              {ctaIcon(s.kind)}
              <span className="truncate">{s.label}</span>
              <ArrowUpRight className="size-3 shrink-0 text-ink-3" strokeWidth={2} />
            </a>
          ))}
        </div>

        {/* Редакционная заметка */}
        <div className="mt-3 rounded-[22px] bg-paper p-4">
          <p className="text-[15.5px] font-semibold leading-snug tracking-[-0.015em] text-ink text-pretty">
            {quoteText(v.why)}
          </p>
          <p className="mt-2 text-[14px] leading-relaxed text-ink-2 text-pretty">{typograph(v.about)}</p>
        </div>

        {/* Теги */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {v.moods.map((m) => (
            <span
              key={m}
              className="rounded-full bg-surface px-3 py-1.5 text-[12.5px] font-medium text-ink shadow-[var(--shadow-hairline)]"
            >
              {typograph(moodMeta[m].label)}
            </span>
          ))}
          {v.features.map((f) => (
            <span key={f} className="rounded-full bg-paper px-3 py-1.5 text-[12.5px] font-medium text-ink-2">
              {typograph(f)}
            </span>
          ))}
        </div>

      </div>

      {/* Адрес и маршрут */}
      <div ref={infoRef} className="mt-8 scroll-mt-24 space-y-3 px-4">
        <h2 className="t-title">Как добраться</h2>
        <a
          href={`https://2gis.kz/astana/geo/${v.coords.lng},${v.coords.lat}`}
          target="_blank"
          rel="noreferrer"
          className="press block overflow-hidden rounded-[22px] bg-stone shadow-[var(--shadow-hairline)]"
        >
          <img src={staticMap(v.coords, "#2754d4")} alt="Карта" className="h-[164px] w-full object-cover" loading="lazy" />
        </a>
        <div className="space-y-2 rounded-[20px] bg-surface p-3.5 text-[14px] shadow-[var(--shadow-hairline)]">
          <div className="flex items-center gap-2.5">
            <MapPin className="size-4 shrink-0 text-ink-3" strokeWidth={ICON_STROKE} />
            <span>
              {v.address} · {districtById[v.districtId].name} · {kmLabel(distanceKm(v.coords))}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <Clock className="size-4 shrink-0 text-ink-3" strokeWidth={ICON_STROKE} />
            <span>Ежедневно {v.hours}</span>
          </div>
        </div>
      </div>

      <div className="mt-9">
        <div className="px-4 pb-3">
          <h2 className="t-title">Похожие акции рядом</h2>
        </div>
        <EndlessGrid seedPromo={promos[0]} scrollRoot={scrollRef} />
      </div>
      <div className="h-10" />
    </PageShell>
  );
}

/** Визуальная витрина товаров для магазинов одежды (аналог меню для ресторанов). */
function ClothesCatalog({ venue }: { venue: Venue }) {
  const sections = venue.menu ?? [];
  const [activeSec, setActiveSec] = useState(0);
  const current = sections[activeSec] ?? sections[0];
  if (!current) return null;

  return (
    <div className="mt-3 space-y-3.5">
      {sections.length > 1 && (
        <div className="rail -mx-4 gap-1.5 px-4">
          {sections.map((sec, i) => (
            <button
              key={sec.title}
              type="button"
              onClick={() => {
                haptic(5);
                setActiveSec(i);
              }}
              className={cx(
                "press h-9 shrink-0 rounded-full px-3.5 text-[12.5px] font-semibold transition-colors",
                i === activeSec
                  ? "bg-ink text-white"
                  : "bg-surface text-ink-2 shadow-[var(--shadow-hairline)]",
              )}
            >
              {sec.title}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        {current.items.map((item) => (
          <div
            key={item.name}
            className="overflow-hidden rounded-[20px] bg-surface shadow-[var(--shadow-hairline)]"
          >
            <div className="relative aspect-[4/4.4] w-full overflow-hidden bg-stone">
              <Img
                src={item.photo ?? venue.photos[0]}
                w={420}
                h={460}
                eager
                className="size-full object-cover"
              />
              {item.tag && (
                <span className="absolute left-2 top-2 rounded-full bg-white/94 px-2 py-0.5 text-[11px] font-semibold text-ink shadow-sm">
                  {item.tag}
                </span>
              )}
            </div>
            <div className="p-3">
              <div className="line-clamp-2 text-[13.5px] font-semibold leading-snug tracking-[-0.012em] text-ink">
                {item.name}
              </div>
              {item.sizes && item.sizes.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {item.sizes.slice(0, 4).map((sz) => (
                    <span
                      key={sz}
                      className="rounded-[6px] bg-paper px-1.5 py-0.5 text-[10.5px] font-medium text-ink-2 t-num"
                    >
                      {sz}
                    </span>
                  ))}
                  {item.sizes.length > 4 && (
                    <span className="px-0.5 text-[10.5px] text-ink-3">+{item.sizes.length - 4}</span>
                  )}
                </div>
              )}
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-[15px] font-semibold text-ink t-num">{tenge(item.price)}</span>
                {item.oldPrice && (
                  <span className="text-[11.5px] text-ink-3 line-through t-num">{tenge(item.oldPrice)}</span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Подписка как в Instagram: крупная однозначная кнопка «Подписаться» → «Вы подписаны ✓»,
 * рядом колокольчик пушей (появляется только после подписки) и живой счётчик подписчиков.
 */
function VenueFollowRow({
  venue,
  followers,
  promosCount,
  onBook,
}: {
  venue: Venue;
  followers: number;
  promosCount: number;
  onBook?: () => void;
}) {
  const sub = userStore.use((s) => s.subscriptions.includes(venue.id));
  const [cardOpen, setCardOpen] = useState(false);
  const card = loyaltyCardFor(venue.id);
  return (
    <div className="mt-4">
      {/* Счётчики в одну строку, как в шапке профиля соцсети */}
      <div className="grid grid-cols-4 text-center">
        {[
          { v: compactNum(followers), l: "подписчиков" },
          { v: String(promosCount), l: "акций" },
          { v: `★ ${venue.rating}`, l: `${compactNum(venue.reviews)} отзывов` },
          { v: compactNum(venue.avgCheck), l: "средний чек" },
        ].map((x) => (
          <div key={x.l}>
            <motion.div
              key={x.v}
              initial={{ y: -4, opacity: 0.4 }}
              animate={{ y: 0, opacity: 1 }}
              className="text-[16px] font-semibold tracking-[-0.02em] text-ink t-num"
            >
              {x.v}
            </motion.div>
            <div className="text-[11px] text-ink-3">{x.l}</div>
          </div>
        ))}
      </div>

      {/* Главные действия: подписка (+колокольчик) и бронь */}
      <div className="mt-4 flex gap-2">
        <SubscribeButton venue={venue} />
        <AnimatePresence initial={false}>
          {sub && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 50, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={spring.snappy}
              className="shrink-0 overflow-hidden"
            >
              <FollowBell venue={venue} />
            </motion.div>
          )}
        </AnimatePresence>
        {onBook && (
          <button
            type="button"
            onClick={() => {
              haptic(8);
              onBook();
            }}
            className="press flex h-[50px] flex-1 items-center justify-center gap-2 rounded-[16px] bg-ink text-[14.5px] font-semibold text-white"
          >
            <Calendar className="size-4" strokeWidth={2} /> Забронировать
          </button>
        )}
      </div>

      {/* Карта лояльности места: QR для кассы, к нему применяются акции */}
      <button
        type="button"
        onClick={() => {
          haptic(8);
          setCardOpen(true);
        }}
        className="press mt-2.5 flex w-full items-center gap-3 rounded-[16px] bg-surface p-2.5 text-left shadow-[var(--shadow-hairline)]"
      >
        <span
          className="grid h-9 w-16 shrink-0 place-items-center rounded-[9px] text-[9.5px] font-semibold uppercase tracking-[0.06em] text-[#e5b95c]"
          style={{ background: card.tint }}
        >
          {card.tier}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13.5px] font-semibold text-ink">Карта лояльности · кэшбэк {card.cashbackPct}%</span>
          <span className="block text-[11.5px] text-ink-3 t-num">
            {card.points > 0 ? `${tenge(card.points)} баллами · ${card.visits} визитов` : "Покажите QR на кассе — акции применятся автоматически"}
          </span>
        </span>
        <QrCode className="size-5 shrink-0 text-ink-2" strokeWidth={ICON_STROKE} />
      </button>

      <AppPortal>
        <AnimatePresence>
          {cardOpen && <LoyaltyCardModal card={card} promo={promosOfVenue(venue.id)[0]} onClose={() => setCardOpen(false)} />}
        </AnimatePresence>
      </AppPortal>
    </div>
  );
}

/** Ключевые данные ресторана одной карточкой: то, что гость спрашивает перед бронью. */
function DiningFacts({ venue }: { venue: Venue }) {
  const d = venue.dining!;
  const seats = d.halls.reduce((a, h) => a + h.seats, 0);
  const facts = [
    d.lunch && { k: "Бизнес-ланч", v: `от ${tenge(d.lunch.price)}`, s: `${d.lunch.days} ${d.lunch.hours}` },
    { k: "Средний чек", v: tenge(venue.avgCheck), s: "на гостя" },
    { k: "Подача", v: `~${d.waitMin} мин`, s: "горячее" },
    d.banquetUpTo ? { k: "Банкеты", v: `до ${d.banquetUpTo}`, s: "гостей" } : { k: "Мест", v: String(seats), s: "в зале" },
  ].filter(Boolean) as { k: string; v: string; s: string }[];
  return (
    <section>
      <h2 className="t-title mb-3">Главное о ресторане</h2>
      <div className="grid grid-cols-2 gap-2">
        {facts.map((f) => (
          <div key={f.k} className="rounded-[18px] bg-surface p-3 shadow-[var(--shadow-hairline)]">
            <div className="text-[11.5px] font-medium text-ink-3">{f.k}</div>
            <div className="mt-0.5 text-[16px] font-semibold tracking-[-0.02em] text-ink t-num">{f.v}</div>
            <div className="text-[11.5px] text-ink-3">{f.s}</div>
          </div>
        ))}
      </div>

      <div className="mt-2 rounded-[18px] bg-surface p-3 shadow-[var(--shadow-hairline)]">
        <div className="text-[11.5px] font-medium text-ink-3">Залы</div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {d.halls.map((h) => (
            <span key={h.name} className="rounded-full bg-paper px-2.5 py-1 text-[12px] font-semibold text-ink t-num">
              {h.name} · {h.seats} мест
            </span>
          ))}
        </div>
        {d.deposit && (
          <div className="mt-2 text-[12px] text-ink-3 t-num">
            Вечером по пт–сб — депозит {tenge(d.deposit)} на гостя, засчитывается в счёт
          </div>
        )}
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {d.chefPick && (
          <span className="rounded-full bg-[#f9ebef] px-3 py-1.5 text-[12px] font-semibold text-[#800020]">
            Выбор шефа: {d.chefPick}
          </span>
        )}
        {d.services.map((x) => (
          <span key={x} className="rounded-full bg-paper px-3 py-1.5 text-[12px] font-medium text-ink-2">
            {x}
          </span>
        ))}
      </div>
    </section>
  );
}

/** Меню с быстрыми разделами-чипами и сворачиванием длинных списков. */
function RestaurantMenu({ sections }: { sections: MenuSection[] }) {
  const [all, setAll] = useState(false);
  const refs = useRef<Record<string, HTMLDivElement | null>>({});
  const total = sections.reduce((a, s) => a + s.items.length, 0);
  const shown = all ? sections : sections.slice(0, 2);
  return (
    <div className="mt-3">
      {sections.length > 2 && (
        <div className="rail -mx-4 mb-3 gap-1.5 px-4">
          {sections.map((sec) => (
            <button
              key={sec.title}
              type="button"
              onClick={() => {
                haptic(5);
                setAll(true);
                requestAnimationFrame(() =>
                  refs.current[sec.title]?.scrollIntoView({ behavior: "smooth", block: "start" }),
                );
              }}
              className="press shrink-0 rounded-full bg-surface px-3 py-1.5 text-[12.5px] font-semibold text-ink shadow-[var(--shadow-hairline)]"
            >
              {sec.title.split(" · ")[0]}
            </button>
          ))}
        </div>
      )}
      <div className="space-y-3.5">
        {shown.map((sec) => (
          <div
            key={sec.title}
            ref={(el) => {
              refs.current[sec.title] = el;
            }}
            className="scroll-mt-24 overflow-hidden rounded-[22px] bg-surface shadow-[var(--shadow-hairline)]"
          >
            <div className="border-b border-line px-4 py-2.5 text-[12.5px] font-semibold text-ink-2">{sec.title}</div>
            <div className="divide-y divide-line">
              {sec.items.map((item) => (
                <div key={item.name} className="flex items-start justify-between gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[14px] font-semibold leading-snug text-ink">
                      {item.name}
                      {item.tag && (
                        <span className="rounded-full bg-[#f9ebef] px-1.5 py-px text-[10.5px] font-semibold text-[#800020]">
                          {item.tag}
                        </span>
                      )}
                    </div>
                    {item.desc && <div className="mt-0.5 text-[12px] leading-snug text-ink-3">{item.desc}</div>}
                  </div>
                  <span className="shrink-0 text-[14px] font-semibold text-ink t-num">{tenge(item.price)}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      {sections.length > 2 && (
        <button
          type="button"
          onClick={() => {
            haptic(6);
            setAll((x) => !x);
          }}
          className="press mt-3 h-11 w-full rounded-[15px] bg-paper text-[13.5px] font-semibold text-ink"
        >
          {all ? "Свернуть меню" : `Всё меню · ${total} позиций`}
        </button>
      )}
    </div>
  );
}

const compactNum = (n: number) =>
  n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(".", ",")}K` : String(n);

function venueWhatsappPhone(venueId: string): string {
  let h = 0;
  for (let i = 0; i < venueId.length; i++) h = (h * 31 + venueId.charCodeAt(i)) >>> 0;
  const tail = String(1000000 + (h % 8999999));
  return `7701${tail}`;
}

const WD = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];
const MONTHS = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
/** Ближайшие 7 дней: «Сегодня», «Завтра», дальше «пт, 18 дек» */
const BOOK_DAYS: string[] = Array.from({ length: 7 }, (_, i) => {
  const d = new Date();
  d.setDate(d.getDate() + i);
  if (i === 0) return "Сегодня";
  if (i === 1) return "Завтра";
  return `${WD[d.getDay()][0].toUpperCase()}${WD[d.getDay()].slice(1)}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
});
const BOOK_TIMES = ["12:00", "13:00", "14:00", "15:00", "17:00", "18:00", "18:30", "19:00", "19:30", "20:00", "20:30", "21:00", "22:00"] as const;

function RestaurantBookingCard({ venue }: { venue: Venue }) {
  const navigate = useNavigate();
  const [day, setDay] = useState<string>(BOOK_DAYS[0]);
  const [time, setTime] = useState<string>("19:00");
  const [guests, setGuests] = useState<number>(2);
  const [guestName, setGuestName] = useState<string>("Айгерим");
  const [note, setNote] = useState<string>("");

  const allBookings = userStore.use((s) => s.bookings);
  const latestBooking = allBookings.find((b) => b.venueId === venue.id && b.status !== "declined");
  const bookingCode = latestBooking ? latestBooking.id.replace(/[^a-z0-9]/gi, "").slice(-5).toUpperCase() : "";
  const prepayment = Math.max(5000, guests * 2500);

  const handleWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    haptic(12);
    const created = actions.createBooking({
      venueId: venue.id,
      day,
      time,
      guests,
      guestName: guestName.trim() || "Гость",
      note: note.trim() || undefined,
      prepaymentAmount: prepayment,
    });
    const phone = venueWhatsappPhone(venue.id);
    const msg = [
      `Здравствуйте! Хочу забронировать столик в «${venue.name}» через Hostess.`,
      `Номер заявки: #${created.id.slice(-5).toUpperCase()}`,
      `Дата: ${day}`,
      `Время: ${time}`,
      `Гостей: ${guests}`,
      guestName.trim() ? `Имя: ${guestName.trim()}` : "",
      note.trim() ? `Пожелание: ${note.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    track("outbound_click", venue.id);
    toast({
      title: "Заявка создана · открываем WhatsApp",
      body: "После предоплаты админ пришлёт ссылку подтверждения в Hostess",
    });
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  };

  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="t-title">Забронировать столик</h2>
        <span className="text-[12px] text-ink-3">WhatsApp + подтверждение</span>
      </div>

      {/* Живой статус текущей брони (двухстороннее демо) */}
      {latestBooking && latestBooking.status !== "declined" && (
        <div className="rounded-[24px] bg-surface p-4 shadow-[var(--shadow-soft)] ring-1 ring-line">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[14.5px] font-semibold text-ink">
                Заявка #{bookingCode} · {latestBooking.day}, {latestBooking.time}
              </div>
              <div className="mt-0.5 text-[12.5px] text-ink-3 t-num">
                {latestBooking.guests} чел. · предоплата {tenge(latestBooking.prepaymentAmount)}
              </div>
            </div>
            <span
              className={cx(
                "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                latestBooking.status === "confirmed"
                  ? "bg-live-soft text-live"
                  : latestBooking.status === "link_sent"
                    ? "bg-[#f9ebef] text-[#800020]"
                    : "bg-paper text-ink-2",
              )}
            >
              {latestBooking.status === "confirmed"
                ? "Подтверждена"
                : latestBooking.status === "link_sent"
                  ? "Ждёт вашего клика"
                  : "Общение в WhatsApp"}
            </span>
          </div>

          {/* Пошаговый прогресс процесса */}
          <ol className="mt-3.5 space-y-2 border-t border-line pt-3 text-[12.5px]">
            {[
              { label: "Запрос отправлен в WhatsApp", done: true },
              {
                label: "Общение с рестораном и предоплата (вне приложения)",
                done: latestBooking.status !== "whatsapp_sent",
              },
              {
                label: "Администратор прислал ссылку подтверждения",
                done: latestBooking.status === "link_sent" || latestBooking.status === "confirmed",
              },
              {
                label: "Гость нажал «Подтвердить» в Hostess",
                done: latestBooking.status === "confirmed",
              },
            ].map((st, idx) => (
              <li key={idx} className="flex items-center gap-2">
                <span
                  className={cx(
                    "grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-semibold",
                    st.done ? "bg-live text-white" : "bg-paper text-ink-3",
                  )}
                >
                  {st.done ? <Check className="size-3" strokeWidth={2.6} /> : idx + 1}
                </span>
                <span className={st.done ? "font-medium text-ink" : "text-ink-3"}>{st.label}</span>
              </li>
            ))}
          </ol>

          {/* Интерактивные действия в зависимости от этапа */}
          {latestBooking.status === "whatsapp_sent" && (
            <div className="mt-3.5 space-y-2 border-t border-line pt-3">
              <div className="text-[11.5px] font-medium text-ink-3">Демо обеих сторон процесса:</div>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    haptic(8);
                    bizActions.setActiveVenue(venue.id);
                    actions.setRole("business");
                    navigate("/biz/creatives?view=queue");
                    toast({
                      title: `Кабинет «${venue.name}»`,
                      body: "Нажмите «Отправить ссылку» на заявке гостя",
                    });
                  }}
                  className="press flex h-10 items-center justify-center gap-1.5 rounded-[13px] bg-ink text-[12.5px] font-semibold text-white"
                >
                  <Building2 className="size-3.5" strokeWidth={ICON_STROKE} />
                  Открыть кабинет админа и отправить ссылку
                </button>
                <button
                  type="button"
                  onClick={() => {
                    haptic(8);
                    actions.sendBookingConfirmLink(latestBooking.id, venue.name);
                    toast({
                      title: "Админ прислал ссылку подтверждения",
                      body: "Нажмите «Открыть ссылку», чтобы подтвердить бронь",
                    });
                  }}
                  className="press flex h-10 items-center justify-center gap-1.5 rounded-[13px] bg-paper text-[12.5px] font-semibold text-ink"
                >
                  <Link2 className="size-3.5" strokeWidth={ICON_STROKE} />
                  Симулировать: админ уже прислал ссылку
                </button>
              </div>
            </div>
          )}

          {latestBooking.status === "link_sent" && (
            <div className="mt-3.5 border-t border-line pt-3">
              <button
                type="button"
                onClick={() => {
                  haptic(10);
                  navigate(`/booking/confirm/${latestBooking.id}`);
                }}
                className="press flex h-11 w-full items-center justify-center gap-2 rounded-[14px] bg-[#800020] text-[13.5px] font-semibold text-white shadow-[0_12px_24px_-12px_rgb(128_0_32/0.65)]"
              >
                <CheckCircle2 className="size-4" strokeWidth={2.2} />
                Открыть ссылку и подтвердить бронь
              </button>
            </div>
          )}

          {latestBooking.status === "confirmed" && (
            <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-line pt-3">
              <span className="text-[12.5px] font-medium text-live">Столик закреплён за вами</span>
              <button
                type="button"
                onClick={() => navigate(`/booking/confirm/${latestBooking.id}`)}
                className="press rounded-full bg-paper px-3 py-1.5 text-[12px] font-semibold text-ink"
              >
                Открыть пропуск
              </button>
            </div>
          )}
        </div>
      )}

      {/* Форма создания новой заявки в WhatsApp */}
      <form onSubmit={handleWhatsApp} className="space-y-4 rounded-[24px] bg-surface p-4 shadow-[var(--shadow-soft)]">
        {/* Дата */}
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold text-ink-2">
            <Calendar className="size-3.5 text-ink-3" strokeWidth={ICON_STROKE} /> Дата
          </div>
          <div className="rail -mx-4 gap-1.5 px-4">
            {BOOK_DAYS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  haptic(5);
                  setDay(d);
                }}
                className={cx(
                  "press shrink-0 whitespace-nowrap rounded-[13px] px-3.5 py-2 text-center text-[12.5px] font-semibold transition-colors",
                  day === d ? "bg-ink text-white" : "bg-paper text-ink",
                )}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {/* Время */}
        <div>
          <div className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold text-ink-2">
            <Clock className="size-3.5 text-ink-3" strokeWidth={ICON_STROKE} /> Время
          </div>
          <div className="rail -mx-4 gap-1.5 px-4">
            {BOOK_TIMES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  haptic(5);
                  setTime(t);
                }}
                className={cx(
                  "press shrink-0 rounded-full px-3.5 py-2 text-[13px] font-semibold transition-colors t-num",
                  time === t ? "bg-ink text-white" : "bg-paper text-ink",
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Гостей */}
        <div className="flex items-center justify-between rounded-[16px] bg-paper px-3.5 py-2.5">
          <div className="flex items-center gap-2 text-[13.5px] font-semibold text-ink">
            <Users className="size-4 text-ink-2" strokeWidth={ICON_STROKE} />
            Количество гостей
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                haptic(5);
                setGuests((g) => Math.max(1, g - 1));
              }}
              aria-label="Меньше гостей"
              className="press grid size-8 place-items-center rounded-full bg-surface text-ink shadow-[var(--shadow-hairline)]"
            >
              <Minus className="size-3.5" strokeWidth={2.2} />
            </button>
            <span className="min-w-5 text-center text-[15px] font-semibold text-ink t-num">{guests}</span>
            <button
              type="button"
              onClick={() => {
                haptic(5);
                setGuests((g) => Math.min(12, g + 1));
              }}
              aria-label="Больше гостей"
              className="press grid size-8 place-items-center rounded-full bg-surface text-ink shadow-[var(--shadow-hairline)]"
            >
              <Plus className="size-3.5" strokeWidth={2.2} />
            </button>
          </div>
        </div>

        {/* Имя и пожелание */}
        <div className="grid grid-cols-2 gap-2">
          <input
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder="Ваше имя"
            aria-label="Ваше имя"
            className="h-11 rounded-[14px] bg-paper px-3.5 text-[14px] text-ink placeholder:text-ink-3"
          />
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="У окна, терраса…"
            aria-label="Пожелание к столику"
            className="h-11 rounded-[14px] bg-paper px-3.5 text-[14px] text-ink placeholder:text-ink-3"
          />
        </div>

        <button
          type="submit"
          className="press flex h-12 w-full items-center justify-center gap-2 rounded-[16px] bg-[#16a34a] text-[14.5px] font-semibold text-white shadow-[0_12px_26px_-12px_rgb(22_163_74/0.65)]"
        >
          <MessageCircle className="size-[18px]" strokeWidth={2} />
          <span>Отправить бронь в WhatsApp</span>
        </button>

        <p className="text-center text-[11.5px] leading-snug text-ink-3">
          Предоплата {tenge(prepayment)} обсуждается в WhatsApp · затем ресторан пришлёт ссылку для подтверждения в Hostess
        </p>
      </form>
    </section>
  );
}

function VenuePromoRow({ promo }: { promo: Promo }) {
  const open = useOpen();
  return (
    <button
      type="button"
      onClick={() => open.promo(promo)}
      className="press flex w-full items-center gap-3 rounded-[22px] bg-surface p-2.5 text-left shadow-[var(--shadow-soft)]"
    >
      <div className="relative shrink-0 overflow-hidden rounded-[16px] bg-stone">
        <Img src={promo.photo} w={200} h={200} className="size-[84px] object-cover" />
        <span className="absolute left-1.5 top-1.5 rounded-full bg-white/95 px-2 py-0.5 text-[11.5px] font-semibold text-ink t-num">
          {promo.badge}
        </span>
      </div>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 block text-[15px] font-semibold leading-snug tracking-[-0.012em]">
          {promo.title}
        </span>
        <span className="mt-0.5 block truncate text-[12.5px] text-ink-3">{promo.schedule}</span>
        <span className="mt-1.5 flex items-center gap-2">
          <LiveChip promo={promo} />
          <span className="text-[12.5px] font-semibold text-ink t-num">{tenge(promo.pricePerPerson)}</span>
        </span>
      </span>
    </button>
  );
}
