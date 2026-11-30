import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from "motion/react";
import { Check, Copy, MapPin, Smartphone } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Promo, Venue } from "@/data/types";
import qrcodegen from "@/lib/qrcodegen";
import { actions, userStore } from "@/lib/store";
import { cx, haptic } from "@/lib/utils";
import { spring, toast } from "./ui";

/**
 * Физический перфорированный купон на тёплом сатиновом титане:
 * — реальные полукруглые вырезы по линии отрыва;
 * — настоящий сканируемый SVG QR-код (qrcodegen);
 * — мягкий 3D-наклон и оптический блик (pointer + гироскоп, без навязчивых подписей);
 * — активация «Показать на кассе».
 */
export function Ticket({
  promo,
  venue,
  activated: controlledActivated,
  onToggleActivated,
}: {
  promo: Promo;
  venue: Venue;
  activated?: boolean;
  onToggleActivated?: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [innerActivated, setInnerActivated] = useState(false);
  const activated = controlledActivated ?? innerActivated;
  const toggleActivated = onToggleActivated ?? (() => setInnerActivated((a) => !a));
  const walletAdded = userStore.use((s) => s.walletPassAdded);

  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const sx = useSpring(px, { stiffness: 180, damping: 22 });
  const sy = useSpring(py, { stiffness: 180, damping: 22 });
  const rotY = useTransform(sx, [0, 1], [-7, 7]);
  const rotX = useTransform(sy, [0, 1], [6, -6]);
  const glareX = useTransform(sx, [0, 1], ["10%", "90%"]);
  const glareY = useTransform(sy, [0, 1], ["10%", "90%"]);
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, rgb(255 255 255 / 0.55) 0%, rgb(255 255 255 / 0) 56%)`;

  useEffect(() => {
    const D = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
    if (!D || typeof D.requestPermission === "function") return;
    const onOri = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      px.set(Math.min(1, Math.max(0, 0.5 + e.gamma / 55)));
      py.set(Math.min(1, Math.max(0, 0.5 + (e.beta - 45) / 65)));
    };
    window.addEventListener("deviceorientation", onOri);
    return () => window.removeEventListener("deviceorientation", onOri);
  }, [px, py]);

  const code = `HST-${promo.id.slice(0, 4).toUpperCase()}-${(promo.saves % 97).toString().padStart(2, "0")}`;
  const qr = useMemo(() => {
    const q = qrcodegen.QrCode.encodeText(`https://hostess.kz/c/${code}`, qrcodegen.QrCode.Ecc.MEDIUM);
    const cells: string[] = [];
    for (let y = 0; y < q.size; y++) {
      for (let x = 0; x < q.size; x++) {
        if (q.getModule(x, y)) cells.push(`M${x},${y}h1v1h-1z`);
      }
    }
    return { size: q.size, d: cells.join("") };
  }, [code]);

  const copyCode = async () => {
    haptic(8);
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      /* noop */
    }
    toast({ title: "Код купона скопирован", body: code });
  };

  return (
    <div className="px-4" style={{ perspective: 900 }}>
      <motion.div
        ref={ref}
        onPointerMove={(e) => {
          const r = ref.current?.getBoundingClientRect();
          if (!r) return;
          px.set((e.clientX - r.left) / r.width);
          py.set((e.clientY - r.top) / r.height);
        }}
        onPointerLeave={() => {
          px.set(0.5);
          py.set(0.5);
        }}
        style={{ rotateX: rotX, rotateY: rotY, transformStyle: "preserve-3d" }}
        className={cx(
          "micro-grain relative overflow-hidden rounded-[24px] transition-colors duration-300",
          activated
            ? "bg-ink text-white shadow-[0_24px_48px_-22px_rgb(18_19_22/0.6)]"
            : "titanium text-ink",
        )}
      >
        <motion.div className="pointer-events-none absolute inset-0" style={{ background: glare }} />

        {/* Верхняя часть купона */}
        <div className="relative p-5 pb-4">
          <div className="flex items-center justify-between gap-2">
            <span className={cx("t-micro", activated ? "!text-white/55" : "!text-ink-2")}>
              {activated ? "Купон активен" : "Купон Hostess"}
            </span>
            <span className={cx("truncate text-[12px] font-semibold", activated ? "text-white/80" : "text-ink-2")}>
              {venue.name}
            </span>
          </div>

          <div className="mt-4 flex items-end justify-between gap-3">
            <div className="text-[42px] font-semibold leading-[0.94] tracking-[-0.04em] t-num">
              {promo.badge}
            </div>
            <div className={cx("shrink-0 text-right text-[12px] leading-snug", activated ? "text-white/65" : "text-ink-2")}>
              <span className="block whitespace-nowrap">{promo.schedule}</span>
              <span className="block whitespace-nowrap">
                до {new Date(promo.validUntil).toLocaleDateString("ru-RU", { day: "numeric", month: "long" })}
              </span>
            </div>
          </div>
        </div>

        {/* Линия перфорации с реальными вырезами по бокам */}
        <div className="relative flex items-center">
          <span
            aria-hidden
            className="size-5 -translate-x-2.5 rounded-full bg-canvas shadow-[inset_-2px_0_4px_rgb(18_19_22/0.07)]"
          />
          <div
            className={cx(
              "mx-1 flex-1 border-t border-dashed",
              activated ? "border-white/20" : "border-ink/18",
            )}
          />
          <span
            aria-hidden
            className="size-5 translate-x-2.5 rounded-full bg-canvas shadow-[inset_2px_0_4px_rgb(18_19_22/0.07)]"
          />
        </div>

        {/* Нижняя часть: код + настоящий QR */}
        <div className="relative flex items-center justify-between gap-4 p-5 pt-4">
          <div className="min-w-0">
            <div className={cx("text-[11px]", activated ? "text-white/55" : "text-ink-3")}>
              Покажите на кассе
            </div>
            <button
              type="button"
              onClick={copyCode}
              className="press mt-1 inline-flex items-center gap-2 text-left"
            >
              <span className="t-mono text-[16.5px] font-semibold tracking-[0.06em]">{code}</span>
              <Copy className={cx("size-3.5", activated ? "text-white/55" : "text-ink-3")} />
            </button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              transition={spring.snappy}
              onClick={() => {
                haptic(12);
                toggleActivated();
              }}
              className={cx(
                "mt-3 inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold transition-colors",
                activated
                  ? "bg-live text-white"
                  : "bg-ink text-white",
              )}
            >
              {activated ? (
                <>
                  <Check className="size-3.5" strokeWidth={2.4} /> Готов к сканированию
                </>
              ) : (
                "Активировать купон"
              )}
            </motion.button>
          </div>

          {/* Настоящий SVG QR-код */}
          <div className="shrink-0 rounded-[14px] bg-white p-2 shadow-[0_4px_12px_-4px_rgb(18_19_22/0.16)]">
            <svg
              viewBox={`-1 -1 ${qr.size + 2} ${qr.size + 2}`}
              className="size-[74px]"
              role="img"
              aria-label={`QR-код ${code}`}
            >
              <rect x="-1" y="-1" width={qr.size + 2} height={qr.size + 2} fill="#ffffff" />
              <path d={qr.d} fill="#121316" />
            </svg>
          </div>
        </div>
      </motion.div>

      {/* Apple Wallet Geofencing Pass — напоминает на экране блокировки в 300 м от заведения */}
      <button
        type="button"
        onClick={() => {
          haptic(10);
          actions.setWalletPassAdded();
          toast({
            title: "Купон добавлен в Apple Wallet",
            body: `Напомнит на экране блокировки, когда вы будете в 300 м от ${venue.name}`,
          });
        }}
        className="press mt-2.5 flex w-full items-center justify-between gap-2 rounded-[18px] bg-surface px-3.5 py-2.5 text-left shadow-[var(--shadow-hairline)]"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-ink text-white">
            <Smartphone className="size-4" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-semibold text-ink">
              {walletAdded ? "В Apple Wallet · гео-триггер активен" : "Добавить в Apple Wallet"}
            </span>
            <span className="flex items-center gap-1 truncate text-[11.5px] text-ink-3">
              <MapPin className="size-3 shrink-0" /> Напомнит в 300 м от {venue.name}
            </span>
          </span>
        </span>
        {walletAdded && <Check className="size-4 shrink-0 text-live" strokeWidth={2.4} />}
      </button>
    </div>
  );
}
