import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Promo, Venue } from "@/data/types";

/**
 * Металлический купон: наклоняется за пальцем/мышью и гироскопом,
 * блик и голографическая фольга двигаются с разной задержкой.
 */
export function Ticket({ promo, venue }: { promo: Promo; venue: Venue }) {
  const ref = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const sx = useSpring(px, { stiffness: 160, damping: 18 });
  const sy = useSpring(py, { stiffness: 160, damping: 18 });
  const fx = useSpring(px, { stiffness: 70, damping: 16 });
  const fy = useSpring(py, { stiffness: 70, damping: 16 });
  const rotY = useTransform(sx, [0, 1], [-14, 14]);
  const rotX = useTransform(sy, [0, 1], [10, -10]);
  const glareX = useTransform(sx, [0, 1], ["0%", "100%"]);
  const glareY = useTransform(sy, [0, 1], ["0%", "100%"]);
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, rgb(255 255 255 / 0.9) 0%, rgb(255 255 255 / 0) 50%)`;
  const foilPos = useTransform(fx, [0, 1], ["0% 50%", "100% 50%"]);
  const foilOpacity = useTransform(fy, [0, 1], [0.35, 0.65]);
  const [gyro, setGyro] = useState<"off" | "on" | "ask">("off");

  useEffect(() => {
    const D = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
    if (!D) return;
    if (typeof D.requestPermission === "function") setGyro("ask");
    else enable();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function enable() {
    const onOri = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      px.set(Math.min(1, Math.max(0, 0.5 + e.gamma / 50)));
      py.set(Math.min(1, Math.max(0, 0.5 + (e.beta - 45) / 60)));
    };
    window.addEventListener("deviceorientation", onOri);
    setGyro("on");
  }

  const code = `HST-${promo.id.slice(0, 4).toUpperCase()}-${(promo.saves % 97).toString().padStart(2, "0")}`;

  return (
    <div className="px-4" style={{ perspective: 900 }}>
      <motion.div
        ref={ref}
        onPointerMove={(e) => {
          const r = ref.current!.getBoundingClientRect();
          px.set((e.clientX - r.left) / r.width);
          py.set((e.clientY - r.top) / r.height);
        }}
        onPointerLeave={() => {
          if (gyro !== "on") {
            px.set(0.5);
            py.set(0.5);
          }
        }}
        onClick={async () => {
          if (gyro !== "ask") return;
          const D = window.DeviceOrientationEvent as unknown as { requestPermission: () => Promise<string> };
          try {
            if ((await D.requestPermission()) === "granted") enable();
          } catch {
            /* noop */
          }
        }}
        style={{ rotateX: rotX, rotateY: rotY, transformStyle: "preserve-3d" }}
        className="relative overflow-hidden rounded-[24px] p-5 text-ink shadow-[0_30px_60px_-30px_rgb(17_18_20/0.6),0_0_0_1px_rgb(255_255_255/0.6)_inset]"
      >
        {/* металл */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "repeating-linear-gradient(90deg, rgb(255 255 255 / 0.05) 0 1px, transparent 1px 3px), linear-gradient(135deg, #f7f7f5 0%, #d9dadc 38%, #f2f2f0 52%, #b9bbc0 78%, #e9e9e7 100%)",
          }}
        />
        {/* голографическая фольга */}
        <motion.div
          className="absolute inset-0 mix-blend-color-dodge"
          style={{
            opacity: foilOpacity,
            backgroundPosition: foilPos,
            backgroundSize: "300% 100%",
            backgroundImage:
              "linear-gradient(115deg, transparent 20%, #ff9ad5 30%, #a3f7ff 40%, #fff3a3 50%, #b6a8ff 60%, transparent 72%)",
          }}
        />
        {/* блик */}
        <motion.div className="pointer-events-none absolute inset-0 mix-blend-overlay" style={{ background: glare }} />
        <div className="relative" style={{ transform: "translateZ(30px)" }}>
          <div className="flex items-center justify-between">
            <span className="t-micro text-ink-2">Купон Hostess</span>
            <span className="text-[12px] font-semibold text-ink-2">{venue.name}</span>
          </div>
          <div className="mt-4 flex items-end justify-between gap-3">
            <div className="text-[52px] font-bold leading-[0.9] tracking-[-0.05em]">{promo.badge}</div>
            <div className="text-right text-[12.5px] leading-tight text-ink-2">
              {promo.schedule}
              <br />
              до {new Date(promo.validUntil).toLocaleDateString("ru-RU", { day: "numeric", month: "long" })}
            </div>
          </div>
          <div className="my-4 border-t border-dashed border-ink/25" />
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11px] text-ink-3">Назовите код на кассе</div>
              <div className="font-mono text-[18px] font-semibold tracking-[0.12em]">{code}</div>
            </div>
            <Barcode seed={code} />
          </div>
          {gyro === "ask" && <div className="mt-3 text-center text-[11.5px] text-ink-3">Коснитесь, чтобы купон реагировал на наклон</div>}
        </div>
      </motion.div>
    </div>
  );
}

function Barcode({ seed }: { seed: string }) {
  const bars = [...seed.repeat(3)].map((c, i) => ((c.charCodeAt(0) * (i + 3)) % 4) + 1);
  return (
    <div className="flex h-10 items-stretch gap-[1.5px]">
      {bars.map((w, i) => (
        <span key={i} className="bg-ink/85" style={{ width: w }} />
      ))}
    </div>
  );
}
