import { useRef } from "react";
import type { Promo } from "@/data/types";
import { venueById } from "@/data/venues";
import { districtById, friends } from "@/data/meta";
import { sized } from "@/data/images";
import { track } from "@/lib/analytics";
import { cx, distanceKm, haptic, kmLabel, savedVerb, shareLink, tenge, typograph } from "@/lib/utils";
import { Img, SaveButton, VenueAvatar, toast, useOpen, useImpression } from "./ui";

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
 * Галерейная карточка акции (v5):
 * — иконка + название заведения поверх фото внизу слева (единый стиль со значком скидки и закладкой);
 * — для ОДЕЖДЫ: без заголовка и подзаголовка — только чистая крупная цена (+18%) и кнопка «Подробнее»;
 * — для остальных разделов: только заголовок без подзаголовка + укрупнённый блок цены (+18%).
 */
export function PromoCard({ promo }: { promo: Promo }) {
  const v = venueById[promo.venueId];
  const ref = useRef<HTMLElement>(null);
  const open = useOpen();
  useImpression(ref, v.id, promo.id);
  const savedBy = friends.filter((f) => f.savedPromoIds.includes(promo.id));
  const isClothes = v.category === "clothes";

  return (
    <article ref={ref} className="mb-8 px-5">
      <div className="relative overflow-hidden rounded-[24px] bg-stone shadow-[0_14px_32px_-20px_rgb(18_19_22/0.28)]">
        <button
          type="button"
          onClick={() => open.promo(promo)}
          className="press block w-full text-left"
        >
          <Img src={promo.photo} w={840} h={760} className="aspect-[4/3.45] w-full object-cover" />
        </button>

        {/* Мягкий нижний градиент под плашкой заведения */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />

        <span className="pointer-events-none absolute left-3.5 top-3.5 rounded-full bg-white/95 px-3 py-1.5 text-[14px] font-semibold leading-none tracking-[-0.02em] text-ink shadow-sm t-num">
          {promo.badge}
        </span>
        <div className="absolute right-2.5 top-2.5">
          <SaveButton promo={promo} variant="glass" />
        </div>

        {/* Бренд / заведение поверх фото внизу слева */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            open.venue(v);
          }}
          className="press frost-dark absolute bottom-3 left-3 flex max-w-[calc(100%-24px)] items-center gap-2 rounded-full py-1 pl-1 pr-3 text-left"
        >
          <VenueAvatar venue={v} size={24} />
          <span className="min-w-0 truncate text-[12.5px] font-semibold leading-tight text-white">
            {v.name}
            {!isClothes && (
              <span className="font-normal text-white/75">
                {" "}· {districtById[v.districtId].name} · {kmLabel(distanceKm(v.coords))}
              </span>
            )}
          </span>
        </button>
      </div>

      <div className="mt-3">
        {!isClothes && (
          <button
            type="button"
            onClick={() => open.promo(promo)}
            className="press mb-2.5 block w-full text-left"
          >
            <h3 className="text-[19px] font-semibold leading-[1.2] tracking-[-0.022em] text-ink text-balance">
              {typograph(promo.title)}
            </h3>
          </button>
        )}

        <div
          className={cx(
            "flex items-center justify-between gap-3",
            !isClothes && "border-t border-line pt-3",
          )}
        >
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="text-[20px] font-semibold leading-none tracking-[-0.024em] text-ink t-num">
                {tenge(promo.pricePerPerson)}
              </span>
              {promo.oldPrice && (
                <span className="text-[14px] text-ink-3 line-through t-num">{tenge(promo.oldPrice)}</span>
              )}
            </div>
            {!isClothes &&
              (savedBy.length > 0 ? (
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
                <div className="mt-1 truncate text-[12.5px] text-ink-3">{promo.schedule}</div>
              ))}
          </div>

          <button
            type="button"
            onClick={() => open.promo(promo)}
            className="press flex h-10 shrink-0 items-center rounded-full bg-ink px-4.5 text-[13.5px] font-semibold text-white"
          >
            Подробнее
          </button>
        </div>
      </div>
    </article>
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
        <div className="line-clamp-2 text-[13.5px] font-semibold leading-snug tracking-[-0.01em] text-pretty">
          {typograph(promo.title)}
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
