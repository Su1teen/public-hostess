import { AnimatePresence } from "motion/react";
import { ArrowUpRight, Send, UserPlus } from "lucide-react";
import { useRef, useState } from "react";
import type { Promo } from "@/data/types";
import { venueById } from "@/data/venues";
import { districtById, friends, kindLabel } from "@/data/meta";
import { sized } from "@/data/images";
import { track } from "@/lib/analytics";
import { userStore } from "@/lib/store";
import { compact, cx, distanceKm, haptic, kmLabel, savedVerb, shareLink, tenge } from "@/lib/utils";
import { ICON_STROKE, Img, InviteTray, LiveChip, SaveButton, VenueAvatar, toast, useImpression, useOpen } from "./ui";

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
 * Карточка акции в ленте:
 * — 0ms задержка клика (открывается мгновенно, без ожидания двойного тапа);
 * — никаких дёрганых whileInView-прыжков при скролле;
 * — чистая типографика Clarity City и правильные склонения.
 */
export function PromoCard({ promo }: { promo: Promo }) {
  const v = venueById[promo.venueId];
  const ref = useRef<HTMLElement>(null);
  const open = useOpen();
  const [inviteOpen, setInviteOpen] = useState(false);
  useImpression(ref, v.id, promo.id);
  const savedBy = friends.filter((f) => f.savedPromoIds.includes(promo.id));
  const saved = userStore.use((s) => s.savedPromos.includes(promo.id));

  return (
    <>
      <article ref={ref} className="mb-6 px-4">
        <div className="overflow-hidden rounded-[26px] bg-surface shadow-[var(--shadow-soft)]">
          {/* Шапка заведения */}
          <header className="flex items-center gap-2.5 px-3.5 pb-2.5 pt-3">
            <button
              type="button"
              onClick={() => open.venue(v)}
              className="press flex min-w-0 flex-1 items-center gap-2.5 text-left"
            >
              <VenueAvatar venue={v} size={36} ring />
              <span className="min-w-0">
                <span className="block truncate text-[14.5px] font-semibold leading-tight tracking-[-0.012em]">
                  {v.name}
                </span>
                <span className="block truncate text-[12px] text-ink-3">
                  {districtById[v.districtId].name} · {kmLabel(distanceKm(v.coords))}
                </span>
              </span>
            </button>
            <LiveChip promo={promo} />
          </header>

          {/* Фото акции — мгновенное открытие */}
          <button
            type="button"
            onClick={() => open.promo(promo)}
            className="press relative mx-2.5 block w-[calc(100%-20px)] overflow-hidden rounded-[20px] bg-stone text-left"
          >
            <Img src={promo.photo} w={840} h={900} className="aspect-[4/4.1] w-full object-cover" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/72 via-black/15 to-black/15" />

            <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
              <span className="rounded-full bg-white px-3 py-1.5 text-[15px] font-semibold leading-none tracking-[-0.02em] text-ink shadow-[0_6px_16px_-6px_rgb(0_0_0/0.35)] t-num">
                {promo.badge}
              </span>
              {kindLabel[promo.kind] !== promo.badge && (
                <span className="frost-dark rounded-full px-2.5 py-1 text-[11.5px] font-medium text-white">
                  {kindLabel[promo.kind]}
                </span>
              )}
            </div>

            <div className="absolute inset-x-3.5 bottom-3.5 text-white">
              <h3 className="text-[23px] font-semibold leading-[1.1] tracking-[-0.028em] text-balance">
                {promo.title}
              </h3>
              <p className="mt-1 line-clamp-1 text-[13.5px] text-white/82">{promo.subtitle}</p>
            </div>
          </button>

          {/* Нижняя строка действий и цены */}
          <div className="px-3 pb-3.5 pt-2">
            <div className="flex items-center gap-0.5">
              <SaveButton promo={promo} />
              <button
                type="button"
                onClick={() => {
                  haptic(6);
                  setInviteOpen(true);
                }}
                aria-label="Позвать друга"
                className="press grid size-10 place-items-center rounded-full text-ink hover:bg-stone/70"
              >
                <UserPlus className="size-[19px]" strokeWidth={ICON_STROKE} />
              </button>
              <button
                type="button"
                onClick={() => sharePromo(promo)}
                aria-label="Поделиться"
                className="press grid size-10 place-items-center rounded-full text-ink hover:bg-stone/70"
              >
                <Send className="size-[18px]" strokeWidth={ICON_STROKE} />
              </button>
              <div className="ml-auto flex items-baseline gap-1.5 pr-1">
                {promo.oldPrice && (
                  <span className="text-[12.5px] text-ink-3 line-through t-num">{tenge(promo.oldPrice)}</span>
                )}
                <span className="text-[16px] font-semibold tracking-[-0.015em] t-num">
                  {tenge(promo.pricePerPerson)}
                </span>
              </div>
            </div>

            <div className="mt-1.5 flex items-center gap-2 px-1">
              {savedBy.length > 0 ? (
                <span className="flex min-w-0 flex-1 items-center gap-2 text-[12.5px] text-ink-2">
                  <span className="flex -space-x-2">
                    {savedBy.slice(0, 3).map((f) => (
                      <img
                        key={f.id}
                        src={sized(f.avatar, 48, 48)}
                        className="size-5 rounded-full border-[1.5px] border-white object-cover"
                        alt=""
                      />
                    ))}
                  </span>
                  <span className="truncate">
                    {savedBy[0].name}
                    {savedBy.length > 1 ? ` и ещё ${savedBy.length - 1}` : ""}{" "}
                    {savedVerb(savedBy[0].gender, savedBy.length)}
                  </span>
                </span>
              ) : (
                <span className="flex-1 truncate text-[12.5px] text-ink-3">
                  {compact(promo.saves + (saved ? 1 : 0))} сохранений · {promo.schedule}
                </span>
              )}

              <button
                type="button"
                onClick={() => open.promo(promo)}
                className="press flex h-9 shrink-0 items-center rounded-full bg-stone px-3.5 text-[13px] font-semibold text-ink"
              >
                Подробнее
              </button>
              <button
                type="button"
                onClick={() => openOutbound(promo)}
                aria-label={promo.cta.label}
                className="press grid size-9 shrink-0 place-items-center rounded-full bg-ink text-white"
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

/** Плитка для бесконечной сетки рекомендаций (без whileInView-скачков). */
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
      className="press mb-3.5 block w-full cursor-pointer break-inside-avoid text-left"
    >
      <div className="relative overflow-hidden rounded-[20px] bg-stone shadow-[var(--shadow-hairline)]">
        <Img
          src={promo.photo}
          w={420}
          h={tall ? 560 : 420}
          className={cx("w-full object-cover", tall ? "aspect-[3/4]" : "aspect-square")}
        />
        <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2.5 py-1 text-[12px] font-semibold leading-none text-ink shadow-sm t-num">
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
