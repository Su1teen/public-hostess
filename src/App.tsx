import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Route, Routes, useLocation, useNavigate } from "react-router";
import { AiSheet } from "@/components/AiSheet";
import { BottomNav } from "@/components/BottomNav";
import { BusinessNav } from "@/components/BusinessNav";
import { RoleGate } from "@/components/RoleGate";
import { subscribeOverlayDepth } from "@/components/PageShell";
import { ToastHost } from "@/components/ui";
import { Splash } from "@/components/Splash";
import { Feed } from "@/screens/Feed";
import { PromoPage } from "@/screens/PromoPage";
import { VenuePage } from "@/screens/VenuePage";
import { Saved } from "@/screens/Saved";
import { Profile } from "@/screens/Profile";
import { Notifications } from "@/screens/Notifications";
import { History } from "@/screens/History";
import { BookingConfirm } from "@/screens/BookingConfirm";
import { BusinessList } from "@/screens/Business";
import { BusinessFeed } from "@/screens/biz/BusinessFeed";
import { BusinessCreatives } from "@/screens/biz/BusinessCreatives";
import { BusinessAnalytics } from "@/screens/biz/BusinessAnalytics";
import { BusinessProfile } from "@/screens/biz/BusinessProfile";
import { BusinessAiSheet } from "@/screens/biz/BusinessAiSheet";
import { actions, userStore } from "@/lib/store";
import { cx } from "@/lib/utils";
import { useLikeReminders } from "@/lib/reminders";

const MapScreen = lazy(() => import("@/screens/MapScreen"));
const Studio = lazy(() => import("@/screens/studio/Studio"));

