import { AnimatePresence, motion } from "motion/react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Route, Routes, useLocation } from "react-router";
import { BottomNav } from "@/components/BottomNav";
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

  useEffect(() => {
    setMounted((m) => (m.includes(activeTab) ? m : [...m, activeTab]));
  }, [activeTab]);

  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  const overlayKey = isTab ? null : location.pathname;

  return (
    <div className="flex h-[100dvh] w-full items-stretch justify-center md:items-center md:py-6">
      <div
        id="app-frame"
        className="relative h-full w-full max-w-[440px] overflow-hidden bg-canvas md:h-[min(920px,100%)] md:rounded-[44px] md:shadow-[0_40px_120px_-40px_rgb(17_18_20/0.45),0_0_0_10px_#111214]"
      >
        {/* Вкладки живут постоянно — карта не пересоздаётся, лента хранит скролл */}
        {mounted.map((p) => (
          <motion.div
            key={p}
            className={cx("absolute inset-0", p === activeTab ? "z-10" : "pointer-events-none z-0")}
            initial={false}
            animate={{ opacity: p === activeTab ? 1 : 0, scale: p === activeTab ? 1 : 0.985 }}
            transition={{ duration: 0.22 }}
            aria-hidden={p !== activeTab}
          >
            {p === "/" && <Feed />}
            {p === "/map" && (
              <Suspense fallback={<div className="skeleton size-full" />}>
                <MapScreen active={activeTab === "/map" && isTab} />
              </Suspense>
            )}
            {p === "/saved" && <Saved />}
            {p === "/profile" && <Profile />}
          </motion.div>
        ))}

        <BottomNav active={activeTab} />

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
