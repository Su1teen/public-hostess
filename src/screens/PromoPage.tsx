import { motion, useScroll, useTransform } from "motion/react";
import { ArrowUpRight, CalendarClock, Check, MapPin, Send, Users } from "lucide-react";
import { useEffect, useRef } from "react";
import { useParams } from "react-router";
import { promoById } from "@/data/promos";
import { venueById } from "@/data/venues";
import { districtById, friends, kindLabel, moodMeta } from "@/data/meta";
import { sized } from "@/data/images";
import { BackButton, PageShell } from "@/components/PageShell";
import { EndlessGrid } from "@/components/Endless";
import { Ticket } from "@/components/Ticket";
import { openOutbound, sharePromo } from "@/components/PromoCard";
import { LiveChip, RollNumber, SaveButton, SubscribeButton, VenueAvatar, useOpen } from "@/components/ui";
import { track, useDwell } from "@/lib/analytics";
import { daysLeft, distanceKm, kmLabel, tenge } from "@/lib/utils";
import { staticMap } from "@/lib/map";

export function PromoPage() {
  const { id = "" } = useParams();
  const promo = promoById[id];
  const scrollRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll({ container: scrollRef });
  const heroScale = useTransform(scrollY, [-200, 0, 400], [1.25, 1, 1.12]);
  const heroY = useTransform(scrollY, [0, 400], [0, 120]);
  const headerBg = useTransform(scrollY, [260, 340], [0, 1]);
  const open = useOpen();
  useDwell(promo?.venueId, promo?.id);
  useEffect(() => {
    if (promo) track("promo_view", promo.venueId, { promoId: promo.id });
  }, [promo]);

  if (!promo)
    return (
      <PageShell>
        <div className="p-6 pt-safe">
          <BackButton />
          <p className="mt-6 t-title">Акция не найдена</p>
        </div>
      </PageShell>
    );

  const v = venueById[promo.venueId];
  const savedBy = friends.filter((f) => f.savedPromoIds.includes(promo.id));

  return (
    <PageShell scrollRef={scrollRef}>
      {/* шапка поверх */}
      <div className="pointer-events-none sticky top-0 z-30 h-0">
        <motion.div style={{ opacity: headerBg }} className="frost absolute inset-x-0 top-0 h-[calc(var(--sat)+64px)] border-b border-line" />
        <div className="pointer-events-auto absolute inset-x-0 top-0 flex items-center gap-2 px-4 pt-safe">
          <BackButton />
          <motion.div style={{ opacity: headerBg }} className="min-w-0 flex-1 truncate text-center text-[15px] font-semibold">
            {promo.title}
          </motion.div>
          <button onClick={() => sharePromo(promo)} aria-label="Поделиться" className="press frost grid size-11 place-items-center rounded-full shadow-[var(--shadow-soft)]">
            <Send className="size-5" />
          </button>
          <span className="frost rounded-full shadow-[var(--shadow-soft)]">
            <SaveButton promo={promo} />
          </span>
        </div>
      </div>

      {/* фото с параллаксом */}
      <div className="relative h-[460px] overflow-hidden grain">
        <motion.img src={sized(promo.photo, 1000, 1100)} alt="" style={{ scale: heroScale, y: heroY }} className="size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-white via-white/0 to-black/25" />
      </div>

      <div className="relative -mt-10 px-4">
        <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.12, type: "spring", stiffness: 260, damping: 28 }}>
          {/* Крупные цифры как графика: скидка — главный объект экрана */}
          <BigBadge text={promo.badge} />
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-ink px-2.5 py-1 text-[12px] font-semibold text-white">{kindLabel[promo.kind]}</span>
            <LiveChip promo={promo} />
            <span className="rounded-full bg-stone px-2.5 py-1 text-[12px] font-medium text-ink-2">{daysLeft(promo.validUntil)}</span>
          </div>
          <h1 className="t-editorial mt-3 text-balance">{promo.title}</h1>
          <p className="mt-2 text-[16px] leading-snug text-ink-2">{promo.subtitle}</p>

          <div className="mt-5 flex items-end gap-3">
            <div className="text-[36px] font-bold leading-none tracking-tight">
              <RollNumber value={promo.pricePerPerson} /> ₸
            </div>
            <div className="pb-1 text-[13px] leading-tight text-ink-3">
              {promo.oldPrice && <div className="line-through t-num">{tenge(promo.oldPrice)}</div>}
              на человека
            </div>
            {promo.oldPrice && (
              <div className="ml-auto rounded-[14px] bg-live-soft px-3 py-2 text-right">
                <div className="text-[11px] text-live">Экономия</div>
                <div className="text-[16px] font-bold text-live t-num">{tenge(promo.oldPrice - promo.pricePerPerson)}</div>
              </div>
            )}
          </div>
        </motion.div>

        {/* заведение */}
        <div
          role="button"
          tabIndex={0}
          onClick={(e) => open.venue(v, e.currentTarget)}
          onKeyDown={(e) => e.key === "Enter" && open.venue(v, e.currentTarget)}
          className="press mt-6 flex w-full cursor-pointer items-center gap-3 rounded-[20px] bg-paper p-3 text-left"
        >
          <VenueAvatar venue={v} size={48} ring />
          <span className="min-w-0 flex-1">
            <span className="block text-[16px] font-semibold">{v.name}</span>
            <span className="block truncate text-[13px] text-ink-3">
              {v.cuisine} · ★ {v.rating} · {kmLabel(distanceKm(v.coords))}
            </span>
          </span>
          <span onClick={(e) => e.stopPropagation()}>
            <SubscribeButton venue={v} compact />
          </span>
        </div>

        {/* детали */}
        <div className="mt-6 space-y-4">
          <Row icon={<CalendarClock className="size-5" />} title={promo.schedule} sub={`Действует до ${new Date(promo.validUntil).toLocaleDateString("ru-RU", { day: "numeric", month: "long" })}`} />
          <Row icon={<MapPin className="size-5" />} title={v.address} sub={`${districtById[v.districtId].name} · ${kmLabel(distanceKm(v.coords))} от вас`} />
          {savedBy.length > 0 && (
            <Row
              icon={
                <span className="flex -space-x-2">
                  {savedBy.slice(0, 2).map((f) => (
                    <img key={f.id} src={sized(f.avatar, 48, 48)} alt="" className="size-6 rounded-full border-2 border-white object-cover" />
                  ))}
                </span>
              }
              title={`${savedBy.map((f) => f.name).join(", ")} ${savedBy.length > 1 ? "сохранили" : "сохранил(а)"}`}
              sub="Позовите с собой"
            />
          )}
          <Row icon={<Users className="size-5" />} title={`${promo.saves.toLocaleString("ru-RU")} человек сохранили`} sub="за последние 30 дней" />
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {promo.moods.map((m) => (
            <span key={m} className="flex items-center gap-1.5 rounded-full bg-stone py-1 pl-1 pr-3 text-[13px] font-medium">
              <img src={moodMeta[m].icon} alt="" className="size-6" />
              {moodMeta[m].label}
            </span>
          ))}
        </div>

        <h2 className="t-headline mb-3 mt-8">Условия</h2>
        <ul className="space-y-2.5">
          {promo.conditions.map((c) => (
            <li key={c} className="flex gap-2.5 text-[15px] text-ink-2">
              <Check className="mt-0.5 size-[18px] shrink-0 text-live" />
              {c}
            </li>
          ))}
        </ul>
      </div>

      <h2 className="t-headline mb-3 mt-8 px-4">Ваш купон</h2>
      <Ticket promo={promo} venue={v} />

      <div className="mt-8 px-4">
        <div className="rounded-[22px] bg-paper p-5">
          <div className="t-micro mb-2">Почему нам нравится</div>
          <p className="t-editorial-sm text-balance">«{v.why}»</p>
          <div className="mt-2 text-[13px] text-ink-3">— Редакция Hostess</div>
        </div>
      </div>

      <div className="mt-6 px-4">
        <a
          href={`https://2gis.kz/astana/geo/${v.coords.lng},${v.coords.lat}`}
          target="_blank"
          rel="noreferrer"
          className="press block overflow-hidden rounded-[22px] bg-stone"
        >
          <img src={staticMap(v.coords, v.accent)} alt="Карта" className="h-[160px] w-full object-cover" loading="lazy" />
        </a>
      </div>

      <div className="mt-10">
        <div className="px-4 pb-4">
          <div className="t-micro mb-1">Ещё для вас</div>
          <h2 className="t-title">Похожие акции</h2>
        </div>
        <EndlessGrid seedPromo={promo} scrollRoot={scrollRef} />
      </div>

      <div className="h-[110px]" />

      {/* нижняя панель действий */}
      <div className="pointer-events-none sticky bottom-0 z-30">
        <div className="pointer-events-auto absolute inset-x-0 bottom-0 bg-gradient-to-t from-white via-white/95 to-white/0 px-4 pt-6" style={{ paddingBottom: "calc(var(--sab) + 12px)" }}>
          <div className="flex gap-2.5">
            <SaveButton promo={promo} variant="pill" />
            <button
              onClick={() => openOutbound(promo)}
              className="press flex h-[52px] min-w-0 flex-[2] items-center justify-center gap-1.5 whitespace-nowrap rounded-[18px] bg-ink px-3 text-[14.5px] font-semibold text-white shadow-[0_14px_30px_-14px_rgb(17_18_20/0.8)]"
            >
              {promo.cta.label}
              <ArrowUpRight className="size-5" />
            </button>
          </div>
        </div>
      </div>
    </PageShell>
  );
}

function Row({ icon, title, sub }: { icon: React.ReactNode; title: string; sub?: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-[14px] bg-stone text-ink-2">{icon}</span>
      <span className="min-w-0">
        <span className="block text-[15px] font-medium">{title}</span>
        {sub && <span className="block text-[13px] text-ink-3">{sub}</span>}
      </span>
    </div>
  );
}

/** Скидка крупным кеглем: символы выезжают по одному, как на табло. */
function BigBadge({ text }: { text: string }) {
  const size = text.length <= 5 ? 92 : text.length <= 8 ? 64 : 46;
  return (
    <div className="t-hero-num flex overflow-hidden pb-1 text-ink" style={{ fontSize: size }} aria-label={text}>
      {[...text].map((ch, i) => (
        <motion.span
          key={i}
          initial={{ y: "105%" }}
          animate={{ y: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 26, delay: 0.25 + i * 0.05 }}
          className="inline-block whitespace-pre"
        >
          {ch}
        </motion.span>
      ))}
    </div>
  );
}
