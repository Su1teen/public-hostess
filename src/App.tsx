import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Route, Routes, useLocation } from "react-router";
import { AiSheet } from "@/components/AiSheet";
import { BottomNav } from "@/components/BottomNav";
import { subscribeOverlayDepth } from "@/components/PageShell";
import { ToastHost } from "@/components/ui";
import { Splash } from "@/components/Splash";
import { Feed } from "@/screens/Feed";
import { PromoPage } from "@/screens/PromoPage";
import { VenuePage } from "@/screens/VenuePage";
import { Saved } from "@/screens/Saved";
import { Profile } from "@/screens/Profile";
import { Notifications } from "@/screens/Notifications";
import { BusinessList } from "@/screens/Business";
import { cx } from "@/lib/utils";

const MapScreen = lazy(() => import("@/screens/MapScreen"));
const Studio = lazy(() => import("@/screens/studio/Studio"));

const TAB_PATHS = ["/", "/map", "/saved", "/profile"];

export default function App() {
  const location = useLocation();
  const isTab = TAB_PATHS.includes(location.pathname);
  const lastTab = useRef("/");
  if (isTab) lastTab.current = location.pathname;
  const activeTab = lastTab.current;
  const [mounted, setMounted] = useState<string[]>([activeTab]);
  const [splash, setSplash] = useState(() => !sessionStorage.getItem("ph.splash"));
  const [mapNavHidden, setMapNavHidden] = useState(false);
  const [aiSheet, setAiSheet] = useState<{ open: boolean; query?: string }>({ open: false });

  const openAi = useCallback((query?: string) => {
    setAiSheet({ open: true, query });
  }, []);

  // Spatial Depth Dimming: задний экран уходит в scale(0.94) + скругление при открытии оверлея.
  // Важно: в покое (depth === 0) снимаем transform и will-change, чтобы не создавать Backdrop Root
  // и не отключать backdrop-filter у BottomNav на iOS Safari и Android Chrome.
  const rawDepth = useMotionValue(0);
  const depth = useSpring(rawDepth, { stiffness: 360, damping: 36 });
  const bgScale = useTransform(depth, [0, 1], [1, 0.945]);
  const bgRadius = useTransform(depth, [0, 1], [0, 26]);
  const bgDimOpacity = useTransform(depth, [0, 1], [0, 0.22]);
  const [depthActive, setDepthActive] = useState(false);

  useEffect(() => {
    const unsubDepth = subscribeOverlayDepth((p) => {
      if (p > 0.002) setDepthActive(true);
      rawDepth.set(p);
    });
    const unsubSpring = depth.on("change", (v) => {
      if (v > 0.002) setDepthActive(true);
      else if (rawDepth.get() <= 0.002) setDepthActive(false);
    });
    return () => {
      unsubDepth();
      unsubSpring();
    };
  }, [rawDepth, depth]);
  useEffect(() => {
    if (isTab) rawDepth.set(0);
    else setDepthActive(true);
  }, [isTab, rawDepth]);

  useEffect(() => {
    setMounted((m) => (m.includes(activeTab) ? m : [...m, activeTab]));
  }, [activeTab]);

  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  const overlayKey = isTab ? null : location.pathname;
  const hideNav = !isTab || (activeTab === "/map" && mapNavHidden);

  return (
    <div className="flex h-[100dvh] w-full items-stretch justify-center md:items-center md:py-5">
      <div
        id="app-frame"
        className="relative h-full w-full max-w-[430px] overflow-hidden bg-ink md:h-[min(900px,100%)] md:rounded-[44px] md:shadow-[0_38px_110px_-34px_rgb(18_19_22/0.42),0_0_0_9px_#121316]"
      >
        {/* Базовый слой вкладок с Spatial Depth Dimming */}
        <motion.div
          className={cx("relative size-full overflow-hidden bg-canvas", depthActive && "will-change-transform")}
          style={depthActive ? { scale: bgScale, borderRadius: bgRadius } : undefined}
        >
          {mounted.map((p) => (
            <motion.div
              key={p}
              className={cx("absolute inset-0 bg-canvas", p === activeTab ? "z-10" : "pointer-events-none z-0")}
              initial={false}
              animate={{ opacity: p === activeTab ? 1 : 0 }}
              transition={{ duration: 0.18 }}
              aria-hidden={p !== activeTab}
            >
              {p === "/" && <Feed onOpenAi={openAi} />}
              {p === "/map" && (
                <Suspense fallback={<div className="skeleton size-full" />}>
                  <MapScreen
                    active={activeTab === "/map" && isTab}
                    onNavHideChange={setMapNavHidden}
                    onOpenAi={openAi}
                  />
                </Suspense>
              )}
              {p === "/saved" && <Saved />}
              {p === "/profile" && <Profile />}
            </motion.div>
          ))}

          <BottomNav active={activeTab} hidden={hideNav} onOpenAi={() => openAi()} />

          {/* Мягкое оптическое затемнение при открытом оверлее */}
          {depthActive && (
            <motion.div
              aria-hidden
              className="pointer-events-none absolute inset-0 z-[60] bg-ink"
              style={{ opacity: bgDimOpacity }}
            />
          )}
        </motion.div>

        <AnimatePresence>
          {overlayKey && (
            <Routes location={location} key={overlayKey}>
              <Route path="/promo/:id" element={<PromoPage />} />
              <Route path="/venue/:id" element={<VenuePage />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/business" element={<BusinessList />} />
              <Route
                path="/business/:id"
                element={
                  <Suspense fallback={<div className="absolute inset-0 z-[80] bg-canvas" />}>
                    <Studio />
                  </Suspense>
                }
              />
              <Route path="*" element={null} />
            </Routes>
          )}
        </AnimatePresence>

        <ToastHost />
        <AiSheet
          open={aiSheet.open}
          initialQuery={aiSheet.query}
          onClose={() => setAiSheet({ open: false })}
        />
        <AnimatePresence>
          {splash && (
            <Splash
              onDone={() => {
                sessionStorage.setItem("ph.splash", "1");
                setSplash(false);
              }}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
