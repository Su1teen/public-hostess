import { motion } from "motion/react";
import { ArrowUpRight, Send } from "lucide-react";
import { useRef, useState } from "react";
import type { Promo } from "@/data/types";
import { venueById } from "@/data/venues";
import { districtById, friends, kindLabel } from "@/data/meta";
import { sized } from "@/data/images";
import { track } from "@/lib/analytics";
import { actions, userStore } from "@/lib/store";
import { compact, cx, distanceKm, haptic, kmLabel, shareLink, tenge } from "@/lib/utils";
import { DoubleTapHeart, Img, LiveChip, SaveButton, VenueAvatar, toast, useImpression, useOpen } from "./ui";

export function openOutbound(p: Promo) {
  track("outbound_click", p.venueId, { promoId: p.id });
  window.open(p.cta.url, "_blank", "noopener,noreferrer");
}

export async function sharePromo(p: Promo) {
  const v = venueById[p.venueId];
  track("share", p.venueId, { promoId: p.id });
  const r = await shareLink(`${p.title} — ${v.name}`, `${p.badge}: ${p.title} в ${v.name}`, `${location.origin}/promo/${p.id}`);
  if (r === "copied") toast({ title: "Ссылка скопирована" });
}

/** Большая карточка ленты, как пост в соцсети. */
export function PromoCard({ promo, index = 0 }: { promo: Promo; index?: number }) {
  const v = venueById[promo.venueId];
  const ref = useRef<HTMLElement>(null);
  const imgRef = useRef<HTMLDivElement>(null);
  const open = useOpen();
  const [heart, setHeart] = useState(0);
  const lastTap = useRef(0);
  useImpression(ref, v.id, promo.id);
  const savedBy = friends.filter((f) => f.savedPromoIds.includes(promo.id));
  const saved = userStore.use((s) => s.savedPromos.includes(promo.id));

  const onImageTap = () => {
    const now = Date.now();
    if (now - lastTap.current < 280) {
      setHeart((h) => h + 1);
      haptic(14);
      if (!saved) {
        actions.toggleSave(promo.id);
        track("save", v.id, { promoId: promo.id });
      }
      lastTap.current = 0;
      return;
    }
    lastTap.current = now;
    setTimeout(() => {
      if (lastTap.current === now) open.promo(promo, imgRef.current);
    }, 290);
  };

  return (
    <motion.article
      ref={ref}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ type: "spring", stiffness: 260, damping: 30, delay: (index % 3) * 0.04 }}
      className="mb-7"
    >
      <header className="flex items-center gap-2.5 px-4 pb-2.5">
        <button onClick={(e) => open.venue(v, e.currentTarget)} className="press flex min-w-0 flex-1 items-center gap-2.5 text-left">
          <VenueAvatar venue={v} size={38} ring />
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-semibold leading-tight">{v.name}</span>
            <span className="block truncate text-[12.5px] text-ink-3">
              {districtById[v.districtId].name} · {kmLabel(distanceKm(v.coords))}
            </span>
          </span>
        </button>
        <LiveChip promo={promo} />
      </header>

      <div ref={imgRef} onClick={onImageTap} className="relative mx-4 cursor-pointer overflow-hidden rounded-[var(--radius-card)] bg-stone grain">
        <Img src={promo.photo} w={860} h={1000} className="aspect-[4/4.4] w-full object-cover" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/0 to-black/10" />
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          whileInView={{ scale: 1, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ type: "spring", stiffness: 380, damping: 22, delay: 0.15 }}
          className="absolute left-3.5 top-3.5 rounded-full bg-white px-3 py-[7px] text-[17px] font-bold leading-none tracking-tight text-ink shadow-[0_6px_18px_-8px_rgb(0_0_0/0.45)]"
        >
          {promo.badge}
        </motion.div>
        {kindLabel[promo.kind] !== promo.badge && (
          <span className="frost-dark absolute right-3.5 top-3.5 rounded-full px-2.5 py-1 text-[12px] font-medium text-white">
            {kindLabel[promo.kind]}
          </span>
        )}
        <div className="absolute inset-x-4 bottom-4 text-white">
          <h3 className="t-editorial !text-[34px] text-balance drop-shadow-[0_2px_12px_rgb(0_0_0/0.3)]">{promo.title}</h3>
          <p className="mt-1 text-[14px] text-white/85">{promo.subtitle}</p>
        </div>
        <DoubleTapHeart k={heart} />
      </div>

      <div className="flex items-center gap-1 px-2.5 pt-2">
        <SaveButton promo={promo} />
        <button onClick={() => sharePromo(promo)} aria-label="Поделиться" className="press grid size-10 place-items-center rounded-full">
          <Send className="size-[21px]" strokeWidth={1.8} />
        </button>
        <span className="ml-1 text-[13px] text-ink-3 t-num">{compact(promo.saves + (saved ? 1 : 0))} сохранений</span>
        <div className="ml-auto flex items-baseline gap-1.5 pr-1.5">
          {promo.oldPrice && <span className="text-[13px] text-ink-3 line-through t-num">{tenge(promo.oldPrice)}</span>}
          <span className="text-[16px] font-semibold t-num">{tenge(promo.pricePerPerson)}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 px-4 pt-1.5">
        {savedBy.length > 0 ? (
          <span className="flex min-w-0 flex-1 items-center gap-2 text-[13px] text-ink-2">
            <span className="flex -space-x-2">
              {savedBy.slice(0, 3).map((f) => (
                <img key={f.id} src={sized(f.avatar, 48, 48)} className="size-6 rounded-full border-2 border-white object-cover" alt="" />
              ))}
            </span>
            <span className="truncate">
              {savedBy[0].name}
              {savedBy.length > 1 ? ` и ещё ${savedBy.length - 1}` : ""} {savedBy.length > 1 ? "сохранили" : "сохранил(а)"}
            </span>
          </span>
        ) : (
          <span className="flex-1 truncate text-[13px] text-ink-3">{promo.schedule}</span>
        )}
        <button
          onClick={() => open.promo(promo, imgRef.current)}
          className="press flex h-9 items-center rounded-full bg-stone px-3.5 text-[13.5px] font-semibold"
        >
          Подробнее
        </button>
        <button
          onClick={() => openOutbound(promo)}
          aria-label={promo.cta.label}
          className="press grid size-9 place-items-center rounded-full bg-ink text-white"
        >
          <ArrowUpRight className="size-[18px]" />
        </button>
      </div>
    </motion.article>
  );
}

