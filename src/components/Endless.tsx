import { useEffect, useMemo, useRef, useState } from "react";
import { promos } from "@/data/promos";
import { venueById } from "@/data/venues";
import type { Promo } from "@/data/types";
import { seededShuffle } from "@/lib/utils";
import { PromoTile } from "./PromoCard";

/** Похожесть: общие поводы, район, категория, цена. */
function similarity(a: Promo, b: Promo) {
  if (a.id === b.id) return -1;
  const va = venueById[a.venueId];
  const vb = venueById[b.venueId];
  let s = a.moods.filter((m) => b.moods.includes(m)).length * 2;
  if (va.districtId === vb.districtId) s += 1.5;
  if (va.category === vb.category) s += 1;
  s -= Math.abs(a.pricePerPerson - b.pricePerPerson) / 4000;
  if (a.venueId === b.venueId) s -= 1;
  return s;
}

/**
 * «Бесконечные» рекомендации в две колонки. Первая страница — самые похожие,
 * дальше — перемешанные волны, чтобы лента не кончалась.
 */
export function EndlessGrid({ seedPromo, scrollRoot }: { seedPromo?: Promo; scrollRoot?: React.RefObject<HTMLElement | null> }) {
  const [pages, setPages] = useState(1);
  const sentinel = useRef<HTMLDivElement>(null);
  const items = useMemo(() => {
    const first = seedPromo ? [...promos].sort((a, b) => similarity(seedPromo, b) - similarity(seedPromo, a)).filter((p) => p.id !== seedPromo.id).slice(0, 10) : seededShuffle(promos, 11).slice(0, 10);
    const out: { p: Promo; key: string }[] = first.map((p) => ({ p, key: `0-${p.id}` }));
    for (let i = 1; i < pages; i++) seededShuffle(promos, i * 31 + (seedPromo?.saves ?? 1)).slice(0, 10).forEach((p) => out.push({ p, key: `${i}-${p.id}` }));
    return out;
  }, [pages, seedPromo]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && setPages((p) => p + 1), { root: scrollRoot?.current ?? null, rootMargin: "900px" });
    io.observe(el);
    return () => io.disconnect();
  }, [scrollRoot]);

  const left = items.filter((_, i) => i % 2 === 0);
  const right = items.filter((_, i) => i % 2 === 1);
  return (
    <div className="px-4">
      <div className="flex gap-3">
        <div className="flex-1">
          {left.map((x, i) => (
            <PromoTile key={x.key} promo={x.p} tall={i % 3 === 0} />
          ))}
        </div>
        <div className="flex-1 pt-8">
          {right.map((x, i) => (
            <PromoTile key={x.key} promo={x.p} tall={i % 3 === 1} />
          ))}
        </div>
      </div>
      <div ref={sentinel} className="grid grid-cols-2 gap-3 pb-6">
        <div className="skeleton aspect-square rounded-[18px]" />
        <div className="skeleton aspect-square rounded-[18px]" />
      </div>
    </div>
  );
}
