import { CalendarCheck2, ChevronRight, Package, Ticket } from "lucide-react";
import { useNavigate } from "react-router";
import { cityEvents, dropById } from "@/data/experiences";
import { venueById } from "@/data/venues";
import { userStore, type BookingStatus } from "@/lib/store";
import { cx, haptic } from "@/lib/utils";
import { Img } from "./ui";

const STATUS: Record<BookingStatus, { label: string; pill: string }> = {
  confirmed: { label: "Подтверждена", pill: "bg-live-soft text-live" },
  link_sent: { label: "Подтвердите", pill: "bg-[#800020] text-white" },
  whatsapp_sent: { label: "Ждёт оплаты", pill: "bg-paper text-ink-2" },
  declined: { label: "Отменена", pill: "bg-stone text-ink-3" },
};
const ORDER: Record<BookingStatus, number> = { link_sent: 0, confirmed: 1, whatsapp_sent: 2, declined: 3 };

/**
 * Все брони и резервы гостя одним списком: столики (WhatsApp → подтверждение),
 * вечерние боксы (QR на выдаче) и билеты афиши.
 */
export function ReservationsList({
  limit,
  includeDeclined = false,
  onOpenDrop,
}: {
  limit?: number;
  includeDeclined?: boolean;
  onOpenDrop?: (dropId: string) => void;
}) {
  const s = userStore.use();
  const navigate = useNavigate();

  type Item = { key: string; order: number; node: React.ReactNode };
  const items: Item[] = [];

  s.bookings
    .filter((b) => includeDeclined || b.status !== "declined")
    .forEach((b) => {
      const v = venueById[b.venueId];
      if (!v) return;
      const st = STATUS[b.status];
      items.push({
        key: b.id,
        order: ORDER[b.status],
        node: (
          <Row
            photo={v.photos[0]}
            kicker={
              <>
                <CalendarCheck2 className="size-3" /> Столик
              </>
            }
            title={v.name}
            sub={`${b.day}, ${b.time} · ${b.guests} чел.`}
            pill={<span className={cx("rounded-full px-2.5 py-1 text-[11px] font-semibold", st.pill)}>{st.label}</span>}
            onClick={() =>
              navigate(b.status === "confirmed" || b.status === "link_sent" ? `/booking/confirm/${b.id}` : `/venue/${v.id}?book=1`)
            }
          />
        ),
      });
    });

  s.reservedDrops.forEach((r) => {
    const d = dropById[r.dropId];
    if (!d) return;
    items.push({
      key: r.dropId,
      order: 1,
      node: (
        <Row
          photo={d.photo}
          kicker={
            <>
              <Package className="size-3" /> Бокс · {venueById[d.venueId]?.name}
            </>
          }
          title={d.title}
          sub={d.pickupWindow}
          pill={<span className="rounded-full bg-ink px-2.5 py-1 text-[11px] font-semibold text-white">QR</span>}
          onClick={() => onOpenDrop?.(d.id)}
        />
      ),
    });
  });

  s.bookedEvents.forEach((b) => {
    const ev = cityEvents.find((e) => e.id === b.eventId);
    if (!ev) return;
    items.push({
      key: b.eventId,
      order: 1,
      node: (
        <Row
          photo={ev.photo}
          kicker={
            <>
              <Ticket className="size-3" /> Афиша
            </>
          }
          title={ev.title}
          sub={`${ev.dayLabel}, ${ev.time} · ${b.guests} чел.`}
          pill={<span className="rounded-full bg-live-soft px-2.5 py-1 text-[11px] font-semibold text-live">Билет</span>}
          onClick={() => navigate("/saved")}
        />
      ),
    });
  });

  const sorted = items.sort((a, b) => a.order - b.order);
  const shown = limit ? sorted.slice(0, limit) : sorted;

  if (shown.length === 0)
    return (
      <div className="rounded-[22px] bg-surface p-4 text-center text-[13px] text-ink-3 shadow-[var(--shadow-hairline)]">
        Пока нет броней. Забронируйте столик на странице ресторана — всё появится здесь.
      </div>
    );

  return (
    <div className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface shadow-[var(--shadow-hairline)]">
      {shown.map((i) => (
        <div key={i.key}>{i.node}</div>
      ))}
    </div>
  );
}

export function useReservationsCount() {
  return userStore.use(
    (s) => s.bookings.filter((b) => b.status !== "declined").length + s.reservedDrops.length + s.bookedEvents.length,
  );
}

function Row({
  photo,
  kicker,
  title,
  sub,
  pill,
  onClick,
}: {
  photo: string;
  kicker: React.ReactNode;
  title: string;
  sub: string;
  pill: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        haptic(6);
        onClick();
      }}
      className="press flex w-full items-center gap-3 p-3 text-left"
    >
      <Img src={photo} w={112} h={112} className="size-12 shrink-0 rounded-[13px] object-cover" />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 text-[11px] font-semibold text-ink-3">{kicker}</span>
        <span className="block truncate text-[14.5px] font-semibold text-ink">{title}</span>
        <span className="block truncate text-[12px] text-ink-3 t-num">{sub}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1">
        {pill}
        <ChevronRight className="size-4 text-ink-3" strokeWidth={2} />
      </span>
    </button>
  );
}
