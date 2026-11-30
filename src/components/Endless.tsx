import { useEffect, useMemo, useRef, useState } from "react";
import { promos } from "@/data/promos";
import { venueById } from "@/data/venues";
import type { Promo } from "@/data/types";
import { cx, haptic, seededShuffle } from "@/lib/utils";
import { PromoTile } from "./PromoCard";

type Mode = "similar" | "budget" | "district";

function similarity(a: Promo, b: Promo, mode: Mode) {
  if (a.id === b.id) return -99;
  const va = venueById[a.venueId];
  const vb = venueById[b.venueId];
  let s = 0;
  if (mode === "similar") {
    if (va.category === vb.category) s += 8;
    s += a.moods.filter((m) => b.moods.includes(m)).length * 2.2;
    if (va.districtId === vb.districtId) s += 1.6;
    s -= Math.abs(a.pricePerPerson - b.pricePerPerson) / 4500;
  } else if (mode === "budget") {
    if (va.category === vb.category) s += 3;
    s -= Math.abs(a.pricePerPerson - b.pricePerPerson) / 1200;
    if (b.discount) s += b.discount / 25;
  } else {
    if (va.districtId === vb.districtId) s += 10;
    if (va.category === vb.category) s += 3;
    s += a.moods.filter((m) => b.moods.includes(m)).length;
  }
  if (a.venueId === b.venueId) s -= 1.2;
  return s;
}

const FILTERS: { id: Mode; label: string }[] = [
  { id: "similar", label: "Похожие" },
  { id: "budget", label: "По бюджету" },
  { id: "district", label: "В этом районе" },
];

/**
 * Умная бесконечная мозаика рекомендаций под акцией / заведением.
 */
export function EndlessGrid({
  seedPromo,
  scrollRoot,
}: {
  seedPromo?: Promo;
  scrollRoot?: React.RefObject<HTMLElement | null>;
}) {
  const [mode, setMode] = useState<Mode>("similar");
  const [pages, setPages] = useState(1);
  const sentinel = useRef<HTMLDivElement>(null);

  const items = useMemo(() => {
    const seedCat = seedPromo ? venueById[seedPromo.venueId]?.category : undefined;
    const pool =
      seedPromo && mode === "similar" && seedCat
        ? promos.filter((p) => p.id !== seedPromo.id && venueById[p.venueId]?.category === seedCat)
        : promos.filter((p) => !seedPromo || p.id !== seedPromo.id);
    const ordered = seedPromo
      ? [...pool].sort((a, b) => similarity(seedPromo, b, mode) - similarity(seedPromo, a, mode))
      : seededShuffle(pool, 11);

    const end = Math.min(ordered.length, pages * 10);
    return ordered.slice(0, end).map((p) => ({ p, key: `${mode}-${p.id}` }));
  }, [pages, seedPromo, mode]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && setPages((p) => p + 1), {
      root: scrollRoot?.current ?? null,
      rootMargin: "800px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [scrollRoot]);

  const left = items.filter((_, i) => i % 2 === 0);
  const right = items.filter((_, i) => i % 2 === 1);

  return (
    <div className="px-4">
      {seedPromo && (
        <div className="mb-4 flex gap-2 overflow-x-auto no-scrollbar">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                haptic(6);
                setMode(f.id);
                setPages(1);
              }}
              className={cx(
                "press h-8 shrink-0 rounded-full px-3.5 text-[12.5px] font-semibold transition-colors",
                mode === f.id ? "bg-ink text-white" : "bg-stone text-ink-2",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      <div className="flex gap-3">
        <div className="min-w-0 flex-1">
          {left.map((x, i) => (
            <PromoTile key={x.key} promo={x.p} tall={i % 3 === 0} />
          ))}
        </div>
        <div className="min-w-0 flex-1 pt-6">
          {right.map((x, i) => (
            <PromoTile key={x.key} promo={x.p} tall={i % 3 === 1} />
          ))}
        </div>
      </div>

      <div ref={sentinel} className="grid grid-cols-2 gap-3 pb-6">
        <div className="skeleton aspect-square rounded-[20px]" />
        <div className="skeleton aspect-square rounded-[20px]" />
      </div>
    </div>
  );
}
