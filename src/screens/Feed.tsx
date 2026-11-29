import { motion } from "motion/react";
import { Bell, Sparkles } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { promos } from "@/data/promos";
import { venueById } from "@/data/venues";
import { collections, friends, ME, moodMeta } from "@/data/meta";
import { sized } from "@/data/images";
import type { Promo } from "@/data/types";
import { PromoCard } from "@/components/PromoCard";
import { StoriesRow } from "@/components/Stories";
import { Chip3D, Img, LiveChip, SubscribeButton, VenueAvatar, useOpen } from "@/components/ui";
import { userStore } from "@/lib/store";
import { cx, promoNow, seededShuffle, tenge } from "@/lib/utils";

type FeedItem =
  | { t: "promo"; promo: Promo; key: string }
  | { t: "collection"; id: string; key: string }
  | { t: "ending"; key: string }
  | { t: "friends"; key: string }
  | { t: "spotlight"; venueId: string; key: string };

function buildPage(page: number, mood: string | null): FeedItem[] {
  const pool = mood ? promos.filter((p) => p.moods.includes(mood as Promo["moods"][number]) || venueById[p.venueId].moods.includes(mood as Promo["moods"][number])) : promos;
  const list = seededShuffle(pool, page * 7 + 3 + (mood?.length ?? 0));
  const items: FeedItem[] = [];
  list.forEach((promo, i) => {
    items.push({ t: "promo", promo, key: `${page}-${promo.id}` });
    if (i === 1) items.push(page % 2 === 0 ? { t: "ending", key: `${page}-ending` } : { t: "friends", key: `${page}-friends` });
    if (i === 4) items.push({ t: "collection", id: collections[page % collections.length].id, key: `${page}-col` });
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
  const sentinel = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const unread = userStore.use((s) => s.notifications.filter((n) => !n.read).length);
  const navigate = useNavigate();
  const items = useMemo(() => Array.from({ length: pages }, (_, i) => buildPage(i, mood)).flat(), [pages, mood]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && setPages((p) => p + 1), { root: scroller.current, rootMargin: "1200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const hour = new Date().getHours();
  const greet = hour < 5 ? "Доброй ночи" : hour < 12 ? "Доброе утро" : hour < 18 ? "Добрый день" : "Добрый вечер";

  return (
    <div ref={scroller} className="scroll-y no-scrollbar h-full pb-nav">
      <header className="sticky top-0 z-20">
        <div className="progressive-top absolute inset-0 -bottom-6 bg-white/70" />
        <div className="relative flex items-center gap-3 px-4 pb-2 pt-safe">
          <img src={sized(ME.avatar, 80, 80)} className="size-9 rounded-full object-cover" alt="" onClick={() => navigate("/profile")} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[12.5px] text-ink-3">{greet}, {ME.name}</div>
            <div className="truncate text-[20px] font-bold leading-tight tracking-tight">
              Hostess<span className="text-hot">.</span>
            </div>
          </div>
          <button onClick={() => navigate("/map?ai=1")} className="press flex h-10 items-center gap-2 rounded-full bg-white pl-1.5 pr-3.5 text-[13.5px] font-semibold shadow-[var(--shadow-soft)]">
            <span className="ai-orb size-7" />
            <span className="ai-text">Спросить ИИ</span>
          </button>
          <button onClick={() => navigate("/notifications")} aria-label="Уведомления" className="press relative grid size-10 place-items-center rounded-full bg-white shadow-[var(--shadow-soft)]">
            <Bell className="size-5" />
            {unread > 0 && (
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-hot px-1 text-[10.5px] font-bold text-white">
                {unread}
              </motion.span>
            )}
          </button>
        </div>
      </header>

      <StoriesRow />

      <div className="rail gap-2 pb-5 pt-3">
        <Chip3D label="Всё" active={!mood} onClick={() => { setMood(null); setPages(1); scroller.current?.scrollTo({ top: 0, behavior: "smooth" }); }} />
        {FEED_MOODS.map((m) => (
          <Chip3D key={m} label={moodMeta[m].label} icon={moodMeta[m].icon} active={mood === m} onClick={() => { setMood(m); setPages(1); }} />
        ))}
      </div>

      {items.map((it, i) => {
        if (it.t === "promo") return <PromoCard key={it.key} promo={it.promo} index={i} />;
        if (it.t === "collection") return <CollectionCard key={it.key} id={it.id} />;
        if (it.t === "ending") return <EndingRail key={it.key} />;
        if (it.t === "friends") return <FriendsCard key={it.key} />;
        return <Spotlight key={it.key} venueId={it.venueId} />;
      })}

      <div ref={sentinel} className="px-4 pb-6">
        <div className="skeleton h-[420px] rounded-[var(--radius-card)]" />
      </div>
    </div>
  );
}

/* Подборка: горизонтальная лента внутри ленты */
function CollectionCard({ id }: { id: string }) {
  const c = collections.find((x) => x.id === id)!;
  const open = useOpen();
  const list = promos
    .filter((p) => c.moods.some((m) => p.moods.includes(m)) && (!c.maxPrice || p.pricePerPerson <= c.maxPrice))
    .slice(0, 8);
  return (
    <section className="mb-8 bg-paper py-5">
      <div className="flex items-center gap-3 px-4 pb-4">
        <img src={c.icon} alt="" className="size-12 drop-shadow-[0_6px_8px_rgb(0_0_0/0.18)]" />
        <div>
          <div className="t-micro">Подборка</div>
          <h3 className="t-title">{c.title}</h3>
          <div className="t-caption">{c.subtitle}</div>
        </div>
      </div>
      <div className="rail gap-3">
        {list.map((p) => {
          const v = venueById[p.venueId];
          return (
            <button key={p.id} onClick={(e) => open.promo(p, e.currentTarget.firstElementChild)} className="press w-[220px] shrink-0 snap-start text-left">
              <div className="relative overflow-hidden rounded-[18px]">
                <Img src={p.photo} w={440} h={560} className="aspect-[4/5] w-full object-cover" />
                <span className="absolute left-2 top-2 rounded-[10px] bg-hot px-2 py-1 text-[13px] font-bold leading-none text-white">{p.badge}</span>
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 pt-10 text-white">
                  <div className="text-[13px] text-white/75">{v.name}</div>
                  <div className="line-clamp-2 text-[15px] font-semibold leading-snug">{p.title}</div>
                </div>
              </div>
              <div className="mt-2 text-[13px] font-semibold t-num">от {tenge(p.pricePerPerson)} <span className="font-normal text-ink-3">/ чел.</span></div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/* Сгорает сегодня */
function EndingRail() {
  const open = useOpen();
  const list = promos.filter((p) => promoNow(p).live && p.hours).slice(0, 8);
  const fallback = list.length ? list : promos.filter((p) => p.hot).slice(0, 6);
  return (
    <section className="mb-8">
      <div className="flex items-end justify-between px-4 pb-3">
        <div>
          <div className="t-micro mb-1 flex items-center gap-1.5 text-hot">
            <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Fire/3D/fire_3d.png" className="size-4" alt="" />
            Успейте
          </div>
          <h3 className="t-title">{list.length ? "Действует прямо сейчас" : "Самое горячее"}</h3>
        </div>
      </div>
      <div className="rail gap-3">
        {fallback.map((p) => {
          const v = venueById[p.venueId];
          return (
            <button key={p.id} onClick={(e) => open.promo(p, e.currentTarget)} className="press flex w-[280px] shrink-0 snap-start items-center gap-3 rounded-[20px] bg-white p-2.5 text-left shadow-[var(--shadow-soft)]">
              <Img src={p.photo} w={160} h={160} className="size-[72px] shrink-0 rounded-[14px] object-cover" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] text-ink-3">{v.name}</span>
                <span className="line-clamp-2 block text-[14.5px] font-semibold leading-snug">{p.title}</span>
                <span className="mt-1 block"><LiveChip promo={p} /></span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/* Друзья: что сохраняют */
function FriendsCard() {
  const navigate = useNavigate();
  const open = useOpen();
  const f = friends;
  const top = promos.filter((p) => f.some((x) => x.savedPromoIds.includes(p.id))).slice(0, 3);
  return (
    <section className="mx-4 mb-8 overflow-hidden rounded-[var(--radius-card)] bg-ink p-4 text-white">
      <div className="flex items-center gap-3">
        <div className="flex -space-x-2.5">
          {f.slice(0, 4).map((x) => (
            <img key={x.id} src={sized(x.avatar, 64, 64)} className="size-8 rounded-full border-2 border-ink object-cover" alt="" />
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-semibold">Друзья сохраняют</div>
          <div className="text-[12.5px] text-white/60">{f.length} друзей уже в Hostess</div>
        </div>
        <button onClick={() => navigate("/profile")} className="press h-9 rounded-full bg-white px-3.5 text-[13px] font-semibold text-ink">
          Позвать
        </button>
      </div>
      <div className="mt-4 space-y-2">
        {top.map((p) => {
          const who = f.filter((x) => x.savedPromoIds.includes(p.id));
          return (
            <button key={p.id} onClick={(e) => open.promo(p, e.currentTarget)} className="press flex w-full items-center gap-3 rounded-[16px] bg-white/8 p-2 text-left">
              <Img src={p.photo} w={120} h={120} className="size-12 rounded-[12px] object-cover" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold">{p.title}</span>
                <span className="block truncate text-[12.5px] text-white/55">{who.map((x) => x.name).join(", ")} · {venueById[p.venueId].name}</span>
              </span>
              <span className="rounded-[10px] bg-hot px-2 py-1 text-[12px] font-bold">{p.badge}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/* Заведение недели */
function Spotlight({ venueId }: { venueId: string }) {
  const v = venueById[venueId];
  const open = useOpen();
  return (
    <section className="mx-4 mb-8 overflow-hidden rounded-[var(--radius-card)] bg-white shadow-[var(--shadow-soft)]">
      <button onClick={(e) => open.venue(v, e.currentTarget)} className="relative block w-full text-left">
        <div className="grid grid-cols-3 gap-0.5">
          {v.photos.map((ph, i) => (
            <Img key={i} src={ph} w={300} h={360} className={cx("h-[150px] w-full object-cover", i === 0 && "col-span-2 row-span-2 h-[302px]")} />
          ))}
        </div>
        <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[12px] font-semibold">
          <Sparkles className="size-3.5 text-accent" /> Место недели
        </span>
      </button>
      <div className="p-4">
        <div className="flex items-center gap-3">
          <VenueAvatar venue={v} size={42} />
          <div className="min-w-0 flex-1">
            <div className="t-headline">{v.name}</div>
            <div className="t-caption truncate">{v.cuisine} · ★ {v.rating}</div>
          </div>
          <SubscribeButton venue={v} compact />
        </div>
        <p className="mt-3 text-[14.5px] leading-relaxed text-ink-2">«{v.why}»</p>
      </div>
    </section>
  );
}
