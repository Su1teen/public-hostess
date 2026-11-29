import "@fontsource-variable/unbounded";
import "@fontsource-variable/cormorant-garamond/wght.css";
import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import type { CSSProperties, ReactNode } from "react";
import { sized } from "@/data/images";
import { FORMAT_RATIO, PALETTES, type CreativeSpec } from "@/data/creatives";
import { cx } from "@/lib/utils";

/**
 * Рендер креатива по шаблону. Вся типографика — в cqw (container query width),
 * поэтому один и тот же макет одинаково выглядит в превью 150px и в редакторе 360px.
 */
const DISPLAY = '"Unbounded Variable", "Unbounded", "Clarity City", sans-serif';
const SERIF = '"Cormorant Garamond Variable", "Cormorant Garamond", Georgia, serif';
const SANS = '"Clarity City", ui-sans-serif, system-ui, sans-serif';

const w = (n: number) => `${n}cqw`;

export function CreativeCanvas({
  spec,
  className,
  photoWidth = 720,
  rounded = true,
}: {
  spec: CreativeSpec;
  className?: string;
  photoWidth?: number;
  rounded?: boolean;
}) {
  const pal = PALETTES[spec.palette];
  const tall = spec.format === "9:16";
  const square = spec.format === "1:1";
  const ratioH = tall ? 16 / 9 : square ? 1 : 5 / 4;
  const img = sized(spec.photo, photoWidth, Math.round(photoWidth * ratioH));
  const base: CSSProperties = {
    containerType: "inline-size",
    aspectRatio: FORMAT_RATIO[spec.format],
    background: pal.bg,
    color: pal.ink,
    fontFamily: SANS,
  };
  const Body = BODIES[spec.template];
  return (
    <div
      className={cx("relative isolate w-full select-none overflow-hidden", rounded && "rounded-[14px]", className)}
      style={base}
      aria-label={`${spec.brand}: ${spec.headline}`}
      role="img"
    >
      <Body spec={spec} pal={pal} img={img} tall={tall} square={square} />
    </div>
  );
}

type BodyProps = {
  spec: CreativeSpec;
  pal: (typeof PALETTES)[keyof typeof PALETTES];
  img: string;
  tall: boolean;
  square: boolean;
};

const Photo = ({ src, style, className }: { src: string; style?: CSSProperties; className?: string }) => (
  <img src={src} alt="" draggable={false} loading="lazy" decoding="async" className={cx("absolute object-cover", className)} style={style} />
);

const Brand = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <div style={{ fontSize: w(3.4), fontWeight: 650, letterSpacing: "0.16em", textTransform: "uppercase", ...style }}>{children}</div>
);