/** Плитка для бесконечной сетки рекомендаций. */
export function PromoTile({ promo, tall = false }: { promo: Promo; tall?: boolean }) {
  const v = venueById[promo.venueId];
  const ref = useRef<HTMLDivElement>(null);
  const open = useOpen();
  useImpression(ref, v.id, promo.id);
  return (
    <motion.div
      ref={ref}
      role="button"
      tabIndex={0}
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "-20px" }}
      transition={{ type: "spring", stiffness: 280, damping: 28 }}
      onClick={(e) => open.promo(promo, e.currentTarget.querySelector("[data-img]"))}
      className="press mb-3 block w-full cursor-pointer break-inside-avoid text-left"
    >
      <div data-img className="relative overflow-hidden rounded-[18px] bg-stone">
        <Img src={promo.photo} w={420} h={tall ? 600 : 440} className={cx("w-full object-cover", tall ? "aspect-[3/4.2]" : "aspect-square")} />
        <span className="absolute left-2 top-2 rounded-full bg-white px-2.5 py-1 text-[13px] font-bold leading-none text-ink">{promo.badge}</span>
        <div className="absolute right-1.5 top-1.5" onClick={(e) => e.stopPropagation()}>
          <SaveButton promo={promo} variant="glass" />
        </div>
      </div>
      <div className="px-0.5 pt-2">
        <div className="line-clamp-2 text-[14px] font-semibold leading-snug">{promo.title}</div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-ink-3">
          <VenueAvatar venue={v} size={16} />
          <span className="truncate">{v.name}</span>
        </div>
      </div>
    </motion.div>
  );
}
