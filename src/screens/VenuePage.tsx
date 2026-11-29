import { motion, useScroll, useTransform } from "motion/react";
import { BarChart3, Clock, Globe, Heart, MapPin, Navigation, Send, Smartphone, Star } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { venueById } from "@/data/venues";
import { promosOfVenue } from "@/data/promos";
import { categoryById, districtById, friends, moodMeta } from "@/data/meta";
import { sized } from "@/data/images";
import type { Cta, Promo, Venue } from "@/data/types";
import { BackButton, PageShell } from "@/components/PageShell";
import { EndlessGrid } from "@/components/Endless";
import { Burst, Img, LiveChip, Stamp, SubscribeButton, toast, useOpen } from "@/components/ui";
import { track, useDwell } from "@/lib/analytics";
import { actions, userStore } from "@/lib/store";
import { compact, cx, distanceKm, haptic, kmLabel, shareLink, tenge } from "@/lib/utils";
import { staticMap } from "@/lib/map";

const Instagram = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
  </svg>
);

const ctaIcon = (k: Cta["kind"]) =>
  k === "instagram" ? <Instagram className="size-5" /> : k === "site" ? <Globe className="size-5" /> : k === "app" ? <Smartphone className="size-5" /> : <Navigation className="size-5" />;

export function VenuePage() {
  const { id = "" } = useParams();
  const v = venueById[id];
  const scrollRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll({ container: scrollRef });
  const heroScale = useTransform(scrollY, [-200, 0], [1.25, 1]);
  const heroY = useTransform(scrollY, [0, 420], [0, 140]);
  const headerBg = useTransform(scrollY, [280, 360], [0, 1]);
  const [slide, setSlide] = useState(0);
  const navigate = useNavigate();
  useDwell(v?.id);
  useEffect(() => {
    if (v) track("venue_view", v.id);
  }, [v]);
  if (!v) return null;

  const promos = promosOfVenue(v.id);
  const fansFriends = friends.filter((f) => f.savedPromoIds.some((pid) => promos.some((p) => p.id === pid)));

  return (
    <PageShell scrollRef={scrollRef}>
      <div className="pointer-events-none sticky top-0 z-30 h-0">
        <motion.div style={{ opacity: headerBg }} className="frost absolute inset-x-0 top-0 h-[calc(var(--sat)+64px)] border-b border-line" />
        <div className="pointer-events-auto absolute inset-x-0 top-0 flex items-center gap-2 px-4 pt-safe">
          <BackButton />
          <motion.div style={{ opacity: headerBg }} className="flex-1 truncate text-center text-[15px] font-semibold">
            {v.name}
          </motion.div>
          <button
            onClick={async () => {
              track("share", v.id);
              const r = await shareLink(v.name, v.why, `${location.origin}/venue/${v.id}`);
              if (r === "copied") toast({ title: "Ссылка скопирована" });
            }}
            aria-label="Поделиться"
            className="press frost grid size-11 place-items-center rounded-full shadow-[var(--shadow-soft)]"
          >
            <Send className="size-5" />
          </button>
        </div>
      </div>

      {/* галерея */}
      <div className="relative h-[480px] overflow-hidden grain">
        <motion.div style={{ scale: heroScale, y: heroY }} className="absolute inset-0">
          <div
            className="no-scrollbar flex size-full snap-x snap-mandatory overflow-x-auto"
            onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          >
            {v.photos.map((ph, i) => (
              <img key={i} src={sized(ph, 1000, 1200)} alt="" className="size-full shrink-0 snap-center object-cover" />
            ))}
          </div>
        </motion.div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-white via-white/0 to-black/25" />
        <div className="absolute bottom-14 left-1/2 flex -translate-x-1/2 gap-1.5">
          {v.photos.map((_, i) => (
            <motion.span key={i} animate={{ width: i === slide ? 18 : 6, opacity: i === slide ? 1 : 0.5 }} className="h-1.5 rounded-full bg-white" />
          ))}
        </div>
      </div>

      <div className="relative -mt-8 px-4">
        {/* Печать — только у мест с рейтингом 4.9: так она остаётся знаком отбора */}
        {v.rating >= 4.9 && <Stamp size={84} className="absolute -top-12 right-4 z-10" />}
        <div className="flex items-center gap-2">
          <img src={categoryById[v.category].icon} alt="" className="size-7" />
          <span className="text-[13px] font-medium text-ink-2">{v.cuisine}</span>
        </div>
        <h1 className="t-editorial mt-2 !text-[48px] pr-20">{v.name}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-ink-2">
          <span className="flex items-center gap-1 font-semibold text-ink">
            <Star className="size-4 fill-[#ffb400] text-[#ffb400]" /> {v.rating}
          </span>
          <span>{v.reviews.toLocaleString("ru-RU")} отзывов</span>
          <span>~{tenge(v.avgCheck)}</span>
          <span>{compact(v.followers)} подписчиков</span>
        </div>

        {/* главные кнопки */}
        <div className="mt-5 flex gap-2.5">
          <SubscribeButton venue={v} />
          <FavButton venue={v} />
        </div>

        {/* соцсети */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          {v.socials.map((s) => (
            <a
              key={s.kind}
              href={s.url}
              target="_blank"
              rel="noreferrer"
              onClick={() => track("outbound_click", v.id)}
              className="press flex h-12 items-center justify-center gap-2 rounded-[16px] bg-stone text-[13.5px] font-semibold"
            >
              {ctaIcon(s.kind)}
              {s.label}
            </a>
          ))}
        </div>

        {/* редакция */}
        <div className="mt-7 rounded-[22px] bg-paper p-5">
          <div className="t-micro mb-2">Почему нам нравится</div>
          <p className="t-editorial-sm text-balance">«{v.why}»</p>
          <p className="mt-3 text-[14.5px] leading-relaxed text-ink-2">{v.about}</p>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {v.moods.map((m) => (
            <span key={m} className="flex items-center gap-1.5 rounded-full bg-stone py-1 pl-1 pr-3 text-[13px] font-medium">
              <img src={moodMeta[m].icon} alt="" className="size-6" />
              {moodMeta[m].label}
            </span>
          ))}
          {v.features.map((f) => (
            <span key={f} className="rounded-full border border-line px-3 py-1.5 text-[13px] text-ink-2">
              {f}
            </span>
          ))}
        </div>

        {fansFriends.length > 0 && (
          <div className="mt-5 flex items-center gap-2.5 text-[13.5px] text-ink-2">
            <span className="flex -space-x-2">
              {fansFriends.slice(0, 4).map((f) => (
                <img key={f.id} src={sized(f.avatar, 56, 56)} alt="" className="size-7 rounded-full border-2 border-white object-cover" />
              ))}
            </span>
            {fansFriends.map((f) => f.name).join(", ")} следят за акциями
          </div>
        )}
      </div>

      {/* акции */}
      <div className="mt-9">
        <div className="flex items-end justify-between px-4 pb-3">
          <div>
            <div className="t-micro mb-1">Сейчас в {v.name}</div>
            <h2 className="t-title">Акции · {promos.length}</h2>
          </div>
        </div>
        <div className="space-y-3 px-4">
          {promos.map((p, i) => (
            <VenuePromoRow key={p.id} promo={p} index={i} />
          ))}
        </div>
      </div>

      {/* инфо */}
      <div className="mt-9 space-y-3 px-4">
        <h2 className="t-title">Как добраться</h2>
        <a href={`https://2gis.kz/astana/geo/${v.coords.lng},${v.coords.lat}`} target="_blank" rel="noreferrer" className="press block overflow-hidden rounded-[22px] bg-stone">
          <img src={staticMap(v.coords, v.accent)} alt="Карта" className="h-[170px] w-full object-cover" loading="lazy" />
        </a>
        <div className="flex items-center gap-3 text-[14.5px]">
          <MapPin className="size-5 text-ink-3" /> {v.address} · {districtById[v.districtId].name} · {kmLabel(distanceKm(v.coords))}
        </div>
        <div className="flex items-center gap-3 text-[14.5px]">
          <Clock className="size-5 text-ink-3" /> Ежедневно {v.hours}
        </div>
        <button onClick={() => navigate(`/business/${v.id}`)} className="press mt-2 flex w-full items-center gap-3 rounded-[18px] border border-dashed border-ink/15 p-3.5 text-left">
          <BarChart3 className="size-5 text-accent" />
          <span className="flex-1 text-[14px]">
            <span className="font-semibold">Вы владелец?</span> <span className="text-ink-3">Статистика заведения в Hostess</span>
          </span>
        </button>
      </div>

      <div className="mt-10">
        <div className="px-4 pb-4">
          <div className="t-micro mb-1">Рядом и похоже</div>
          <h2 className="t-title">Ещё акции</h2>
        </div>
        <EndlessGrid seedPromo={promos[0]} scrollRoot={scrollRef} />
      </div>
      <div className="h-10" />
    </PageShell>
  );
}

function FavButton({ venue }: { venue: Venue }) {
  const on = userStore.use((s) => s.favVenues.includes(venue.id));
  const [b, setB] = useState(0);
  return (
    <button
      onClick={() => {
        haptic(12);
        if (!on) {
          setB((x) => x + 1);
          track("favorite", venue.id);
          toast({ title: "Добавлено в избранное", image: venue.photos[0] });
        }
        actions.toggleFav(venue.id);
      }}
      className={cx("press relative flex h-[52px] w-[120px] items-center justify-center gap-2 rounded-[18px] text-[15px] font-semibold", on ? "bg-hot-soft text-hot" : "bg-stone text-ink")}
    >
      <span className="relative">
        <motion.span key={String(on)} className="block" initial={{ scale: 0.3 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 14 }}>
          <Heart className={cx("size-5", on && "fill-current")} />
        </motion.span>
        <Burst k={b} color="#2f5be0" />
      </span>
      {on ? "В избранном" : "Избранное"}
    </button>
  );
}

function VenuePromoRow({ promo, index }: { promo: Promo; index: number }) {
  const open = useOpen();
  return (
    <motion.button
      initial={{ opacity: 0, x: -16 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.06, type: "spring", stiffness: 280, damping: 26 }}
      onClick={(e) => open.promo(promo, e.currentTarget.querySelector("[data-img]"))}
      className="press flex w-full items-center gap-3 rounded-[22px] bg-white p-2.5 text-left shadow-[var(--shadow-soft)]"
    >
      <div data-img className="relative shrink-0 overflow-hidden rounded-[16px]">
        <Img src={promo.photo} w={200} h={200} className="size-[92px] object-cover" />
        <span className="absolute left-1.5 top-1.5 rounded-full bg-white px-2 py-0.5 text-[12px] font-bold text-ink">{promo.badge}</span>
      </div>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 block text-[15.5px] font-semibold leading-snug">{promo.title}</span>
        <span className="mt-0.5 block truncate text-[13px] text-ink-3">{promo.schedule}</span>
        <span className="mt-1.5 block">
          <LiveChip promo={promo} />
        </span>
      </span>
    </motion.button>
  );
}