const BODIES: Record<CreativeSpec["template"], (p: BodyProps) => ReactNode> = {
  /* Журнал: фото на весь кадр, крупная антиква снизу */
  editorial: ({ spec, pal, img, tall }) => (
    <>
      <Photo src={img} className="inset-0 size-full" />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgb(0 0 0/0.32) 0%, transparent 26%, transparent 46%, rgb(0 0 0/0.78) 100%)" }} />
      <div className="absolute inset-x-0 top-0 flex items-start justify-between text-white" style={{ padding: w(5.5) }}>
        <Brand>{spec.brand}</Brand>
        {spec.badge && (
          <div className="grid place-items-center rounded-full" style={{ width: w(17), height: w(17), background: pal.accent, color: pal.bg, fontFamily: DISPLAY, fontSize: w(spec.badge.length > 4 ? 3.2 : 4.2), fontWeight: 700, rotate: "-8deg" }}>
            {spec.badge}
          </div>
        )}
      </div>
      <div className="absolute inset-x-0 bottom-0 text-white" style={{ padding: w(6) }}>
        <div style={{ fontFamily: SERIF, fontSize: w(tall ? 15 : 13.5), lineHeight: 0.92, fontWeight: 560, letterSpacing: "-0.02em" }}>{spec.headline}</div>
        <div style={{ marginTop: w(3), fontSize: w(3.6), opacity: 0.86, maxWidth: "82%" }}>{spec.sub}</div>
        {spec.meta && <div style={{ marginTop: w(2.6), fontSize: w(3), letterSpacing: "0.12em", textTransform: "uppercase", opacity: 0.7 }}>{spec.meta}</div>}
      </div>
    </>
  ),

  /* Швейцарка: огромная цифра на цвете + фото-полоса и сетка */
  swiss: ({ spec, pal, img, tall, square }) => {
    const photoH = square ? 46 : tall ? 54 : 50;
    return (
      <>
        <Photo src={img} className="inset-x-0 bottom-0 w-full" style={{ height: `${photoH}%` }} />
        <div className="absolute inset-x-0 top-0 flex flex-col" style={{ height: `${100 - photoH}%`, padding: w(5.5) }}>
          <div className="flex justify-between" style={{ fontSize: w(3), fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}>
            <span>{spec.brand}</span>
            <span style={{ opacity: 0.75 }}>{spec.meta}</span>
          </div>
          <div style={{ fontFamily: DISPLAY, fontSize: w(spec.badge && spec.badge.length > 4 ? 19 : 27), fontWeight: 800, lineHeight: 0.86, letterSpacing: "-0.05em", marginTop: "auto", color: pal.accent === "#111111" ? pal.ink : pal.ink }}>
            {spec.badge}
          </div>
          <div className="flex items-end justify-between" style={{ marginTop: w(2.5), gap: w(3) }}>
            <div style={{ fontSize: w(5.4), fontWeight: 700, lineHeight: 1.02, letterSpacing: "-0.02em" }}>{spec.headline}</div>
            <div style={{ fontSize: w(3), lineHeight: 1.3, opacity: 0.8, textAlign: "right", maxWidth: "42%" }}>{spec.sub}</div>
          </div>
        </div>
        <div className="absolute inset-x-0" style={{ top: `${100 - photoH}%`, height: 1, background: pal.ink, opacity: 0.4 }} />
        <div className="absolute" style={{ left: w(5.5), bottom: w(5), width: w(8), height: w(8), borderRadius: 999, background: pal.accent, border: `${w(0.8)} solid ${pal.bg}` }} />
      </>
    );
  },

  /* Меню-карта: бумага, позиции с отточием, круглое фото */
  menu: ({ spec, pal, img, tall }) => (
    <>
      <div className="absolute inset-0 flex flex-col" style={{ padding: w(7) }}>
        <Brand style={{ textAlign: "center", opacity: 0.7 }}>{spec.brand}</Brand>
        <div style={{ fontFamily: SERIF, fontSize: w(tall ? 14 : 12), fontWeight: 600, lineHeight: 0.95, textAlign: "center", marginTop: w(4), fontStyle: "italic" }}>{spec.headline}</div>
        <div style={{ fontSize: w(3.2), textAlign: "center", marginTop: w(2), opacity: 0.75 }}>{spec.sub}</div>
        <div className="relative mx-auto overflow-hidden rounded-full" style={{ width: w(tall ? 52 : 40), aspectRatio: "1", marginTop: w(tall ? 8 : 5), boxShadow: `0 0 0 ${w(1.2)} ${pal.bg}, 0 0 0 ${w(1.5)} ${pal.ink}` }}>
          <Photo src={img} className="inset-0 size-full" />
        </div>
        <div style={{ marginTop: "auto" }}>
          {(spec.items ?? []).slice(0, 4).map((it) => (
            <div key={it.name} className="flex items-baseline" style={{ fontSize: w(3.6), marginTop: w(2.2), gap: w(1.5) }}>
              <span style={{ fontWeight: 600 }}>{it.name}</span>
              <span className="flex-1" style={{ borderBottom: `${w(0.35)} dotted ${pal.ink}`, opacity: 0.45, transform: `translateY(-${w(0.8)})` }} />
              <span style={{ fontWeight: 600 }}>{it.price}</span>
            </div>
          ))}
          {spec.badge && (
            <div className="mx-auto w-fit rounded-full" style={{ marginTop: w(5), padding: `${w(1.8)} ${w(5)}`, background: pal.accent, color: pal.bg, fontFamily: DISPLAY, fontSize: w(4.6), fontWeight: 700 }}>
              {spec.badge}
            </div>
          )}
        </div>
      </div>
    </>
  ),

  /* Фест: дуотон-фото, гигантская дата, лайнап */
  fest: ({ spec, pal, img, tall }) => (
    <>
      <Photo src={img} className="inset-0 size-full" style={{ filter: "grayscale(1) contrast(1.15)", mixBlendMode: "luminosity", opacity: 0.55 }} />
      <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, transparent 30%, ${pal.bg} 92%)` }} />
      <div className="absolute inset-0 flex flex-col" style={{ padding: w(6) }}>
        <div className="flex justify-between" style={{ fontSize: w(3), fontWeight: 600, letterSpacing: "0.14em", textTransform: "uppercase" }}>
          <span>{spec.brand}</span>
          <span style={{ color: pal.accent }}>{spec.meta}</span>
        </div>
        <div style={{ fontFamily: DISPLAY, fontSize: w(tall ? 30 : 26), fontWeight: 800, lineHeight: 0.84, letterSpacing: "-0.06em", marginTop: w(tall ? 14 : 6), color: pal.accent }}>{spec.badge}</div>
        <div style={{ marginTop: "auto" }}>
          <div style={{ fontFamily: DISPLAY, fontSize: w(tall ? 10 : 8.6), fontWeight: 700, lineHeight: 0.95, textTransform: "uppercase", letterSpacing: "-0.03em" }}>{spec.headline}</div>
          <div style={{ fontSize: w(3.4), marginTop: w(2), opacity: 0.8 }}>{spec.sub}</div>
          <div style={{ marginTop: w(4), borderTop: `${w(0.3)} solid ${pal.ink}`, opacity: 0.95 }}>
            {(spec.items ?? []).map((it) => (
              <div key={it.name} className="flex justify-between" style={{ fontSize: w(3.8), fontWeight: 600, padding: `${w(1.8)} 0`, borderBottom: `${w(0.2)} solid color-mix(in srgb, ${pal.ink} 30%, transparent)` }}>
                <span style={{ textTransform: "uppercase" }}>{it.name}</span>
                <span style={{ fontFamily: '"JetBrains Mono Variable", monospace', color: pal.accent }}>{it.price}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  ),

  /* Комбо 1+1: фото в арке, «1+1» стикером */
  combo: ({ spec, pal, img, tall }) => (
    <>
      <div className="absolute inset-x-0 overflow-hidden" style={{ top: w(16), left: w(10), right: w(10), height: tall ? "58%" : "56%", borderRadius: `${w(40)} ${w(40)} ${w(3)} ${w(3)}` }}>
        <Photo src={img} className="inset-0 size-full" />
      </div>
      <div className="absolute inset-x-0 top-0 text-center" style={{ padding: w(5.5) }}>
        <Brand>{spec.brand}</Brand>
      </div>
      <div className="absolute grid place-items-center rounded-full" style={{ right: w(5), top: tall ? "52%" : "50%", width: w(30), height: w(30), background: pal.accent === pal.ink ? pal.ink : pal.accent, color: pal.bg, fontFamily: DISPLAY, fontSize: w(11), fontWeight: 800, letterSpacing: "-0.06em", rotate: "10deg" }}>
        {spec.badge ?? "1+1"}
      </div>
      <div className="absolute inset-x-0 bottom-0 text-center" style={{ padding: w(6) }}>
        <div style={{ fontFamily: DISPLAY, fontSize: w(8), fontWeight: 750, lineHeight: 0.96, letterSpacing: "-0.04em", textTransform: "uppercase" }}>{spec.headline}</div>
        <div style={{ fontSize: w(3.5), marginTop: w(2.2), opacity: 0.8 }}>{spec.sub}</div>
      </div>
    </>
  ),

  /* Часы: гигантское время, фото в круге */
  happy: ({ spec, pal, img, tall }) => {
    const [from, to] = (spec.meta ?? "17:00—19:00").split(/[—–-]/);
    return (
      <>
        <div className="absolute overflow-hidden rounded-full" style={{ width: w(tall ? 84 : 66), aspectRatio: "1", right: w(-14), top: w(tall ? 26 : 12) }}>
          <Photo src={img} className="inset-0 size-full" />
        </div>
        <div className="absolute inset-0 flex flex-col" style={{ padding: w(6) }}>
          <Brand>{spec.brand}</Brand>
          <div style={{ fontFamily: '"JetBrains Mono Variable", monospace', fontSize: w(13), fontWeight: 600, lineHeight: 1, letterSpacing: "-0.06em", marginTop: w(6) }}>
            <div>{from?.trim()}</div>
            <div style={{ color: pal.accent }}>{to?.trim()}</div>
          </div>
          <div style={{ marginTop: "auto" }}>
            {spec.badge && (
              <div className="w-fit rounded-full" style={{ padding: `${w(1.4)} ${w(4)}`, background: pal.ink, color: pal.bg, fontFamily: DISPLAY, fontSize: w(5), fontWeight: 700, marginBottom: w(3) }}>
                {spec.badge}
              </div>
            )}
            <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: w(11), fontWeight: 600, lineHeight: 0.92 }}>{spec.headline}</div>
            <div style={{ fontSize: w(3.4), marginTop: w(2), opacity: 0.82, maxWidth: "70%" }}>{spec.sub}</div>
          </div>
        </div>
      </>
    );
  },

  /* Билет: перфорация, корешок, сумма */
  ticket: ({ spec, pal, img }) => (
    <div className="absolute inset-0" style={{ padding: w(7), background: pal.soft }}>
      <div className="relative flex h-full flex-col overflow-hidden" style={{ background: pal.bg, borderRadius: w(4), boxShadow: `0 ${w(2)} ${w(6)} rgb(0 0 0/0.18)` }}>
        <div className="relative" style={{ height: "48%" }}>
          <Photo src={img} className="inset-0 size-full" />
        </div>
        <div className="relative flex" style={{ height: 0 }}>
          {Array.from({ length: 18 }).map((_, i) => (
            <span key={i} className="flex-1" style={{ height: w(0.5), margin: `0 ${w(0.8)}`, background: pal.ink, opacity: 0.25 }} />
          ))}
          <span className="absolute rounded-full" style={{ left: w(-4), top: w(-4), width: w(8), height: w(8), background: pal.soft }} />
          <span className="absolute rounded-full" style={{ right: w(-4), top: w(-4), width: w(8), height: w(8), background: pal.soft }} />
        </div>
        <div className="flex flex-1 flex-col" style={{ padding: w(5) }}>
          <Brand style={{ opacity: 0.7, fontSize: w(2.8) }}>{spec.brand}</Brand>
          <div style={{ fontFamily: SERIF, fontSize: w(8.6), fontWeight: 600, lineHeight: 0.95, marginTop: w(1.6) }}>{spec.headline}</div>
          <div style={{ fontSize: w(3.1), marginTop: w(1.6), opacity: 0.8 }}>{spec.sub}</div>
          <div className="flex items-end justify-between" style={{ marginTop: "auto" }}>
            <span style={{ fontSize: w(2.8), opacity: 0.65 }}>{spec.meta}</span>
            <span style={{ fontFamily: DISPLAY, fontSize: w(6), fontWeight: 750, color: pal.accent, letterSpacing: "-0.03em" }}>{spec.badge}</span>
          </div>
        </div>
      </div>
    </div>
  ),

  /* Обложка: мастхед журнала, кавер-лайны */
  cover: ({ spec, pal, img, tall }) => (
    <>
      <Photo src={img} className="inset-0 size-full" />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgb(0 0 0/0.5) 0%, transparent 30%, transparent 55%, rgb(0 0 0/0.72) 100%)" }} />
      <div className="absolute inset-x-0 top-0 text-center text-white" style={{ padding: `${w(5)} ${w(4)} 0` }}>
        <div style={{ fontFamily: SERIF, fontSize: w(spec.brand.length > 6 ? 17 : 24), fontWeight: 700, lineHeight: 0.85, letterSpacing: "-0.03em" }}>{spec.brand}</div>
        <div className="flex justify-between" style={{ fontSize: w(2.6), letterSpacing: "0.14em", textTransform: "uppercase", marginTop: w(1.5), opacity: 0.85 }}>
          <span>{spec.meta}</span>
          <span>{spec.badge}</span>
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 text-white" style={{ padding: w(6) }}>
        <div className="w-fit" style={{ background: pal.accent, color: pal.bg, fontSize: w(2.8), fontWeight: 700, padding: `${w(0.8)} ${w(2)}`, letterSpacing: "0.1em", textTransform: "uppercase" }}>Эксклюзив</div>
        <div style={{ fontFamily: DISPLAY, fontSize: w(tall ? 11 : 9.5), fontWeight: 750, lineHeight: 0.95, marginTop: w(2.5), letterSpacing: "-0.04em" }}>{spec.headline}</div>
        <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: w(5.2), marginTop: w(1.5), lineHeight: 1.05 }}>{spec.sub}</div>
      </div>
    </>
  ),

  /* Отсчёт: сторис с таймером */
  countdown: ({ spec, pal, img }) => {
    const parts = (spec.meta ?? "02:14:36").split(":");
    return (
      <>
        <Photo src={img} className="inset-0 size-full" />
        <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, transparent 20%, ${pal.bg} 78%)` }} />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between" style={{ padding: w(6), color: "#fff" }}>
          <Brand>{spec.brand}</Brand>
          <span className="rounded-full" style={{ background: "rgb(255 255 255/0.22)", padding: `${w(1)} ${w(3)}`, fontSize: w(3), fontWeight: 600, backdropFilter: "blur(6px)" }}>Только сегодня</span>
        </div>
        <div className="absolute inset-x-0 bottom-0" style={{ padding: w(6) }}>
          <div style={{ fontFamily: DISPLAY, fontSize: w(11), fontWeight: 800, lineHeight: 0.92, letterSpacing: "-0.05em" }}>{spec.headline}</div>
          <div style={{ fontSize: w(3.8), marginTop: w(2.4), opacity: 0.88 }}>{spec.sub}</div>
          <div className="flex" style={{ gap: w(2.4), marginTop: w(6) }}>
            {parts.map((t, i) => (
              <div key={i} className="flex-1 text-center" style={{ background: pal.ink, color: pal.bg, borderRadius: w(3), padding: `${w(3)} 0` }}>
                <div style={{ fontFamily: '"JetBrains Mono Variable", monospace', fontSize: w(9), fontWeight: 700, lineHeight: 1 }}>{t}</div>
                <div style={{ fontSize: w(2.4), marginTop: w(1), opacity: 0.7, textTransform: "uppercase", letterSpacing: "0.1em" }}>{["часы", "мин", "сек"][i]}</div>
              </div>
            ))}
          </div>
          <div className="mx-auto rounded-full text-center" style={{ marginTop: w(5), background: pal.accent, color: pal.bg, fontWeight: 700, fontSize: w(4), padding: `${w(3)} 0` }}>
            Забрать в Hostess
          </div>
        </div>
      </>
    );
  },

  /* Плёнка: фото в рамке поляроида, рукописная антиква */
  film: ({ spec, pal, img, square }) => (
    <>
      <div className="absolute" style={{ left: w(9), right: w(9), top: w(9), background: "#fbfaf6", padding: `${w(3.5)} ${w(3.5)} ${w(14)}`, rotate: "-3deg", boxShadow: `0 ${w(2.4)} ${w(6)} rgb(0 0 0/0.24)` }}>
        <div className="relative overflow-hidden" style={{ aspectRatio: square ? "1.25" : "1" }}>
          <Photo src={img} className="inset-0 size-full" style={{ filter: "saturate(0.86) contrast(1.05) sepia(0.12)" }} />
        </div>
        <div className="absolute" style={{ left: w(5), bottom: w(3.4), fontFamily: SERIF, fontStyle: "italic", fontSize: w(6.4), color: "#1b1a17", fontWeight: 600 }}>{spec.brand}</div>
      </div>
      {spec.badge && (
        <div className="absolute rounded-full" style={{ right: w(6), top: w(5), background: pal.accent, color: pal.bg, padding: `${w(1.4)} ${w(3.4)}`, fontFamily: DISPLAY, fontWeight: 700, fontSize: w(3.6), rotate: "6deg" }}>
          {spec.badge}
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0" style={{ padding: w(7) }}>
        <div style={{ fontFamily: DISPLAY, fontSize: w(7.4), fontWeight: 750, lineHeight: 0.98, letterSpacing: "-0.04em" }}>{spec.headline}</div>
        <div style={{ fontSize: w(3.4), marginTop: w(1.6), opacity: 0.8 }}>{spec.sub}</div>
      </div>
    </>
  ),
};
