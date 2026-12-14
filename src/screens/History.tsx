import { motion } from "motion/react";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { dropById } from "@/data/experiences";
import type { EveningDrop } from "@/data/types";
import { BackButton, PageShell } from "@/components/PageShell";
import { SavingsChart } from "@/components/SavingsChart";
import { ReservationsList } from "@/components/Reservations";
import { FollowingList } from "@/components/FollowingSheet";
import { DropSheet } from "@/components/EveningDrops";
import { spring } from "@/components/ui";
import { buildTaste, describeTaste } from "@/lib/reco";
import { userStore } from "@/lib/store";
import { cx, haptic } from "@/lib/utils";

type Tab = "savings" | "bookings" | "following";
const TABS: { id: Tab; label: string }[] = [
  { id: "savings", label: "Экономия" },
  { id: "bookings", label: "Брони" },
  { id: "following", label: "Подписки" },
];

/**
 * «История» из профиля: всё подробное, что не должно засорять аккаунт —
 * график экономии и покупки, брони и резервы, список подписок и профиль вкуса.
 */
export function History() {
  const [params] = useSearchParams();
  const initial = params.get("tab");
  const [tab, setTab] = useState<Tab>(initial === "bookings" || initial === "following" ? initial : "savings");
  const [drop, setDrop] = useState<EveningDrop | null>(null);
  const liked = userStore.use((s) => s.savedPromos);
  const subs = userStore.use((s) => s.subscriptions);
  const taste = describeTaste(buildTaste(liked, subs));

  return (
    <PageShell>
      <div className="flex items-center gap-3 px-4 pt-safe">
        <BackButton glass={false} />
        <h1 className="t-title">История</h1>
      </div>

      <div className="sticky top-0 z-10 bg-canvas/90 px-4 py-3 backdrop-blur-md">
        <div className="flex rounded-[16px] bg-stone/90 p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                haptic(5);
                setTab(t.id);
              }}
              className={cx(
                "relative flex-1 rounded-[12px] py-2 text-[13px] font-semibold transition-colors",
                tab === t.id ? "text-ink" : "text-ink-3",
              )}
            >
              {tab === t.id && (
                <motion.span
                  layoutId="history-seg"
                  transition={spring.base}
                  className="absolute inset-0 rounded-[12px] bg-surface shadow-[var(--shadow-soft)]"
                />
              )}
              <span className="relative">
                {t.label}
                {t.id === "following" && <span className="ml-1 text-ink-3 t-num">{subs.length}</span>}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 pb-12 pt-1">
        {tab === "savings" && (
          <div className="space-y-4">
            <SavingsChart />
            <div className="rounded-[22px] bg-surface p-4 shadow-[var(--shadow-hairline)]">
              <div className="text-[12.5px] font-semibold text-ink-3">Ваш вкус · по лайкам и подпискам</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {taste.topCats.map((c) => (
                  <span key={c} className="rounded-full bg-paper px-2.5 py-1 text-[12px] font-semibold text-ink">
                    {c}
                  </span>
                ))}
                {taste.band && (
                  <span className="rounded-full bg-[#f9ebef] px-2.5 py-1 text-[12px] font-semibold text-[#800020]">
                    {taste.band}
                  </span>
                )}
              </div>
              <p className="mt-2 text-[11.5px] leading-snug text-ink-3">
                По этим данным лента подбирает акции: места из подписок — выше и чаще, остальное — под ваш чек и интересы.
              </p>
            </div>
          </div>
        )}

        {tab === "bookings" && (
          <ReservationsList includeDeclined onOpenDrop={(id) => dropById[id] && setDrop(dropById[id])} />
        )}

        {tab === "following" && <FollowingList />}
      </div>

      <DropSheet drop={drop} onClose={() => setDrop(null)} />
    </PageShell>
  );
}
