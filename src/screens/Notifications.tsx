import { motion } from "motion/react";
import { useEffect } from "react";
import { useNavigate } from "react-router";
import { venueById } from "@/data/venues";
import { emoji3d } from "@/data/meta";
import { BackButton, PageShell } from "@/components/PageShell";
import { VenueAvatar } from "@/components/ui";
import { actions, userStore } from "@/lib/store";
import { cx, timeAgo } from "@/lib/utils";
import { Empty } from "./Saved";

export function Notifications() {
  const list = userStore.use((s) => s.notifications);
  const navigate = useNavigate();
  useEffect(() => {
    const t = setTimeout(actions.readAll, 1200);
    return () => clearTimeout(t);
  }, []);
  return (
    <PageShell>
      <div className="flex items-center gap-3 px-4 pt-safe">
        <BackButton glass={false} />
        <h1 className="t-title">Уведомления</h1>
      </div>
      <div className="mt-5 space-y-1 px-2 pb-10">
        {list.length === 0 && <Empty icon={emoji3d("Bell", "bell")} title="Пока тихо" text="Подпишитесь на места — сообщим о новых акциях" cta="На карту" onCta={() => navigate("/map")} />}
        {list.map((n, i) => {
          const v = n.venueId ? venueById[n.venueId] : undefined;
          return (
            <motion.button
              key={n.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.04 }}
              onClick={() => v && navigate(`/venue/${v.id}`)}
              className={cx("press flex w-full items-start gap-3 rounded-[20px] p-3 text-left", !n.read && "bg-accent-soft/70")}
            >
              {v ? <VenueAvatar venue={v} size={44} ring /> : <span className="ai-orb size-11 shrink-0" />}
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-[15px] font-semibold">{n.title}</span>
                  {!n.read && <span className="size-2 rounded-full bg-accent" />}
                </span>
                <span className="block text-[14px] leading-snug text-ink-2">{n.body}</span>
                <span className="mt-1 block text-[12px] text-ink-3">{timeAgo(n.at)}</span>
              </span>
            </motion.button>
          );
        })}
      </div>
    </PageShell>
  );
}