const GUEST_TABS = ["/", "/map", "/saved", "/profile"];
const BIZ_TABS = ["/biz", "/biz/creatives", "/biz/analytics", "/biz/profile"];

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const role = userStore.use((s) => s.role);

  const isBizRoute = BIZ_TABS.includes(location.pathname);
  const isGuestTab = GUEST_TABS.includes(location.pathname);
  const isTab = isGuestTab || isBizRoute;

  // Режим определяется прямо по маршруту (никакой гонки эффектов при переключении Бизнес ↔ Гость!)
  const isBizMode = isBizRoute;

  const lastGuestTab = useRef("/");
  if (isGuestTab) lastGuestTab.current = location.pathname;
  const activeGuestTab = lastGuestTab.current;

  const lastBizTab = useRef("/biz");
  if (isBizRoute) lastBizTab.current = location.pathname;
  const activeBizTab = lastBizTab.current;

  const [mountedGuest, setMountedGuest] = useState<string[]>([activeGuestTab]);
  const [mountedBiz, setMountedBiz] = useState<string[]>(["/biz"]);
  const [splash, setSplash] = useState(() => !sessionStorage.getItem("ph.splash"));
  const [mapNavHidden, setMapNavHidden] = useState(false);

  const [aiSheet, setAiSheet] = useState<{ open: boolean; query?: string }>({ open: false });
  const [bizAiSheet, setBizAiSheet] = useState<{ open: boolean; scenario?: string }>({ open: false });
  const [creativeSeed, setCreativeSeed] = useState<{ headline?: string; badge?: string }>({});

  const openAi = useCallback((query?: string) => {
    setAiSheet({ open: true, query });
  }, []);

  const openBizAi = useCallback((scenario?: string) => {
    setBizAiSheet({ open: true, scenario });
  }, []);

  // Только при первом старте: если в localStorage сохранена роль "business" и открыли "/", переходим в /biz.
  const initialRedirectDone = useRef(false);
  useEffect(() => {
    if (initialRedirectDone.current) return;
    initialRedirectDone.current = true;
    if (role === "business" && location.pathname === "/") {
      navigate("/biz", { replace: true });
    } else if (role === null && isBizRoute) {
      actions.setRole("business");
    }
  }, [role, location.pathname, isBizRoute, navigate]);

  // Spatial Depth Dimming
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
    setMountedGuest((m) => (m.includes(activeGuestTab) ? m : [...m, activeGuestTab]));
  }, [activeGuestTab]);

  useEffect(() => {
    setMountedBiz((m) => (m.includes(activeBizTab) ? m : [...m, activeBizTab]));
  }, [activeBizTab]);

  // Напоминания об истекающих лайкнутых акциях (только в гостевом режиме, после заставки)
  useLikeReminders(!splash && role === "guest");

  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  const overlayKey = isTab ? null : location.pathname;
  const hideGuestNav = !isTab || (activeGuestTab === "/map" && mapNavHidden);
  const isConfirmDeepLink = location.pathname.startsWith("/booking/confirm/");
  const showRoleGate = !splash && role === null && !isConfirmDeepLink && !isBizRoute;

  return (
    <div className="flex h-[100dvh] w-full items-stretch justify-center md:items-center md:py-5">
      <div
        id="app-frame"
        className="relative h-full w-full max-w-[430px] overflow-hidden bg-ink md:h-[min(900px,100%)] md:rounded-[44px] md:shadow-[0_38px_110px_-34px_rgb(18_19_22/0.42),0_0_0_9px_#121316]"
      >
        {/* Базовый слой вкладок (Гость или Бизнес) */}
        <motion.div
          className={cx("relative size-full overflow-hidden bg-canvas", depthActive && "will-change-transform")}
          style={depthActive ? { scale: bgScale, borderRadius: bgRadius } : undefined}
        >
          {isBizMode ? (
            <>
              {mountedBiz.map((p) => (
                <motion.div
                  key={p}
                  className={cx("absolute inset-0 bg-canvas", p === activeBizTab ? "z-10" : "pointer-events-none z-0")}
                  initial={false}
                  animate={{ opacity: p === activeBizTab ? 1 : 0 }}
                  transition={{ duration: 0.18 }}
                  aria-hidden={p !== activeBizTab}
                >
                  {p === "/biz" && <BusinessFeed onOpenAi={() => openBizAi()} />}
                  {p === "/biz/creatives" && (
                    <BusinessCreatives
                      onOpenAi={openBizAi}
                      seedHeadline={creativeSeed.headline}
                      seedBadge={creativeSeed.badge}
                      onClearSeed={() => setCreativeSeed({})}
                    />
                  )}
                  {p === "/biz/analytics" && <BusinessAnalytics />}
                  {p === "/biz/profile" && <BusinessProfile />}
                </motion.div>
              ))}
              {isTab && <BusinessNav active={activeBizTab} onOpenAi={() => openBizAi()} />}
            </>
          ) : (
            <>
              {mountedGuest.map((p) => (
                <motion.div
                  key={p}
                  className={cx("absolute inset-0 bg-canvas", p === activeGuestTab ? "z-10" : "pointer-events-none z-0")}
                  initial={false}
                  animate={{ opacity: p === activeGuestTab ? 1 : 0 }}
                  transition={{ duration: 0.18 }}
                  aria-hidden={p !== activeGuestTab}
                >
                  {p === "/" && <Feed onOpenAi={openAi} />}
                  {p === "/map" && (
                    <Suspense fallback={<div className="skeleton size-full" />}>
                      <MapScreen
                        active={activeGuestTab === "/map" && isTab}
                        onNavHideChange={setMapNavHidden}
                        onOpenAi={openAi}
                      />
                    </Suspense>
                  )}
                  {p === "/saved" && <Saved />}
                  {p === "/profile" && <Profile />}
                </motion.div>
              ))}
              <BottomNav active={activeGuestTab} hidden={hideGuestNav} onOpenAi={() => openAi()} />
            </>
          )}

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
              <Route path="/history" element={<History />} />
              <Route path="/booking/confirm/:bookingId" element={<BookingConfirm />} />
              {/* Hostess Studio в гостевом режиме оставлен неизменным как референс */}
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

        <BusinessAiSheet
          open={bizAiSheet.open}
          initialScenario={bizAiSheet.scenario}
          onClose={() => setBizAiSheet({ open: false })}
          onCreateCreative={(headline, badge) => {
            setCreativeSeed({ headline, badge });
            navigate("/biz/creatives");
          }}
          onOpenComposer={() => navigate("/biz/creatives?create=post")}
        />

        <AnimatePresence>
          {showRoleGate && (
            <RoleGate
              onSelect={(r) => {
                actions.setRole(r);
                navigate(r === "business" ? "/biz" : "/", { replace: true });
              }}
            />
          )}
        </AnimatePresence>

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
