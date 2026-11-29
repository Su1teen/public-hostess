import { motion } from "motion/react";
import { Bell, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { promos } from "@/data/promos";
import { venueById } from "@/data/venues";
import { collections, friends, ME, moodMeta } from "@/data/meta";
import { timeYieldOffers } from "@/data/experiences";
import { sized } from "@/data/images";
import type { EveningDrop, Promo } from "@/data/types";
import { PromoCard } from "@/components/PromoCard";
import { StoriesRow } from "@/components/Stories";
import { DropSheet, EveningDropsRail } from "@/components/EveningDrops";
import {
  EditorialPosterCard,
  EliteSecretDropCard,
  EventsSection,
  NativeStoryCard,
  TimeYieldCard,
} from "@/components/EditorialCards";
import { VenueStoriesGrid } from "@/components/VenueStoriesGrid";
import {
  AiMark,
  ICON_STROKE,
  Img,
  LiveChip,
  PhotoChip,
  ProgressiveBlur,
  SubscribeButton,
  useOpen,
} from "@/components/ui";
import { userStore } from "@/lib/store";
import { cx, plural, promoNow, seededShuffle, tenge } from "@/lib/utils";

type FeedItem =
  | { t: "poster"; promo: Promo; key: string }
  | { t: "promo"; promo: Promo; key: string }
  | { t: "timeyield"; idx: number; key: string }
  | { t: "events"; key: string }
  | { t: "native"; key: string }
  | { t: "venuestories"; key: string }
  | { t: "elite"; key: string }
  | { t: "collection"; id: string; key: string }
  | { t: "ending"; key: string }
  | { t: "friends"; key: string }
  | { t: "spotlight"; venueId: string; key: string };

function buildPage(page: number, mood: string | null): FeedItem[] {
  const pool = mood
    ? promos.filter(
        (p) =>
          p.moods.includes(mood as Promo["moods"][number]) ||
          venueById[p.venueId].moods.includes(mood as Promo["moods"][number]),
      )
    : promos;
  const list = seededShuffle(pool, page * 7 + 3 + (mood?.length ?? 0));
  const items: FeedItem[] = [];
  list.forEach((promo, i) => {
    // Чередуем крупные журнальные постеры 4:5 (DICE × Apple Today) и чистые карточки акций
    const isPoster = i === 0 || (i % 4 === 3 && Boolean(promo.hot || (promo.discount ?? 0) >= 30));
    items.push({ t: isPoster ? "poster" : "promo", promo, key: `${page}-${promo.id}` });

    if (!mood && page === 0 && i === 0) items.push({ t: "timeyield", idx: 0, key: `${page}-ty-0` });
    if (i === 1) {
      items.push(page === 0 ? { t: "events", key: `${page}-events` } : { t: "ending", key: `${page}-ending` });
    }
    if (!mood && page === 0 && i === 2) items.push({ t: "native", key: `${page}-native` });
    if (i === 3) {
      items.push(page % 2 === 0 ? { t: "venuestories", key: `${page}-vstories` } : { t: "friends", key: `${page}-friends` });
    }
    if (i === 4) items.push({ t: "collection", id: collections[page % collections.length].id, key: `${page}-col` });
    if (!mood && page === 0 && i === 5) items.push({ t: "elite", key: `${page}-elite` });
    if (!mood && page === 1 && i === 0) items.push({ t: "timeyield", idx: 1, key: `${page}-ty-1` });
    if (i === 8) {
      const vs = Object.keys(venueById);
      items.push({ t: "spotlight", venueId: vs[(page * 5) % vs.length], key: `${page}-spot` });
    }
  });
  return items;
}

const FEED_MOODS = ["date", "friends", "budget", "view", "party", "breakfast", "family", "late"] as const;

export function Feed() {
  const [mood, setMood] = useState<string | null>(null);
  const [pages, setPages] = useState(1);
  const [activeDrop, setActiveDrop] = useState<EveningDrop | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const unread = userStore.use((s) => s.notifications.filter((n) => !n.read).length);
  const navigate = useNavigate();
  const items = useMemo(() => Array.from({ length: pages }, (_, i) => buildPage(i, mood)).flat(), [pages, mood]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && setPages((p) => p + 1), {
      root: scroller.current,
      rootMargin: "1200px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const hour = new Date().getHours();
  const greet = hour < 5 ? "Доброй ночи" : hour < 12 ? "Доброе утро" : hour < 18 ? "Добрый день" : "Добрый вечер";

  return (
    <div className="relative h-full bg-canvas">
      <div ref={scroller} className="scroll-y no-scrollbar h-full bg-canvas pb-nav">
        {/* Шапка с многослойным ProgressiveBlur — контент мягко тает без наложений */}
        <header className="sticky top-0 z-20">
          <ProgressiveBlur edge="top" height={86} tint="#faf9f6" />
          <div className="relative flex items-center gap-3 px-4 pb-2.5 pt-safe">
            <button type="button" onClick={() => navigate("/profile")} className="press shrink-0">
              <img
                src={sized(ME.avatar, 80, 80)}
                className="size-9 rounded-full object-cover ring-1 ring-ink/10"
                alt="Профиль"
              />
            </button>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[11.5px] font-medium text-ink-3">{greet} · Астана</div>
              <div className="truncate text-[21px] font-semibold leading-tight tracking-[-0.03em] text-ink">
                Hostess
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate("/map?ai=1")}
              className="press liquid-glass flex h-9 items-center gap-1.5 rounded-full pl-2.5 pr-3.5 text-[13px] font-semibold text-ink"
            >
              <AiMark size={15} tone="accent" />
              <span>Спросить</span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/notifications")}
              aria-label="Уведомления"
              className="press liquid-glass relative grid size-9 place-items-center rounded-full text-ink"
            >
              <Bell className="size-[18px]" strokeWidth={ICON_STROKE} />
              {unread > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-semibold text-white t-num"
                >
                  {unread}
                </motion.span>
              )}
            </button>
          </div>
        </header>

        <StoriesRow />

        {/* Чипы настроений с круглыми живыми мини-фотографиями */}
        <div className="rail gap-2 pb-4 pt-3">
          <PhotoChip
            label="Всё"
            active={!mood}
            onClick={() => {
              setMood(null);
              setPages(1);
              scroller.current?.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
          {FEED_MOODS.map((m) => (
            <PhotoChip
              key={m}
              label={moodMeta[m].label}
              photo={moodMeta[m].photo}
              active={mood === m}
              onClick={() => {
                setMood(m);
                setPages(1);
              }}
            />
          ))}
        </div>

        {/* Главный ежедневный драйвер: Вечерние дропы / Боксы дня */}
        {!mood && <EveningDropsRail onSelectDrop={setActiveDrop} />}

        {/* Динамическая журнальная лента с 6 визуальными форматами */}
        {items.map((it) => {
          if (it.t === "poster") return <EditorialPosterCard key={it.key} promo={it.promo} />;
          if (it.t === "promo") return <PromoCard key={it.key} promo={it.promo} />;
          if (it.t === "timeyield") return <TimeYieldCard key={it.key} offer={timeYieldOffers[it.idx]} />;
          if (it.t === "events") return <EventsSection key={it.key} />;
          if (it.t === "native") return <NativeStoryCard key={it.key} />;
          if (it.t === "venuestories") return <VenueStoriesGrid key={it.key} />;
          if (it.t === "elite") return <EliteSecretDropCard key={it.key} onOpenWallet={() => navigate("/saved")} />;
          if (it.t === "collection") return <CollectionCard key={it.key} id={it.id} />;
          if (it.t === "ending") return <EndingRail key={it.key} />;
          if (it.t === "friends") return <FriendsCard key={it.key} />;
          return <Spotlight key={it.key} venueId={it.venueId} />;
        })}

        <div ref={sentinel} className="px-4 pb-6">
          <div className="skeleton h-[380px] rounded-[26px]" />
        </div>
      </div>

      {/* Шторка вечернего дропа поверх всего */}
      <DropSheet drop={activeDrop} onClose={() => setActiveDrop(null)} />
    </div>
  );
}

/* Подборка: горизонтальная карусель внутри ленты */
function CollectionCard({ id }: { id: string }) {
  const c = collections.find((x) => x.id === id)!;
  const open = useOpen();
  const list = promos
    .filter((p) => c.moods.some((m) => p.moods.includes(m)) && (!c.maxPrice || p.pricePerPerson <= c.maxPrice))
    .slice(0, 8);

  return (
    <section className="mb-7 bg-paper py-5">
      <div className="px-4 pb-4">
        <div className="t-micro">{c.kicker}</div>
        <h3 className="t-title mt-1">{c.title}</h3>
        <div className="t-caption mt-0.5">{c.subtitle}</div>
      </div>
      <div className="rail gap-3">
        {list.map((p) => {
          const v = venueById[p.venueId];
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => open.promo(p)}
              className="press w-[212px] shrink-0 snap-start text-left"
            >
              <div className="relative overflow-hidden rounded-[20px] bg-stone shadow-[var(--shadow-hairline)]">
                <Img src={p.photo} w={424} h={520} className="aspect-[4/4.8] w-full object-cover" />
                <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-1 text-[12.5px] font-semibold leading-none text-ink shadow-sm t-num">
                  {p.badge}
                </span>
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent p-3 pt-10 text-white">
                  <div className="text-[12px] text-white/75">{v.name}</div>
                  <div className="line-clamp-2 text-[14.5px] font-semibold leading-snug tracking-[-0.012em]">
                    {p.title}
                  </div>
                </div>
              </div>
              <div className="mt-2 text-[13px] font-semibold t-num">
                от {tenge(p.pricePerPerson)} <span className="font-normal text-ink-3">/ чел.</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/* Действует прямо сейчас */
function EndingRail() {
  const open = useOpen();
  const list = promos.filter((p) => promoNow(p).live && p.hours).slice(0, 8);
  const fallback = list.length ? list : promos.filter((p) => p.hot).slice(0, 6);

  return (
    <section className="mb-7">
      <div className="px-4 pb-3">
        <div className="t-micro mb-1 flex items-center gap-1.5 !text-live">
          <span className="relative inline-flex size-1.5">
            <span className="absolute inset-0 rounded-full bg-live" style={{ animation: "live-dot 2s ease-out infinite" }} />
            <span className="relative size-1.5 rounded-full bg-live" />
          </span>
          Сейчас
        </div>
        <h3 className="t-title">{list.length ? "Действует прямо сейчас" : "Самое популярное"}</h3>
      </div>
      <div className="rail gap-3">
        {fallback.map((p) => {
          const v = venueById[p.venueId];
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => open.promo(p)}
              className="press flex w-[274px] shrink-0 snap-start items-center gap-3 rounded-[20px] bg-surface p-2.5 text-left shadow-[var(--shadow-soft)]"
            >
              <Img src={p.photo} w={160} h={160} className="size-[68px] shrink-0 rounded-[14px] object-cover" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] text-ink-3">{v.name}</span>
                <span className="line-clamp-2 block text-[14px] font-semibold leading-snug tracking-[-0.01em]">
                  {p.title}
                </span>
                <span className="mt-1 block">
                  <LiveChip promo={p} />
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/* Друзья сохраняют (благородный тёмный островок на светлой ленте) */
function FriendsCard() {
  const navigate = useNavigate();
  const open = useOpen();
  const top = promos.filter((p) => friends.some((x) => x.savedPromoIds.includes(p.id))).slice(0, 3);

  return (
    <section className="mx-4 mb-7 overflow-hidden rounded-[26px] bg-ink p-4 text-white shadow-[0_20px_42px_-20px_rgb(18_19_22/0.55)]">
      <div className="flex items-center gap-3">
        <div className="flex -space-x-2">
          {friends.slice(0, 4).map((x) => (
            <img
              key={x.id}
              src={sized(x.avatar, 64, 64)}
              className="size-8 rounded-full border-2 border-ink object-cover"
              alt=""
            />
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[14.5px] font-semibold tracking-[-0.01em]">Друзья сохраняют</div>
          <div className="text-[12px] text-white/60">
            {plural(friends.length, ["друг", "друга", "друзей"])} уже в Hostess
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate("/profile")}
          className="press h-8 rounded-full bg-white px-3.5 text-[12.5px] font-semibold text-ink"
        >
          Позвать
        </button>
      </div>
      <div className="mt-3.5 space-y-2">
        {top.map((p) => {
          const who = friends.filter((x) => x.savedPromoIds.includes(p.id));
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => open.promo(p)}
              className="press flex w-full items-center gap-3 rounded-[16px] bg-white/[0.08] p-2 text-left"
            >
              <Img src={p.photo} w={120} h={120} className="size-11 shrink-0 rounded-[11px] object-cover" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-semibold">{p.title}</span>
                <span className="block truncate text-[12px] text-white/55">
                  {who.map((x) => x.name).join(", ")} · {venueById[p.venueId].name}
                </span>
              </span>
              <span className="rounded-full bg-white px-2.5 py-1 text-[11.5px] font-semibold text-ink t-num">
                {p.badge}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/* Место недели — чистая галерейная карточка без крутящейся печати */
function Spotlight({ venueId }: { venueId: string }) {
  const v = venueById[venueId];
  const open = useOpen();

  return (
    <section className="mx-4 mb-7 overflow-hidden rounded-[26px] bg-surface shadow-[var(--shadow-soft)]">
      <button type="button" onClick={() => open.venue(v)} className="relative block w-full text-left">
        <div className="grid grid-cols-3 gap-1 p-2 pb-0">
          {v.photos.map((ph, i) => (
            <Img
              key={i}
              src={ph}
              w={360}
              h={360}
              className={cx(
                "w-full object-cover",
                i === 0 ? "col-span-2 row-span-2 h-[244px] rounded-[18px]" : "h-[120px] rounded-[14px]",
              )}
            />
          ))}
        </div>
        <span className="liquid-glass absolute left-4 top-4 rounded-full px-3 py-1 text-[11.5px] font-semibold text-ink">
          Выбор редакции
        </span>
      </button>
      <div className="p-4 pt-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="t-display truncate">{v.name}</h3>
            <div className="t-caption mt-0.5 truncate">
              {v.cuisine} · ★ {v.rating}
            </div>
          </div>
          <button
            type="button"
            onClick={() => open.venue(v)}
            aria-label="Открыть заведение"
            className="press grid size-9 shrink-0 place-items-center rounded-full bg-paper text-ink"
          >
            <ChevronRight className="size-4" strokeWidth={2} />
          </button>
        </div>
        <p className="mt-3 text-[14px] leading-relaxed text-ink-2">«{v.why}»</p>
        <div className="mt-4 flex">
          <SubscribeButton venue={v} compact />
        </div>
      </div>
    </section>
  );
}
