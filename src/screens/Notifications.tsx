import { Bell } from "lucide-react";
import { useEffect } from "react";
import { useNavigate } from "react-router";
import { venueById } from "@/data/venues";
import { BackButton, PageShell } from "@/components/PageShell";
import { AiMark, ICON_STROKE, VenueAvatar } from "@/components/ui";
import { actions, userStore } from "@/lib/store";
import { cx, timeAgo } from "@/lib/utils";
import { Empty } from "./Saved";

export function Notifications() {
  const list = userStore.use((s) => s.notifications);
  const navigate = useNavigate();

  useEffect(() => {
    const t = setTimeout(actions.readAll, 1000);
    return () => clearTimeout(t);
  }, []);

  return (
    <PageShell>
      <div className="flex items-center gap-3 px-4 pt-safe">
        <BackButton glass={false} />
        <h1 className="t-title">Уведомления</h1>
      </div>

      <div className="mt-5 space-y-2 px-4 pb-10">
        {list.length === 0 && (
          <Empty
            icon={<Bell className="size-6" strokeWidth={ICON_STROKE} />}
            title="Пока тихо"
            text="Подпишитесь на любимые места — сообщим, как только появится новая акция"
            cta="Открыть карту"
            onCta={() => navigate("/map")}
          />
        )}
        {list.map((n) => {
          const v = n.venueId ? venueById[n.venueId] : undefined;
          return (
            <button
              key={n.id}
              type="button"
              onClick={() => {
                if (n.bookingId) navigate(`/booking/confirm/${n.bookingId}`);
                else if (n.promoId) navigate(`/promo/${n.promoId}`);
                else if (v) navigate(`/venue/${v.id}`);
              }}
              className={cx(
                "press flex w-full items-start gap-3 rounded-[20px] p-3.5 text-left shadow-[var(--shadow-hairline)]",
                !n.read ? "bg-accent-soft/75" : "bg-surface",
              )}
            >
              {v ? (
                <VenueAvatar venue={v} size={42} ring />
              ) : (
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-white">
                  <AiMark size={18} tone="dark" />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-[14.5px] font-semibold tracking-[-0.01em]">{n.title}</span>
                  {!n.read && <span className="size-2 shrink-0 rounded-full bg-accent" />}
                </span>
                <span className="mt-0.5 block text-[13.5px] leading-snug text-ink-2">{n.body}</span>
                <span className="mt-1 block text-[11.5px] text-ink-3">{timeAgo(n.at)}</span>
              </span>
            </button>
          );
        })}
      </div>
    </PageShell>
  );
}
