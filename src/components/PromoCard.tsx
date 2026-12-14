import { AnimatePresence, motion } from "motion/react";
import { ChevronRight, Heart } from "lucide-react";
import { categoryById } from "@/data/meta";
import { useRef, useState } from "react";
import type { Promo } from "@/data/types";
import { venueById } from "@/data/venues";
import { track } from "@/lib/analytics";
import { isFreshPromo } from "@/lib/reco";
import { userStore } from "@/lib/store";
import { cx, distanceKm, haptic, kmLabel, shareLink, tenge, typograph } from "@/lib/utils";
import { Img, SaveButton, SubscribeButton, VenueAvatar, likePromo, toast, useOpen, useImpression } from "./ui";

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
 * Ультра-чистая карточка акции в ленте:
 * — сразу считывается выгода (крупный бейдж скидки), где (логотип + бренд на фото) и что/сколько;
 * — никакого шума про часы работы, расстояния и лишних подзаголовков — всё это внутри страницы акции.
 */
export function PromoCard({ promo }: { promo: Promo }) {
  const v = venueById[promo.venueId];
  const ref = useRef<HTMLElement>(null);
  const open = useOpen();
  const isLiked = userStore.use((s) => s.savedPromos.includes(promo.id));
  const isFollowing = userStore.use((s) => s.subscriptions.includes(v.id));
  useImpression(ref, v.id, promo.id);
  const isClothes = v.category === "clothes";
  const [burst, setBurst] = useState(0);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Один тап — открыть акцию, двойной тап по фото — лайк (как в Instagram)
  const onPhotoTap = () => {
    if (tapTimer.current) {
      clearTimeout(tapTimer.current);
      tapTimer.current = null;
      setBurst((b) => b + 1);
      if (!isLiked) likePromo(promo, true);
      return;
    }
    tapTimer.current = setTimeout(() => {
      tapTimer.current = null;
      open.promo(promo);
    }, 240);
  };

  return (
    <article ref={ref} className="mb-7 px-5">
      {/* Шапка поста как в Instagram: кто публикует → тап открывает заведение, справа — подписка */}
      <div className="mb-2.5 flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => open.venue(v)}
          className="press flex min-w-0 flex-1 items-center gap-2.5 text-left"
          aria-label={`Открыть ${v.name}`}
        >
          <span
            className="grid shrink-0 place-items-center rounded-full p-[1.5px]"
            style={{ background: isFollowing ? "linear-gradient(135deg,#800020,#c81d4e 60%,#e5b95c)" : "rgb(18 19 22 / 0.1)" }}
          >
            <span className="grid place-items-center rounded-full border-[1.5px] border-canvas bg-white">
              <VenueAvatar venue={v} size={34} />
            </span>
          </span>
          <span className="min-w-0">
            <span className="flex items-center gap-1">
              <span className="truncate text-[14.5px] font-semibold leading-tight tracking-[-0.015em] text-ink">{v.name}</span>
              <ChevronRight className="size-3.5 shrink-0 text-ink-3" strokeWidth={2.2} />
            </span>
            <span className="block truncate text-[12px] leading-tight text-ink-3 t-num">
              {categoryById[v.category].label} · ★ {v.rating} · {kmLabel(distanceKm(v.coords))}
            </span>
          </span>
        </button>
        <SubscribeButton venue={v} variant="compact" />
      </div>

      <div className="relative overflow-hidden rounded-[24px] bg-stone shadow-[0_14px_32px_-20px_rgb(18_19_22/0.26)]">
        <button type="button" onClick={onPhotoTap} className="press block w-full text-left">
          <Img src={promo.photo} w={840} h={720} className="aspect-[4/3.35] w-full object-cover" />
        </button>

        <AnimatePresence>
          {burst > 0 && (
            <motion.span
              key={burst}
              aria-hidden
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: [0.3, 1.15, 1], opacity: [0, 1, 1] }}
              exit={{ scale: 1.3, opacity: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              onAnimationComplete={() => setTimeout(() => setBurst(0), 380)}
              className="pointer-events-none absolute inset-0 grid place-items-center"
            >
              <Heart className="size-24 fill-white text-white drop-shadow-[0_8px_24px_rgb(0_0_0/0.35)]" strokeWidth={0} />
            </motion.span>
          )}
        </AnimatePresence>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />

        {/* Главная выгода — сразу в глаза */}
        <div className="pointer-events-none absolute left-3.5 top-3.5 flex items-center gap-1.5">
          <span className="rounded-full bg-white/96 px-3 py-1.5 text-[14.5px] font-semibold leading-none tracking-[-0.02em] text-ink shadow-sm t-num">
            {promo.badge}
          </span>
          {isFreshPromo(promo) && (
            <span className="frost-dark rounded-full px-2.5 py-1.5 text-[11.5px] font-semibold leading-none tracking-[-0.01em] text-white">
              Новое
            </span>
          )}
        </div>

        <div className="absolute right-2.5 top-2.5">
          <SaveButton promo={promo} variant="glass" />
        </div>

      </div>

      {/* Вся суть в одной компактной строке: что и почём */}
      <button
        type="button"
        onClick={() => open.promo(promo)}
        className="press mt-2.5 flex w-full items-baseline justify-between gap-3 text-left"
      >
        <div className="min-w-0 flex-1">
          {!isClothes ? (
            <h3 className="truncate text-[16.5px] font-semibold leading-snug tracking-[-0.02em] text-ink">
              {typograph(promo.title)}
            </h3>
          ) : (
            <span className="text-[13px] font-medium text-ink-2">Смотреть товары и условия</span>
          )}
        </div>
        <div className="flex shrink-0 items-baseline gap-1.5">
          {promo.oldPrice && (
            <span className="text-[13px] text-ink-3 line-through t-num">{tenge(promo.oldPrice)}</span>
          )}
          <span className="text-[18px] font-semibold leading-none tracking-[-0.024em] text-ink t-num">
            {tenge(promo.pricePerPerson)}
          </span>
        </div>
      </button>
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
