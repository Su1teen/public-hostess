import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Route, Routes, useLocation } from "react-router";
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
import { BusinessList, BusinessVenue } from "@/screens/Business";
import { cx } from "@/lib/utils";

const MapScreen = lazy(() => import("@/screens/MapScreen"));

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

  // Spatial Depth Dimming: задний экран уходит в scale(0.94) + скругление при открытии оверлея
  const rawDepth = useMotionValue(0);
  const depth = useSpring(rawDepth, { stiffness: 360, damping: 36 });
  const bgScale = useTransform(depth, [0, 1], [1, 0.945]);
  const bgRadius = useTransform(depth, [0, 1], [0, 26]);
  const bgDimOpacity = useTransform(depth, [0, 1], [0, 0.22]);

  useEffect(() => subscribeOverlayDepth((p) => rawDepth.set(p)), [rawDepth]);
  useEffect(() => {
    if (isTab) rawDepth.set(0);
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
          className="relative size-full overflow-hidden bg-canvas will-change-transform"
          style={{ scale: bgScale, borderRadius: bgRadius }}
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
              {p === "/" && <Feed />}
              {p === "/map" && (
                <Suspense fallback={<div className="skeleton size-full" />}>
                  <MapScreen active={activeTab === "/map" && isTab} onNavHideChange={setMapNavHidden} />
                </Suspense>
              )}
              {p === "/saved" && <Saved />}
              {p === "/profile" && <Profile />}
            </motion.div>
          ))}

          <BottomNav active={activeTab} hidden={hideNav} />

          {/* Мягкое оптическое затемнение при открытом оверлее */}
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-0 z-[60] bg-ink"
            style={{ opacity: bgDimOpacity }}
          />
        </motion.div>

        <AnimatePresence>
          {overlayKey && (
            <Routes location={location} key={overlayKey}>
              <Route path="/promo/:id" element={<PromoPage />} />
              <Route path="/venue/:id" element={<VenuePage />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/business" element={<BusinessList />} />
              <Route path="/business/:id" element={<BusinessVenue />} />
              <Route path="*" element={null} />
            </Routes>
          )}
        </AnimatePresence>

        <ToastHost />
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
