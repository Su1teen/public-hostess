import { AnimatePresence } from "motion/react";
import { ArrowUpRight, UserPlus } from "lucide-react";
import { useRef, useState } from "react";
import type { Promo } from "@/data/types";
import { venueById } from "@/data/venues";
import { districtById, friends } from "@/data/meta";
import { sized } from "@/data/images";
import { track } from "@/lib/analytics";
import { cx, distanceKm, haptic, kmLabel, savedVerb, shareLink, tenge } from "@/lib/utils";
import { ICON_STROKE, Img, InviteTray, SaveButton, VenueAvatar, toast, useOpen, useImpression } from "./ui";

export function openOutbound(p: Promo) {
  haptic(8);
  track("outbound_click", p.venueId, { promoId: p.id });
  window.open(p.cta.url, "_blank", "noopener,noreferrer");
}

export async function sharePromo(p: Promo) {
  haptic(6);
  const v = venueById[p.venueId];
  track("share", p.venueId, { promoId: p.id });
  const r = await shareLink(`${p.title} — ${v.name}`, `${p.badge}: ${p.title} в ${v.name}`, `${location.origin}/promo/${p.id}`);
  if (r === "copied") toast({ title: "Ссылка скопирована" });
}

/**
 * Галерейная карточка акции (v3 — Impeccable Distill × Editorial Poetry):
 * — без вложенных белых коробок и двухэтажных панелей иконок;
 * — ровно 2 сигнала поверх фото (скидка + закладка);
 * — спокойная типографика прямо на тёплом алебастре, 100% действий сохранено.
 */
export function PromoCard({ promo }: { promo: Promo }) {
  const v = venueById[promo.venueId];
  const ref = useRef<HTMLElement>(null);
  const open = useOpen();
  const [inviteOpen, setInviteOpen] = useState(false);
  useImpression(ref, v.id, promo.id);
  const savedBy = friends.filter((f) => f.savedPromoIds.includes(promo.id));

  return (
    <>
      <article ref={ref} className="mb-9 px-5">
        {/* Чистое полноширинное фото без вложенной рамки */}
        <div className="relative overflow-hidden rounded-[24px] bg-stone shadow-[0_14px_32px_-20px_rgb(18_19_22/0.28)]">
          <button
            type="button"
            onClick={() => open.promo(promo)}
            className="press block w-full text-left"
          >
            <Img src={promo.photo} w={840} h={760} className="aspect-[4/3.55] w-full object-cover" />
          </button>

          {/* Максимум 2 сигнала поверх фото: скидка и сохранение */}
          <span className="pointer-events-none absolute left-3.5 top-3.5 rounded-full bg-white/95 px-3 py-1.5 text-[14px] font-semibold leading-none tracking-[-0.02em] text-ink shadow-sm t-num">
            {promo.badge}
          </span>
          <div className="absolute right-2.5 top-2.5">
            <SaveButton promo={promo} variant="glass" />
          </div>
        </div>

        {/* Спокойная редакционная подпись под фото */}
        <div className="mt-3.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => open.venue(v)}
              className="press flex min-w-0 items-center gap-2 text-left"
            >
              <VenueAvatar venue={v} size={22} />
              <span className="truncate text-[13px] font-medium text-ink-2">
                {v.name} · {districtById[v.districtId].name} · {kmLabel(distanceKm(v.coords))}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => open.promo(promo)}
            className="press mt-1.5 block w-full text-left"
          >
            <h3 className="text-[20px] font-semibold leading-[1.18] tracking-[-0.024em] text-ink text-balance">
              {promo.title}
            </h3>
            <p className="mt-1 line-clamp-1 text-[13.5px] text-ink-2">{promo.subtitle}</p>
          </button>

          {/* Одна спокойная строка: цена + друзья/расписание + действия */}
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
            <div className="min-w-0">
              <div className="flex items-baseline gap-1.5">
                <span className="text-[16.5px] font-semibold tracking-[-0.018em] text-ink t-num">
                  {tenge(promo.pricePerPerson)}
                </span>
                {promo.oldPrice && (
                  <span className="text-[12.5px] text-ink-3 line-through t-num">{tenge(promo.oldPrice)}</span>
                )}
              </div>
              {savedBy.length > 0 ? (
                <div className="mt-1 flex items-center gap-1.5 text-[12px] text-ink-3">
                  <img
                    src={sized(savedBy[0].avatar, 40, 40)}
                    className="size-4 rounded-full object-cover"
                    alt=""
                  />
                  <span className="truncate">
                    {savedBy[0].name} {savedVerb(savedBy[0].gender, 1)}
                  </span>
                </div>
              ) : (
                <div className="mt-0.5 truncate text-[12px] text-ink-3">{promo.schedule}</div>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  haptic(6);
                  setInviteOpen(true);
                }}
                aria-label="Позвать друга"
                className="press grid size-9 place-items-center rounded-full bg-paper text-ink-2 hover:text-ink"
              >
                <UserPlus className="size-[17px]" strokeWidth={ICON_STROKE} />
              </button>
              <button
                type="button"
                onClick={() => open.promo(promo)}
                className="press flex h-9 items-center rounded-full bg-ink px-4 text-[13px] font-semibold text-white"
              >
                Открыть
              </button>
              <button
                type="button"
                onClick={() => openOutbound(promo)}
                aria-label={promo.cta.label}
                className="press grid size-9 place-items-center rounded-full bg-paper text-ink"
              >
                <ArrowUpRight className="size-4" strokeWidth={2} />
              </button>
            </div>
          </div>
        </div>
      </article>

      <AnimatePresence>
        {inviteOpen && <InviteTray promo={promo} onClose={() => setInviteOpen(false)} />}
      </AnimatePresence>
    </>
  );
}

/** Плитка для бесконечной сетки рекомендаций. */
export function PromoTile({ promo, tall = false }: { promo: Promo; tall?: boolean }) {
  const v = venueById[promo.venueId];
  const ref = useRef<HTMLDivElement>(null);
  const open = useOpen();
  useImpression(ref, v.id, promo.id);

  return (
    <div
      ref={ref}
      role="button"
      tabIndex={0}
      onClick={() => open.promo(promo)}
      onKeyDown={(e) => e.key === "Enter" && open.promo(promo)}
      className="press mb-4 block w-full cursor-pointer break-inside-avoid text-left"
    >
      <div className="relative overflow-hidden rounded-[20px] bg-stone shadow-[var(--shadow-hairline)]">
        <Img
          src={promo.photo}
          w={420}
          h={tall ? 560 : 420}
          className={cx("w-full object-cover", tall ? "aspect-[3/4]" : "aspect-square")}
        />
        <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-1 text-[12px] font-semibold leading-none text-ink shadow-sm t-num">
          {promo.badge}
        </span>
        <div className="absolute right-1.5 top-1.5" onClick={(e) => e.stopPropagation()}>
          <SaveButton promo={promo} variant="glass" />
        </div>
      </div>
      <div className="px-0.5 pt-2">
        <div className="line-clamp-2 text-[13.5px] font-semibold leading-snug tracking-[-0.01em]">
          {promo.title}
        </div>
        <div className="mt-1 flex items-center justify-between gap-1.5 text-[12px] text-ink-3">
          <span className="flex min-w-0 items-center gap-1.5">
            <VenueAvatar venue={v} size={16} />
            <span className="truncate">{v.name}</span>
          </span>
          <span className="shrink-0 font-medium text-ink-2 t-num">{tenge(promo.pricePerPerson)}</span>
        </div>
      </div>
    </div>
  );
}
