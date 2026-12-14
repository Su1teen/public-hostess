import { AnimatePresence, motion } from "motion/react";
import { Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { venueById, venues } from "@/data/venues";
import { buildTaste } from "@/lib/reco";
import { liveFollowersCount, userStore } from "@/lib/store";
import { compact, cx, haptic } from "@/lib/utils";
import { AppPortal, FollowBell, SubscribeButton, VenueAvatar, spring, useOpen } from "./ui";

/**
 * Список подписок как в Instagram («Подписки»): поиск, кнопка «Подписки ✓ / Подписаться»
 * и колокольчик пушей у каждого места; ниже — «Рекомендуем» по вашим лайкам.
 */
export function FollowingSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const subs = userStore.use((s) => s.subscriptions);
  const liked = userStore.use((s) => s.savedPromos);
  const followedAt = userStore.use((s) => s.followedAt);
  const [q, setQ] = useState("");
  const nav = useOpen();
  // Список фиксируется при открытии, чтобы отписка не «прыгала» строкой (как в Instagram)
  const [snapshot, setSnapshot] = useState<string[]>([]);
  const [wasOpen, setWasOpen] = useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setSnapshot([...subs].sort((a, b) => (followedAt[b] ?? 0) - (followedAt[a] ?? 0)));
  }

  const list = snapshot
    .map((id) => venueById[id])
    .filter(Boolean)
    .filter((v) => !q || v.name.toLowerCase().includes(q.toLowerCase()));

  const suggestions = useMemo(() => {
    const taste = buildTaste(liked, subs);
    const total = Object.values(taste.catWeight).reduce((a, b) => a + (b ?? 0), 0) || 1;
    return venues
      .filter((v) => !snapshot.includes(v.id))
      .map((v) => ({ v, s: (taste.venueLikes[v.id] ?? 0) * 2 + ((taste.catWeight[v.category] ?? 0) / total) * 2 + Math.log10(v.followers + 10) / 3 }))
      .sort((a, b) => b.s - a.s)
      .slice(0, 5)
      .map((x) => x.v);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot, liked]);

  const go = (id: string) => {
    onClose();
    nav.venue(venueById[id]);
  };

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
              onClick={(e) => e.stopPropagation()}
              className="no-scrollbar max-h-[88%] w-full overflow-y-auto rounded-t-[30px] bg-canvas shadow-[0_-20px_50px_-16px_rgb(18_19_22/0.4)]"
              style={{ paddingBottom: "calc(var(--sab) + 18px)" }}
            >
              <div className="sticky top-0 z-10 bg-canvas/92 px-5 pb-3 pt-2.5 backdrop-blur-md">
                <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-stone-2" />
                <div className="flex items-center justify-between">
                  <h2 className="t-title">
                    Подписки <span className="text-ink-3 t-num">{subs.length}</span>
                  </h2>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Закрыть"
                    className="press grid size-8 place-items-center rounded-full bg-stone text-ink"
                  >
                    <X className="size-4" strokeWidth={2} />
                  </button>
                </div>
                <label className="mt-3 flex h-10 items-center gap-2 rounded-[13px] bg-stone px-3">
                  <Search className="size-4 text-ink-3" strokeWidth={2} />
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Поиск по подпискам"
                    className="h-full flex-1 bg-transparent text-[14px] outline-none placeholder:text-ink-3"
                  />
                </label>
              </div>

              <div className="px-5">
                {list.length === 0 && (
                  <p className="py-6 text-center text-[13px] text-ink-3">
                    {snapshot.length ? "Ничего не нашлось" : "Вы пока ни на кого не подписаны — начните с рекомендаций ниже"}
                  </p>
                )}
                <div className="divide-y divide-line">
                  {list.map((v) => (
                    <Row key={v.id} id={v.id} onOpen={go} subs={subs} />
                  ))}
                </div>

                {suggestions.length > 0 && !q && (
                  <>
                    <div className="mb-1 mt-5 flex items-baseline justify-between">
                      <h3 className="text-[14px] font-semibold">Рекомендуем</h3>
                      <span className="text-[11.5px] text-ink-3">по вашим лайкам</span>
                    </div>
                    <div className="divide-y divide-line">
                      {suggestions.map((v) => (
                        <Row key={v.id} id={v.id} onOpen={go} subs={subs} suggestion />
                      ))}
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppPortal>
  );
}

function Row({ id, onOpen, subs, suggestion }: { id: string; onOpen: (id: string) => void; subs: string[]; suggestion?: boolean }) {
  const v = venueById[id];
  const on = subs.includes(id);
  return (
    <motion.div layout transition={spring.snappy} className="flex items-center gap-3 py-2.5">
      <button
        type="button"
        onClick={() => {
          haptic(5);
          onOpen(id);
        }}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <VenueAvatar venue={v} size={44} ring />
        <span className="min-w-0">
          <span className="block truncate text-[14.5px] font-semibold">{v.name}</span>
          <span className={cx("block truncate text-[12px] t-num", "text-ink-3")}>
            {compact(liveFollowersCount(v, subs))} подписчиков · {suggestion ? v.cuisine : on ? "пуши о новых акциях" : "подписка отменена"}
          </span>
        </span>
      </button>
      {on && !suggestion && <FollowBell venue={v} className="size-8 rounded-full" />}
      <SubscribeButton venue={v} variant="compact" />
    </motion.div>
  );
}

/** Встраиваемый список подписок (для экрана «История»): те же строки, что и в шторке. */
export function FollowingList() {
  const subs = userStore.use((s) => s.subscriptions);
  const followedAt = userStore.use((s) => s.followedAt);
  const liked = userStore.use((s) => s.savedPromos);
  const nav = useOpen();
  // Порядок фиксируется на время просмотра, чтобы отписанная строка не «прыгала»
  const [order] = useState(() => [...subs].sort((a, b) => (followedAt[b] ?? 0) - (followedAt[a] ?? 0)));
  const ids = [...order, ...subs.filter((id) => !order.includes(id))];
  const suggestions = useMemo(() => {
    const taste = buildTaste(liked, subs);
    const total = Object.values(taste.catWeight).reduce((a, b) => a + (b ?? 0), 0) || 1;
    return venues
      .filter((v) => !ids.includes(v.id))
      .map((v) => ({ v, s: (taste.venueLikes[v.id] ?? 0) * 2 + ((taste.catWeight[v.category] ?? 0) / total) * 2 + Math.log10(v.followers + 10) / 3 }))
      .sort((a, b) => b.s - a.s)
      .slice(0, 5)
      .map((x) => x.v);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liked]);
  const go = (id: string) => nav.venue(venueById[id]);
  return (
    <div>
      {ids.length === 0 && <p className="py-4 text-center text-[13px] text-ink-3">Вы пока ни на кого не подписаны</p>}
      <div className="divide-y divide-line rounded-[22px] bg-surface px-3.5 shadow-[var(--shadow-hairline)]">
        {ids.map((id) => venueById[id] && <Row key={id} id={id} onOpen={go} subs={subs} />)}
      </div>
      {suggestions.length > 0 && (
        <>
          <div className="mb-2 mt-6 flex items-baseline justify-between">
            <h3 className="t-headline">Рекомендуем подписаться</h3>
            <span className="text-[11.5px] text-ink-3">по вашим лайкам</span>
          </div>
          <div className="divide-y divide-line rounded-[22px] bg-surface px-3.5 shadow-[var(--shadow-hairline)]">
            {suggestions.map((v) => (
              <Row key={v.id} id={v.id} onOpen={go} subs={subs} suggestion />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
