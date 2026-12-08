import { motion } from "motion/react";
import { Calendar, Check, CheckCircle2, Clock, MapPin, ShieldCheck, Users } from "lucide-react";
import { useNavigate, useParams } from "react-router";
import { venueById } from "@/data/venues";
import { BackButton, PageShell } from "@/components/PageShell";
import { ICON_STROKE, Img, VenueAvatar, spring, toast } from "@/components/ui";
import { actions, userStore } from "@/lib/store";
import { applyVenueOverride, businessStore } from "@/lib/businessStore";
import { haptic, tenge } from "@/lib/utils";

/**
 * Экран подтверждения брони по ссылке, которую прислал администратор ресторана
 * после общения и внесения предоплаты в WhatsApp.
 */
export function BookingConfirm() {
  const { bookingId = "" } = useParams();
  const navigate = useNavigate();
  const bookings = userStore.use((s) => s.bookings);
  const overrides = businessStore.use((s) => s.overrides);
  const booking = bookings.find((b) => b.id === bookingId);

  if (!booking) {
    return (
      <PageShell>
        <div className="p-5 pt-safe">
          <BackButton />
          <div className="mt-10 rounded-[24px] bg-surface p-6 text-center shadow-[var(--shadow-soft)]">
            <p className="t-title">Бронь не найдена</p>
            <p className="t-caption mt-1.5">Ссылка устарела или была создана в другой сессии.</p>
            <button
              type="button"
              onClick={() => navigate("/")}
              className="press mt-5 h-11 rounded-full bg-ink px-6 text-[13.5px] font-semibold text-white"
            >
              На главную
            </button>
          </div>
        </div>
      </PageShell>
    );
  }

  const rawVenue = venueById[booking.venueId];
  const venue = rawVenue ? applyVenueOverride(rawVenue, overrides) : null;
  if (!venue) return null;

  const isConfirmed = booking.status === "confirmed";

  return (
    <PageShell>
      <div className="px-5 pb-12 pt-safe">
        <div className="flex items-center justify-between pt-1">
          <BackButton glass={false} />
          <span className="t-mono text-[11px] uppercase tracking-[0.14em] text-ink-3">
            Бронь #{booking.id.replace(/[^a-z0-9]/gi, "").slice(-5).toUpperCase()}
          </span>
          <span className="size-10" />
        </div>

        {/* Обложка ресторана */}
        <div className="relative mt-4 overflow-hidden rounded-[28px] bg-ink text-white shadow-[0_24px_50px_-24px_rgb(18_19_22/0.55)]">
          <Img src={venue.photos[0]} w={840} h={520} eager className="h-[200px] w-full object-cover opacity-80" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0d0e11] via-[#0d0e11]/50 to-transparent" />

          <div className="relative -mt-14 p-5">
            <div className="flex items-center gap-3">
              <VenueAvatar venue={venue} size={46} ring />
              <div className="min-w-0">
                <h1 className="truncate text-[22px] font-semibold tracking-[-0.025em] text-white">{venue.name}</h1>
                <div className="mt-0.5 flex items-center gap-1 text-[12.5px] text-white/70">
                  <MapPin className="size-3.5 shrink-0" strokeWidth={ICON_STROKE} />
                  <span className="truncate">{venue.address}</span>
                </div>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2 rounded-[18px] bg-white/10 p-3 backdrop-blur-md">
              <div>
                <div className="flex items-center gap-1 text-[11px] text-white/60">
                  <Calendar className="size-3" /> Дата
                </div>
                <div className="mt-1 text-[14px] font-semibold text-white">{booking.day}</div>
              </div>
              <div>
                <div className="flex items-center gap-1 text-[11px] text-white/60">
                  <Clock className="size-3" /> Время
                </div>
                <div className="mt-1 text-[14px] font-semibold text-white t-num">{booking.time}</div>
              </div>
              <div>
                <div className="flex items-center gap-1 text-[11px] text-white/60">
                  <Users className="size-3" /> Гостей
                </div>
                <div className="mt-1 text-[14px] font-semibold text-white t-num">{booking.guests} чел.</div>
              </div>
            </div>
          </div>
        </div>

        {/* Статус предоплаты и детали */}
        <div className="mt-4 space-y-3 rounded-[24px] bg-surface p-4 shadow-[var(--shadow-soft)]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-[12px] bg-live-soft text-live">
                <ShieldCheck className="size-5" strokeWidth={ICON_STROKE} />
              </span>
              <div>
                <div className="text-[14px] font-semibold text-ink">Предоплата отмечена админом</div>
                <div className="text-[12px] text-ink-3">Оплачено в WhatsApp · зачтётся в счёт</div>
              </div>
            </div>
            <span className="text-[15px] font-semibold text-ink t-num">{tenge(booking.prepaymentAmount)}</span>
          </div>

          <div className="border-t border-line pt-3 text-[13.5px] text-ink-2">
            <div>
              Гость: <b className="font-semibold text-ink">{booking.guestName}</b>
            </div>
            {booking.note && <div className="mt-1 text-ink-3">Пожелание: {booking.note}</div>}
          </div>
        </div>

        {/* Кнопка подтверждения */}
        <div className="mt-5">
          {isConfirmed ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={spring.base}
              className="rounded-[24px] bg-live-soft p-5 text-center"
            >
              <div className="mx-auto grid size-12 place-items-center rounded-full bg-live text-white">
                <CheckCircle2 className="size-6" strokeWidth={2.2} />
              </div>
              <h2 className="mt-3 text-[19px] font-semibold tracking-[-0.02em] text-ink">Бронь подтверждена</h2>
              <p className="mt-1 text-[13px] text-ink-2">
                Столик закреплён за вами, а статус обновился у администратора ресторана и в вашем Кошельке.
              </p>
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => navigate("/saved")}
                  className="press h-11 flex-1 rounded-[15px] bg-ink text-[13.5px] font-semibold text-white"
                >
                  Открыть в Кошельке
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/venue/${venue.id}`)}
                  className="press h-11 flex-1 rounded-[15px] bg-surface text-[13.5px] font-semibold text-ink shadow-[var(--shadow-hairline)]"
                >
                  К ресторану
                </button>
              </div>
            </motion.div>
          ) : (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  haptic(14);
                  actions.confirmBooking(booking.id);
                  toast({
                    title: "Бронь подтверждена",
                    body: `${venue.name} · ${booking.day}, ${booking.time}`,
                    image: venue.photos[0],
                  });
                }}
                className="press flex h-[54px] w-full items-center justify-center gap-2 rounded-[18px] bg-[#800020] text-[15px] font-semibold text-white shadow-[0_16px_32px_-14px_rgb(128_0_32/0.65)]"
              >
                <Check className="size-5" strokeWidth={2.4} />
                <span>Подтвердить бронь</span>
              </button>
              <p className="text-center text-[12px] text-ink-3">
                После подтверждения столик появится в Кошельке, а ресторан увидит ваш статус
              </p>
            </div>
          )}
        </div>
      </div>
    </PageShell>
  );
}
