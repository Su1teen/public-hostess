import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import type { CategoryId } from "@/data/types";
import { cx, haptic } from "@/lib/utils";
import autoArt from "@/assets/cat/auto.webp";
import barArt from "@/assets/cat/bar.webp";
import boxesArt from "@/assets/cat/boxes.webp";
import clothesArt from "@/assets/cat/clothes.webp";
import coffeeArt from "@/assets/cat/coffee.webp";
import eventsArt from "@/assets/cat/events.webp";
import foodArt from "@/assets/cat/food.webp";
import funArt from "@/assets/cat/fun.webp";
import gamingArt from "@/assets/cat/gaming.webp";
import mapArt from "@/assets/cat/map.webp";
import spaArt from "@/assets/cat/spa.webp";
import techArt from "@/assets/cat/tech.webp";

/** Раздел ленты: категория заведений или афиша. */
export type FeedSection = CategoryId | "events";
export type TileId = FeedSection | "boxes" | "map";

type Tile = { id: TileId; label: string; art: string; from: string; to: string };

/** Фон плиток — зимние пастельные тона: белый снег на них читается, а интерфейс остаётся дневным. */
const MAIN: Tile[] = [
  { id: "food", label: "Рестораны", art: foodArt, from: "#dba98f", to: "#f3dccb" },
  { id: "clothes", label: "Одежда", art: clothesArt, from: "#c3a9b6", to: "#ecdde3" },
  { id: "auto", label: "Автомойки", art: autoArt, from: "#93b2d6", to: "#d6e4f3" },
  { id: "spa", label: "Спа и бьюти", art: spaArt, from: "#9dbda9", to: "#dbe9df" },
  { id: "events", label: "Афиша", art: eventsArt, from: "#aba3d0", to: "#e1ddf1" },
  { id: "boxes", label: "Боксы", art: boxesArt, from: "#d9b368", to: "#f5e5c1" },
];

const MORE: Tile[] = [
  { id: "bar", label: "Бары", art: barArt, from: "#c99aa8", to: "#f0dbe1" },
  { id: "coffee", label: "Кофе", art: coffeeArt, from: "#c4aa8c", to: "#eee0cf" },
  { id: "tech", label: "Техника", art: techArt, from: "#a3afc4", to: "#dfe5ee" },
  { id: "gaming", label: "Гейминг", art: gamingArt, from: "#9fa6d6", to: "#dde0f4" },
  { id: "fun", label: "Досуг", art: funArt, from: "#8fbcc0", to: "#d8eaeb" },
  { id: "map", label: "На карте", art: mapArt, from: "#a5c39a", to: "#e0ecda" },
];

export const TILE_ART = Object.fromEntries([...MAIN, ...MORE].map((t) => [t.id, t.art])) as Record<TileId, string>;

/** Снег идёт с ноября по февраль. */
const isWinter = [10, 11, 0, 1].includes(new Date().getMonth());

/** Анимируем снег, только пока плитки реально на экране и открыта вкладка с лентой. */
function useSnowActive(ref: React.RefObject<HTMLElement | null>) {
  const { pathname } = useLocation();
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || !isWinter) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return visible && (pathname === "/" || pathname === "/biz");
}

function TileFace({ tile, small, index }: { tile: Tile; small?: boolean; index: number }) {
  return (
    <span
      className={cx("cat-tile relative block w-full", small ? "h-[64px]" : "h-[68px]")}
      style={{ ["--snow-shift" as string]: `${-index * 1.7}s` }}
    >
      <span
        className={cx("absolute inset-0 overflow-hidden", small ? "rounded-[20px]" : "rounded-[22px]")}
        style={{
          background: `linear-gradient(180deg, ${tile.from} 0%, ${tile.to} 100%)`,
          boxShadow: "inset 0 1px 0 rgb(255 255 255 / 0.45), inset 0 0 0 0.5px rgb(18 19 22 / 0.06)",
        }}
      >
        {isWinter && <i className="snow snow--back" />}
        {isWinter && <i className="snow-drift" />}
      </span>
      <img
        src={tile.art}
        alt=""
        draggable={false}
        decoding="async"
        className={cx(
          "pointer-events-none absolute left-1/2 -translate-x-1/2 object-contain object-bottom",
          small ? "bottom-[5px] h-[54px] w-[56px]" : "bottom-[5px] h-[76px] w-[118px]",
        )}
      />
      {isWinter && (
        <span className={cx("absolute inset-0 overflow-hidden", small ? "rounded-[20px]" : "rounded-[22px]")}>
          <i className="snow snow--front" />
        </span>
      )}
    </span>
  );
}

/**
 * Блок категорий в духе Yandex Go: шесть крупных прямоугольных плиток
 * и ряд маленьких квадратных, который скроллится вбок.
 * В режиме раздела (active) остаётся только компактный ряд для быстрого переключения.
 */
export function CategoryTiles({
  active,
  boxesLeft,
  onSelect,
}: {
  active: FeedSection | null;
  boxesLeft: number;
  onSelect: (id: TileId) => void;
}) {
  const root = useRef<HTMLElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);
  const snowing = useSnowActive(root);
  const compact = active !== null;
  const rail = compact ? [...MAIN, ...MORE] : MORE;

  useEffect(() => {
    const el = activeRef.current;
    const box = el?.parentElement;
    if (el && box) box.scrollTo({ left: el.offsetLeft - box.clientWidth / 2 + el.offsetWidth / 2, behavior: "smooth" });
  }, [active]);

  const pick = (id: TileId) => {
    haptic(6);
    onSelect(id);
  };

  return (
    <section ref={root} data-snow={snowing ? "on" : "off"} aria-label="Категории" className="pb-5">
      {!compact && (
        <>
          <h2 className="px-5 pb-4 pt-1 text-[15px] font-semibold tracking-[-0.012em] text-ink">Выберите категорию</h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-4 px-5">
            {MAIN.map((t, i) => (
              <button key={t.id} type="button" onClick={() => pick(t.id)} className="press relative text-center">
                <TileFace tile={t} index={i} />
                {t.id === "boxes" && boxesLeft > 0 && (
                  <span className="absolute -right-1 -top-2 rounded-full bg-[#800020] px-2 py-1 text-[11.5px] font-semibold leading-none text-white shadow-[0_4px_10px_-3px_rgb(128_0_32/0.6)] t-num">
                    −66%
                  </span>
                )}
                <span className="mt-1.5 block text-[13px] font-medium leading-tight text-ink">{t.label}</span>
              </button>
            ))}
          </div>
        </>
      )}
      <div className={cx("rail relative gap-3 px-5 pb-1", compact ? "pt-2" : "pt-4")}>
        {rail.map((t, i) => {
          const on = active === t.id;
          return (
            <button
              key={t.id}
              ref={on ? activeRef : undefined}
              type="button"
              aria-pressed={compact ? on : undefined}
              onClick={() => pick(t.id)}
              className="press w-[68px] shrink-0 snap-start text-center"
            >
              <span className={cx("block rounded-[22px] p-[2px]", on && "ring-2 ring-[#800020]")}>
                <TileFace tile={t} small index={i + 6} />
              </span>
              <span
                className={cx(
                  "mt-1 block truncate text-[11.5px] leading-tight",
                  on ? "font-semibold text-[#800020]" : "font-medium text-ink-2",
                )}
              >
                {t.label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
