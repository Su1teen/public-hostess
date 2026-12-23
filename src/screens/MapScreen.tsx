import mapboxgl from "mapbox-gl";
import { AnimatePresence, animate, motion, useDragControls, useMotionValue } from "motion/react";
import {
  ArrowUp,
  Bookmark,
  ChevronRight,
  Check,
  Heart,
  Layers,
  LocateFixed,
  Package,
  RotateCcw,
  Search,
  Route,
  Send,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { promosOfVenue } from "@/data/promos";
import { venueById, venues } from "@/data/venues";
import { categories, categoryById, CITY_CENTER, districtById, districts, friends, USER_LOCATION } from "@/data/meta";
import { eveningDrops } from "@/data/experiences";
import { sized } from "@/data/images";
import type { CategoryId, EveningDrop, Friend, Promo, Venue } from "@/data/types";
import { DropSheet } from "@/components/EveningDrops";
import { TILE_ART } from "@/components/CategoryTiles";
import { SearchSheet } from "@/components/SearchSheet";
import {
  AiMark,
  AppPortal,
  ICON_STROKE,
  Img,
  LiveChip,
  MapChip,
  ProgressiveBlur,
  SubscribeButton,
  VenueAvatar,
  spring,
  toast,
  useOpen,
} from "@/components/ui";
import { AiWelcome, GUEST_SKILLS } from "@/components/AiWelcome";
import { askConcierge, type ConciergeAnswer } from "@/lib/ai";
import { track } from "@/lib/analytics";
import { actions } from "@/lib/store";
import { cx, distanceKm, haptic, kmLabel, plural, promoNow, shareLink, tenge } from "@/lib/utils";
import { MAPBOX_TOKEN } from "@/lib/map";

type Mode = "promos" | "districts";
/** Быстрые фильтры внутри выбранного раздела (как «Рядом / Открыто» в 2ГИС). */
type Quick = "live" | "near" | "top";
const QUICK: { id: Quick; label: string }[] = [
  { id: "live", label: "Действует сейчас" },
  { id: "near", label: "До 2 км" },
  { id: "top", label: "Рейтинг 4,7+" },
];
type Cat = CategoryId | "date" | "drops" | null;
type Panel =
  | { t: "nearby" }
  | { t: "venue"; id: string }
  | { t: "district"; id: string }
  | { t: "friend"; id: string }
  | { t: "ai" };

const venuesWithPromos = venues.filter((v) => promosOfVenue(v.id).length);
const dropByVenueId = Object.fromEntries(eveningDrops.map((d) => [d.venueId, d])) as Record<string, EveningDrop>;

function topPromoOf(venueId: string) {
  return [...promosOfVenue(venueId)].sort((a, b) => (b.discount ?? 0) - (a.discount ?? 0))[0];
}

/** Чем выше, тем раньше место получает подпись на карте; остальные остаются точками. */
const prominence = (v: Venue) => v.rating * 2 + Math.log10(v.reviews + 10) + (v.logoDomain ? 1.5 : 0);

function matchesFilters(v: Venue, cat: Cat, quick: Quick[]) {
  if (cat === "drops") return Boolean(dropByVenueId[v.id]);
  if (cat === "date" && !v.moods.includes("date")) return false;
  if (cat && cat !== "date" && v.category !== cat) return false;
  return quick.every((q) =>
    q === "near" ? distanceKm(v.coords) <= 2 : q === "top" ? v.rating >= 4.7 : promosOfVenue(v.id).some((p) => promoNow(p).live),
  );
}

/** Лимиты, чтобы карта не превращалась в кашу: подписанные места и точки в кадре. */
const MAX_PINS = 12;
const MAX_DOTS = 45;
const DOT_GAP = 24;

export default function MapScreen({
  active,
  onNavHideChange,
  onOpenAi,
}: {
  active: boolean;
  onNavHideChange?: (hide: boolean) => void;
  onOpenAi?: (query?: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const dynamicMarkers = useRef(new Map<string, { marker: mapboxgl.Marker; sig: string }>());
  const districtMarkers = useRef<mapboxgl.Marker[]>([]);

  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<Mode>("promos");
  const [cat, setCat] = useState<Cat>(null);
  const [quick, setQuick] = useState<Quick[]>([]);
  const [showFriends, setShowFriends] = useState(false);
  const [activeDrop, setActiveDrop] = useState<EveningDrop | null>(null);
  const [panel, setPanel] = useState<Panel>({ t: "nearby" });
  const [ai, setAi] = useState<ConciergeAnswer | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();

  // Скрываем нижнюю навигацию, когда открыта карточка места, района, ИИ или шторка разделов — никакого перекрытия!
  useEffect(() => {
    onNavHideChange?.(panel.t !== "nearby" || layersOpen);
  }, [panel.t, layersOpen, onNavHideChange]);

  /* ── Геометрия шторки ──────────────────────────────────── */
  const [H, setH] = useState(800);
  const y = useMotionValue(9999);
  const dragControls = useDragControls();
  const [sab, setSab] = useState(0);
  const inSection = mode === "promos" && cat !== null && cat !== "drops" && cat !== "date";
  const snaps = useMemo(
    () => ({
      full: 54,
      half: Math.round(H * 0.44),
      // Высота peek вмещает заголовок и полные карточки карусели НАД BottomNav
      peek: Math.round(H - 344 - (inSection ? 44 : 0)),
      // mini: над BottomNav остаётся только узкая полоска — ручка + заголовок «Акции рядом»
      mini: Math.round(H - (64 + sab + 10) - 84),
    }),
    [H, sab, inSection],
  );
  type Snap = keyof typeof snaps;
  const SNAP_ORDER: Snap[] = ["full", "half", "peek", "mini"];
  const [snap, setSnap] = useState<Snap>("peek");

  const goSnap = useCallback(
    (s: Snap, velocity = 0) => {
      setSnap(s);
      animate(y, snaps[s], { ...spring.sheet, velocity });
    },
    [snaps, y],
  );

  // Реальный safe-area-inset-bottom в px (для точной высоты mini над BottomNav)
  useEffect(() => {
    const probe = document.createElement("div");
    probe.style.cssText = "position:absolute;visibility:hidden;height:env(safe-area-inset-bottom,0px)";
    document.body.appendChild(probe);
    setSab(probe.getBoundingClientRect().height);
    probe.remove();
  }, []);

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setH(e.contentRect.height));
    if (frame.current) ro.observe(frame.current);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    // Первая установка — без анимации, дальше высота меняется плавно
    if (y.get() > H * 1.5) y.set(snaps[snap]);
    else animate(y, snaps[snap], spring.sheet);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snaps]);

  const visibleSheet = () => Math.max(0, H - y.get());
  const meY = useMotionOffset(y, -58);

  const aiIds = useMemo(() => (ai ? ai.picks.map((p) => p.venue.id) : null), [ai]);

  /* ── Выбор места / района ──────────────────────────────── */
  const fly = useCallback(
    (center: [number, number], zoom = 14.3, pitch = 28) => {
      const m = map.current;
      if (!m) return;
      m.easeTo({
        center,
        zoom,
        pitch,
        duration: 900,
        padding: { top: 132, bottom: Math.min(visibleSheet(), H * 0.56), left: 0, right: 0 },
        easing: (t) => 1 - Math.pow(1 - t, 3.5),
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [H],
  );

  const selectVenue = useCallback(
    (id: string, fromPin = false) => {
      haptic(8);
      const v = venueById[id];
      if (!v) return;
      setMode("promos");
      setPanel({ t: "venue", id });
      if (fromPin) track("map_pin_click", id);
      goSnap("half");
      fly([v.coords.lng, v.coords.lat], 14.5, 32);
    },
    [fly, goSnap],
  );

  const selectDistrict = useCallback(
    (id: string) => {
      haptic(8);
      const d = districtById[id];
      if (!d) return;
      setPanel({ t: "district", id });
      goSnap("half");
      const b = new mapboxgl.LngLatBounds();
      d.shape.forEach((p) => b.extend(p));
      map.current?.fitBounds(b, {
        padding: { top: 140, bottom: H * 0.58, left: 28, right: 28 },
        pitch: 14,
        duration: 950,
      });
    },
    [H, goSnap],
  );

  const frameCity = useCallback(
    (duration = 900) => {
      const m = map.current;
      if (!m) return;
      const b = new mapboxgl.LngLatBounds();
      // Кадр по основной массе мест: единичные точки на окраинах не отдаляют карту
      const mid = (xs: number[]) => {
        const s = [...xs].sort((a, c) => a - c);
        return [s[Math.floor(s.length * 0.08)], s[Math.floor(s.length * 0.92)]];
      };
      const [w, e] = mid(venuesWithPromos.map((v) => v.coords.lng));
      const [so, no] = mid(venuesWithPromos.map((v) => v.coords.lat));
      b.extend([w, so]).extend([e, no]);
      const h = frame.current?.clientHeight ?? H;
      const peek = Math.round(h - 392);
      m.fitBounds(b, {
        padding: { top: 138, bottom: h - peek + 26, left: 32, right: 32 },
        pitch: 0,
        duration,
        maxZoom: 13.2,
      });
    },
    [H],
  );

  const selectFriend = useCallback(
    (id: string) => {
      haptic(8);
      const f = friends.find((x) => x.id === id);
      if (!f || !f.coords) return;
      setMode("promos");
      setShowFriends(true);
      setPanel({ t: "friend", id });
      goSnap("half");
      fly([f.coords.lng, f.coords.lat], 14.4, 24);
    },
    [fly, goSnap],
  );

  const latestRef = useRef({
    mode,
    cat,
    quick,
    showFriends,
    panel,
    aiIds,
    selectVenue,
    selectDistrict,
    selectFriend,
  });
  latestRef.current = { mode, cat, quick, showFriends, panel, aiIds, selectVenue, selectDistrict, selectFriend };

  /* ── Пины в духе 2ГИС: несколько подписанных мест + точки + друзья ── */
  const renderMarkers = useCallback(() => {
    const m = map.current;
    if (!m) return;
    const {
      mode: curMode,
      cat: curCat,
      quick: curQuick,
      showFriends: curFriends,
      panel: curPanel,
      aiIds: curAiIds,
    } = latestRef.current;

    // Маркеры переиспользуются по ключу: при сдвиге карты DOM не пересоздаётся и пины не мигают
    const alive = new Set<string>();
    const put = (key: string, sig: string, lngLat: [number, number], build: () => { el: HTMLElement; anchor: "bottom" | "left"; offset?: [number, number] }) => {
      alive.add(key);
      const cur = dynamicMarkers.current.get(key);
      if (cur?.sig === sig) return;
      cur?.marker.remove();
      const { el, anchor, offset } = build();
      dynamicMarkers.current.set(key, {
        sig,
        marker: new mapboxgl.Marker({ element: el, anchor, offset }).setLngLat(lngLat).addTo(m),
      });
    };
    const finish = (dots: Venue[]) => {
      dynamicMarkers.current.forEach(({ marker }, key) => {
        if (alive.has(key)) return;
        marker.remove();
        dynamicMarkers.current.delete(key);
      });
      (m.getSource("venue-dots") as mapboxgl.GeoJSONSource | undefined)?.setData({
        type: "FeatureCollection",
        features: dots.map((v) => ({
          type: "Feature",
          properties: { id: v.id },
          geometry: { type: "Point", coordinates: [v.coords.lng, v.coords.lat] },
        })),
      });
    };

    // Подписи районов видны ТОЛЬКО в режиме «Районы» без активного ИИ
    const showDistrictLabels = curMode === "districts" && !curAiIds;
    districtMarkers.current.forEach((mk) => {
      const el = mk.getElement();
      el.style.display = showDistrictLabels ? "" : "none";
      const did = el.dataset.districtId;
      el.classList.toggle("av-district--active", curPanel.t === "district" && curPanel.id === did);
    });

    // В режиме «Районы» без выбранного района пины заведений скрыты
    if (curMode === "districts" && !curAiIds && curPanel.t !== "district") return finish([]);

    const selectedId = curPanel.t === "venue" ? curPanel.id : null;
    const list = venuesWithPromos.filter((v) => {
      if (curAiIds) return curAiIds.includes(v.id);
      if (curPanel.t === "district") return v.districtId === curPanel.id;
      return matchesFilters(v, curCat, curQuick);
    });

    // Только то, что реально в кадре; выбранное место всегда первым, дальше — по заметности
    const box = m.getContainer();
    const inView = list
      .map((v) => ({ v, pt: m.project([v.coords.lng, v.coords.lat]) }))
      .filter(({ v, pt }) => v.id === selectedId || (pt.x > -20 && pt.y > -20 && pt.x < box.clientWidth + 20 && pt.y < box.clientHeight + 20))
      .sort((a, b) => Number(b.v.id === selectedId) - Number(a.v.id === selectedId) || prominence(b.v) - prominence(a.v));

    const photoPins = Boolean(curAiIds) || curCat === "drops";
    const taken: [number, number, number, number][] = [];
    const free = (x0: number, y0: number, x1: number, y1: number) =>
      taken.every(([a, b, c, d]) => x1 < a || x0 > c || y1 < b || y0 > d);
    const dotsAt: { x: number; y: number }[] = [];
    const dots: Venue[] = [];
    let pins = 0;

    for (const { v, pt } of inView) {
      const isSel = v.id === selectedId;
      const lngLat: [number, number] = [v.coords.lng, v.coords.lat];

      // Крупный фото-пин: выбранное место, подборка ИИ, вечерние боксы
      if (photoPins || isSel) {
        const top = topPromoOf(v.id);
        const drop = dropByVenueId[v.id];
        const isDropMode = curCat === "drops" && Boolean(drop);
        const st = promoNow(top);
        const aiIdx = curAiIds ? curAiIds.indexOf(v.id) : -1;
        taken.push([pt.x - 48, pt.y - 96, pt.x + 48, pt.y + 26]);
        put(`v-${v.id}`, `photo|${isSel}|${aiIdx}|${isDropMode}`, lngLat, () => {
          const wrap = document.createElement("div");
          wrap.className = cx("av-pin-wrap", isSel && "av-pin-wrap--sel", aiIdx >= 0 && "av-pin-wrap--ai");
          const pin = document.createElement("button");
          pin.type = "button";
          pin.className = cx("av-pin", isSel && "av-pin--sel", aiIdx >= 0 && "av-pin--ai");
          pin.setAttribute("aria-label", `${v.name} — ${isDropMode ? `${drop.leftBoxes} боксов` : top.badge}`);
          pin.innerHTML = `
            <span class="av-pin__frame">
              ${aiIdx === 0 ? '<span class="av-pin__halo"></span>' : ""}
              ${aiIdx >= 0 ? `<span class="av-pin__num">${aiIdx + 1}</span>` : ""}
              <img src="${sized(isDropMode ? drop.photo : top.photo, isSel ? 180 : 120, isSel ? 180 : 120)}" alt="" />
              <span class="av-pin__badge ${isDropMode ? "av-pin__badge--drop" : st.live ? "av-pin__badge--live" : ""}">${
                isDropMode ? `${drop.leftBoxes} шт` : top.badge
              }</span>
            </span>
            <span class="av-pin__label">${v.name}</span>
          `;
          pin.addEventListener("click", (e) => {
            e.stopPropagation();
            if (isDropMode && drop) {
              haptic(8);
              setActiveDrop(drop);
            } else {
              latestRef.current.selectVenue(v.id, true);
            }
          });
          wrap.appendChild(pin);
          return { el: wrap, anchor: "bottom", offset: [0, -4] };
        });
        continue;
      }

      // Подписанный пин: логотип и название справа, если вокруг есть место
      const labelW = Math.min(118, v.name.length * 7 + 8);
      const rect: [number, number, number, number] = [pt.x - 22, pt.y - 22, pt.x + 24 + labelW, pt.y + 22];
      if (pins < MAX_PINS && free(...rect) && dotsAt.every((d) => d.x < rect[0] || d.x > rect[2] || d.y < rect[1] || d.y > rect[3])) {
        pins += 1;
        taken.push(rect);
        put(`v-${v.id}`, "logo", lngLat, () => ({ el: buildVenuePin(v, () => latestRef.current.selectVenue(v.id, true)), anchor: "left", offset: [-18, 0] }));
        continue;
      }

      // Остальные — маленькие точки с минимальным расстоянием; скрытые проявятся при приближении
      if (
        dots.length < MAX_DOTS &&
        free(pt.x - 8, pt.y - 8, pt.x + 8, pt.y + 8) &&
        dotsAt.every((d) => Math.hypot(d.x - pt.x, d.y - pt.y) >= DOT_GAP)
      ) {
        dotsAt.push(pt);
        dots.push(v);
      }
    }

    // Слой «Друзья на карте» (Hostess Elite Social поверх настоящей Mapbox!)
    if (curFriends) {
      const selectedFriendId = curPanel.t === "friend" ? curPanel.id : null;
      friends
        .filter((f) => f.online && f.coords)
        .forEach((f) => {
          put(`f-${f.id}`, String(selectedFriendId === f.id), [f.coords!.lng, f.coords!.lat], () => {
            const el = document.createElement("button");
            el.type = "button";
            el.className = "av-friend";
            el.setAttribute("aria-label", `${f.name} — ${f.status ?? "онлайн"}`);
            el.innerHTML = `
              <span class="av-friend__ring ${selectedFriendId === f.id ? "av-friend__ring--sel" : ""}">
                <img src="${sized(f.avatar, 88, 88)}" alt="" />
                <span class="av-friend__dot"></span>
              </span>
              <span class="av-friend__tag">${f.name}</span>
            `;
            el.addEventListener("click", (e) => {
              e.stopPropagation();
              latestRef.current.selectFriend(f.id);
            });
            return { el, anchor: "bottom" };
          });
        });
    }
    finish(dots);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── Инициализация Mapbox (пастельный Авиасейлс + 3D здания) ── */
  useEffect(() => {
    if (!container.current || map.current || !MAPBOX_TOKEN) return;
    mapboxgl.accessToken = MAPBOX_TOKEN;
    const m = new mapboxgl.Map({
      container: container.current,
      style: "mapbox://styles/mapbox/light-v11",
      center: [CITY_CENTER.lng, CITY_CENTER.lat - 0.015],
      zoom: 11.7,
      attributionControl: false,
      pitchWithRotate: false,
      dragRotate: false,
      language: "ru",
    });
    m.touchZoomRotate.disableRotation();
    m.addControl(new mapboxgl.AttributionControl({ compact: true }), "bottom-left");
    map.current = m;

    m.on("load", () => {
      paintAviasalesBase(m);
      addDistrictLayers(m);
      addAiRouteLayer(m);
      addVenueDots(m);
      addUserDot(m);
      buildDistrictLabels(m);
      setReady(true);
      // Карту могли открыть сразу с маршрутом ИИ или местом — тогда показываем их, а не весь город
      const { aiIds: ids, panel: p } = latestRef.current;
      if (ids?.length) fitVenues(ids);
      else if (p.t === "venue") latestRef.current.selectVenue(p.id);
      else frameCity(1000);
    });

    m.on("moveend", () => renderMarkers());

    m.on("click", (e) => {
      // Точка маленькая, поэтому ловим касание с запасом под палец и берём ближайшую
      const { x, y: py } = e.point;
      const near = m
        .queryRenderedFeatures([[x - 16, py - 16], [x + 16, py + 16]], { layers: ["venue-dots"] })
        .map((ft) => String((ft as unknown as { properties?: { id?: string } }).properties?.id))
        .filter((id) => venueById[id])
        .map((id) => {
          const p = m.project([venueById[id].coords.lng, venueById[id].coords.lat]);
          return { id, d: Math.hypot(p.x - x, p.y - py) };
        })
        .sort((a, b) => a.d - b.d)[0];
      if (near) {
        latestRef.current.selectVenue(near.id, true);
        return;
      }
      const f = m.queryRenderedFeatures(e.point, { layers: ["districts-fill"] })[0];
      if (f && latestRef.current.mode === "districts") {
        latestRef.current.selectDistrict(String((f as unknown as { properties?: { id?: string } }).properties?.id));
      } else if (latestRef.current.panel.t === "venue") {
        setPanel(latestRef.current.aiIds ? { t: "ai" } : { t: "nearby" });
      }
    });

    return () => {
      dynamicMarkers.current.forEach(({ marker }) => marker.remove());
      dynamicMarkers.current.clear();
      districtMarkers.current.forEach((mk) => mk.remove());
      m.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (active) setTimeout(() => map.current?.resize(), 60);
  }, [active]);

  /* ?ai=1 → открыть ИИ, ?ai_q=... → маршрут ИИ на карте, ?friends=1 → слой друзей, ?venue=id → место */
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const aiQ = q.get("ai_q");
    const vid = q.get("venue");
    if (aiQ) {
      const ans = askConcierge(aiQ);
      setPanel({ t: "ai" });
      onAiAnswer(ans);
      navigate("/map", { replace: true });
    } else if (q.get("ai") === "1") {
      openAi();
      navigate("/map", { replace: true });
    } else if (q.get("friends") === "1") {
      setShowFriends(true);
      setMode("promos");
      navigate("/map", { replace: true });
    } else if (vid && venueById[vid]) {
      selectVenue(vid);
      navigate("/map", { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search]);

  function paintAviasalesBase(m: mapboxgl.Map) {
    const set = (layer: string, prop: string, value: unknown) => {
      if (m.getLayer(layer)) m.setPaintProperty(layer, prop as never, value as never);
    };
    // Чистая светлая пастельная палитра как на скринах Авиасейлс
    set("land", "background-color", "#faf9f5");
    set("water", "fill-color", "#bae3f8");
    set("waterway", "line-color", "#bae3f8");
    set("landuse", "fill-color", ["match", ["get", "class"], "park", "#d3eedb", "grass", "#ddf2e3", "#f3f1eb"]);
    set("national-park", "fill-color", "#d3eedb");

    const layers = m.getStyle().layers ?? [];
    for (const l of layers) {
      if (l.id.startsWith("poi-label") || l.id.startsWith("transit")) {
        m.setLayoutProperty(l.id, "visibility", "none");
      }
      if (l.type === "line" && (l.id.startsWith("road") || l.id.startsWith("bridge") || l.id.startsWith("tunnel")) && !l.id.includes("case")) {
        m.setPaintProperty(l.id, "line-color", "#ffffff");
      }
      if (l.type === "line" && /^(road|bridge|tunnel).*case/.test(l.id)) {
        m.setPaintProperty(l.id, "line-color", "#e8e5de");
      }
      if (l.type === "fill" && l.id.startsWith("building")) {
        m.setPaintProperty(l.id, "fill-color", "#eeece6");
      }
      if (l.type === "symbol" && (l.id.includes("label") || l.id.includes("place"))) {
        try {
          m.setPaintProperty(l.id, "text-color", "#8f939c");
          m.setPaintProperty(l.id, "text-halo-color", "#faf9f5");
        } catch {
          /* noop */
        }
      }
    }

    // Деликатные 3D-здания при зуме > 13.8 (эффект 2GIS / Apple Maps)
    const labelLayerId = layers.find((l) => l.type === "symbol" && l.layout && "text-field" in l.layout)?.id;
    if (m.getSource("composite") && !m.getLayer("av-3d-buildings")) {
      try {
        m.addLayer(
          {
            id: "av-3d-buildings",
            source: "composite",
            "source-layer": "building",
            filter: ["==", "extrude", "true"],
            type: "fill-extrusion",
            minzoom: 13.8,
            paint: {
              "fill-extrusion-color": "#e9e5dc",
              "fill-extrusion-height": ["interpolate", ["linear"], ["zoom"], 13.8, 0, 15.2, ["get", "height"]],
              "fill-extrusion-base": ["get", "min_height"],
              "fill-extrusion-opacity": ["interpolate", ["linear"], ["zoom"], 13.8, 0, 14.8, 0.72],
            },
          },
          labelLayerId,
        );
      } catch {
        /* noop */
      }
    }
  }

  function addDistrictLayers(m: mapboxgl.Map) {
    m.addSource("districts", {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: districts.map((d) => ({
          type: "Feature",
          properties: { id: d.id, color: d.color },
          geometry: { type: "Polygon", coordinates: [d.shape] },
        })),
      },
    });
    const firstRoad = (m.getStyle().layers ?? []).find((l) => l.type === "line" && /^(road|tunnel|bridge)/.test(l.id))?.id;
    m.addLayer(
      {
        id: "districts-fill",
        type: "fill",
        source: "districts",
        paint: {
          "fill-color": ["get", "color"],
          "fill-opacity": 0.2,
          "fill-opacity-transition": { duration: 400 },
        },
      },
      firstRoad,
    );
    m.addLayer(
      {
        id: "districts-outline",
        type: "line",
        source: "districts",
        paint: {
          "line-color": ["get", "color"],
          "line-width": 1.5,
          "line-opacity": 0.35,
        },
      },
      firstRoad,
    );
  }

  function addAiRouteLayer(m: mapboxgl.Map) {
    m.addSource("ai-route", {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] },
    });
    m.addLayer({
      id: "ai-route-line",
      type: "line",
      source: "ai-route",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#2754d4",
        "line-width": 3,
        "line-dasharray": [1.5, 2.2],
        "line-opacity": 0.78,
      },
    });
  }

  /** Точки мест рисует сама карта (GL-слой), а не сотни DOM-элементов. */
  function addVenueDots(m: mapboxgl.Map) {
    m.addSource("venue-dots", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    m.addLayer({
      id: "venue-dots",
      type: "circle",
      source: "venue-dots",
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 4.5, 15, 6.5],
        "circle-color": "#800020",
        "circle-stroke-color": "#ffffff",
        "circle-stroke-width": 2,
      },
    });
  }

  function addUserDot(m: mapboxgl.Map) {
    const el = document.createElement("div");
    el.className = "av-me";
    el.setAttribute("aria-label", "Ваша геопозиция");
    new mapboxgl.Marker({ element: el }).setLngLat([USER_LOCATION.lng, USER_LOCATION.lat]).addTo(m);
  }

  function buildDistrictLabels(m: mapboxgl.Map) {
    districts.forEach((d) => {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "av-district";
      el.dataset.districtId = d.id;
      el.style.setProperty("--c", d.color);
      el.textContent = d.name;
      el.style.display = "none";
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        latestRef.current.selectDistrict(d.id);
      });
      districtMarkers.current.push(
        new mapboxgl.Marker({ element: el }).setLngLat([d.labelAt.lng, d.labelAt.lat]).addTo(m),
      );
    });
  }

  /* ── Синхронизация слоёв карты, маршрута ИИ и маркеров ── */
  useEffect(() => {
    if (!ready || !map.current) return;
    const m = map.current;
    renderMarkers();

    // Прозрачность районов
    if (m.getLayer("districts-fill")) {
      const baseOpacity =
        panel.t === "district"
          ? ["case", ["==", ["get", "id"], panel.id], 0.5, 0.1]
          : mode === "districts" && !aiIds
            ? 0.42
            : 0;
      m.setPaintProperty("districts-fill", "fill-opacity", baseOpacity as never);
      m.setPaintProperty("districts-outline", "line-opacity", mode === "districts" && !aiIds ? 0.65 : panel.t === "district" ? 0.3 : 0);
    }

    // Линия маршрута вечера ИИ (1 → 2 → 3)
    const routeSrc = m.getSource("ai-route") as mapboxgl.GeoJSONSource | undefined;
    if (routeSrc) {
      if (ai && ai.picks.length >= 2) {
        routeSrc.setData({
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              properties: {},
              geometry: {
                type: "LineString",
                coordinates: ai.picks.map((p) => [p.venue.coords.lng, p.venue.coords.lat]),
              },
            },
          ],
        });
      } else {
        routeSrc.setData({ type: "FeatureCollection", features: [] });
      }
    }
  }, [ready, mode, cat, quick, showFriends, panel, ai, aiIds, renderMarkers]);

  function openAi() {
    setMode("promos");
    setPanel({ t: "ai" });
    goSnap("full");
  }

  function resetAll() {
    setAi(null);
    setMode("promos");
    setPanel({ t: "nearby" });
    goSnap("peek");
    frameCity(800);
  }

  function onAiAnswer(ans: ConciergeAnswer) {
    setMode("promos"); // Гарантируем показ пронумерованных пинов ИИ на карте!
    setAi(ans);
    ans.picks.forEach((p) => track("ai_suggested", p.venue.id, { promoId: p.promo.id }));
    goSnap("half");
    setTimeout(() => fitVenues(ans.picks.map((p) => p.venue.id)), 120);
  }

  function fitVenues(ids: string[]) {
    const h = frame.current?.clientHeight ?? H;
    const b = new mapboxgl.LngLatBounds();
    ids.forEach((id) => b.extend([venueById[id].coords.lng, venueById[id].coords.lat]));
    if (b.isEmpty()) return;
    map.current?.fitBounds(b, {
      padding: { top: 190, bottom: Math.round(h * 0.56) + 42, left: 64, right: 64 },
      maxZoom: 13.6,
      pitch: 16,
      duration: 1000,
    });
  }

  /** Раздел карты: показываем его места и, если в кадре пусто, возвращаем общий план. */
  function pickCat(next: Cat) {
    haptic(6);
    setMode("promos");
    setCat(next);
    setQuick([]);
    setAi(null);
    setPanel({ t: "nearby" });
    if (snap === "full" || snap === "half") goSnap("peek");
    const b = map.current?.getBounds();
    const visible = b && venuesWithPromos.some((v) => matchesFilters(v, next, []) && b.contains([v.coords.lng, v.coords.lat]));
    if (!visible) frameCity(700);
  }

  const layers: { id: string; label: string; hint: string; icon: React.ReactNode; on: boolean; click: () => void }[] = [
    {
      id: "drops",
      label: "Вечерние боксы",
      hint: "Остатки со смены до −66%",
      icon: <Package className="size-[18px]" strokeWidth={ICON_STROKE} />,
      on: mode === "promos" && cat === "drops" && !ai,
      click: () => pickCat(cat === "drops" ? null : "drops"),
    },
    {
      id: "date",
      label: "Для свидания",
      hint: "Красиво и спокойно на двоих",
      icon: <Heart className="size-[18px]" strokeWidth={ICON_STROKE} />,
      on: mode === "promos" && cat === "date" && !ai,
      click: () => pickCat(cat === "date" ? null : "date"),
    },
    {
      id: "districts",
      label: "Районы",
      hint: "Чем живёт каждая часть города",
      icon: <Layers className="size-[18px]" strokeWidth={ICON_STROKE} />,
      on: mode === "districts" && !ai,
      click: () => {
        const next = mode === "districts" ? "promos" : "districts";
        setCat(null);
        setQuick([]);
        setMode(next);
        setAi(null);
        setPanel({ t: "nearby" });
        if (next === "districts") {
          goSnap("peek");
          frameCity(750);
        }
      },
    },
    {
      id: "friends",
      label: "Друзья",
      hint: `${friends.filter((f) => f.online).length} сейчас в городе`,
      icon: <Users className="size-[18px]" strokeWidth={ICON_STROKE} />,
      on: showFriends && !ai,
      click: () => {
        setMode("promos");
        setShowFriends((v) => !v);
        setAi(null);
      },
    },
  ];
  const layerOn = layers.some((l) => l.on);

  const nearbyList = useMemo(() => venuesWithPromos.filter((v) => matchesFilters(v, cat, quick)), [cat, quick]);
  const nearbyTitle =
    cat === "drops" ? "Вечерние боксы" : cat === "date" ? "Для свидания" : cat ? categoryById[cat].label : "Акции рядом";

  const showLocate = snap !== "full";

  return (
    <div ref={frame} className="relative size-full overflow-hidden bg-[#faf9f5]">
      {/* Изолированный слой карты на z-0: НИ один пин или аватарка друга никогда не вылезет поверх шторки! */}
      <div className="isolate absolute inset-0 z-0 overflow-hidden">
        <div ref={container} style={{ position: "absolute", inset: 0 }} />
      </div>
      {!MAPBOX_TOKEN && (
        <div className="absolute inset-0 grid place-items-center p-8 text-center text-ink-2">
          Нет токена Mapbox: добавьте VITE_MAPBOX_TOKEN в .env.local
        </div>
      )}

      {/* Чистая верхняя шапка карты: поиск, слои и разделы */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10">
        <ProgressiveBlur edge="top" height={124} tint="#faf9f5" className="z-0" />
        <div className="pointer-events-auto relative z-10 flex items-center gap-2 px-4 pt-safe">
          <button
            type="button"
            onClick={() => {
              haptic(5);
              setSearchOpen(true);
            }}
            className="press liquid-glass flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full px-3.5 text-left"
          >
            <Search className="size-4 shrink-0 text-ink-2" strokeWidth={ICON_STROKE} />
            <span className="truncate text-[13.5px] font-medium text-ink-2">
              {ai ? `Маршрут ИИ · ${plural(ai.picks.length, ["место", "места", "мест"])}` : "Поиск на карте…"}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              haptic(6);
              setLayersOpen(true);
            }}
            aria-label="Слои карты"
            className="press liquid-glass relative grid size-10 shrink-0 place-items-center rounded-full text-ink"
          >
            <Layers className="size-[18px]" strokeWidth={ICON_STROKE} />
            {layerOn && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-[#800020] ring-2 ring-white" />}
          </button>
        </div>
        <div className="pointer-events-auto relative z-10 rail mt-2 gap-2 pb-2.5">
          <MapChip label="Все" active={mode === "promos" && !cat && !ai} onClick={() => pickCat(null)} />
          {categories.map((c) => (
            <MapChip
              key={c.id}
              label={c.label}
              icon={<img src={TILE_ART[c.id]} alt="" className="size-[22px] object-contain" />}
              active={mode === "promos" && cat === c.id && !ai}
              onClick={() => pickCat(cat === c.id ? null : c.id)}
            />
          ))}
        </div>
      </div>

      {/* Кнопка геопозиции (скрывается при full-шторке) */}
      <motion.button
        type="button"
        style={{ y: meY }}
        animate={{ opacity: showLocate ? 1 : 0, scale: showLocate ? 1 : 0.85 }}
        transition={{ duration: 0.18 }}
        onClick={() => {
          haptic(8);
          fly([USER_LOCATION.lng, USER_LOCATION.lat], 14, 0);
        }}
        aria-label="Где я"
        className={cx(
          "press liquid-glass absolute right-4 top-0 z-10 grid size-11 place-items-center rounded-full text-ink",
          !showLocate && "pointer-events-none",
        )}
      >
        <LocateFixed className="size-[19px]" strokeWidth={ICON_STROKE} />
      </motion.button>

      {/* Шторка карты */}
      <motion.div
        className="absolute inset-x-0 top-0 z-20 flex flex-col rounded-t-[28px] bg-surface shadow-[0_-1px_0_rgb(18_19_22/0.06),0_-16px_42px_-18px_rgb(18_19_22/0.24)]"
        style={{ y, height: H - snaps.full, willChange: "transform" }}
        drag="y"
        dragListener={false}
        dragControls={dragControls}
        dragConstraints={{ top: snaps.full, bottom: snaps.mini }}
        dragElastic={{ top: 0.04, bottom: 0.12 }}
        dragMomentum={false}
        onDragEnd={(_, info) => {
          const v = info.velocity.y;
          const cur = y.get();
          let best: Snap;
          if (Math.abs(v) > 420) {
            // Быстрый флик: следующая точка по направлению жеста (как в Apple Maps)
            const sorted = SNAP_ORDER.slice().sort((a, b) => snaps[a] - snaps[b]);
            best =
              v > 0
                ? (sorted.find((s) => snaps[s] > cur + 8) ?? sorted[sorted.length - 1])
                : (sorted
                    .slice()
                    .reverse()
                    .find((s) => snaps[s] < cur - 8) ?? sorted[0]);
          } else {
            const proj = cur + v * 0.12;
            best = SNAP_ORDER.reduce((a, b) => (Math.abs(snaps[b] - proj) < Math.abs(snaps[a] - proj) ? b : a));
          }
          goSnap(best, v);
        }}
      >
        {/* Зона захвата ручки; заголовок панели «Акции рядом» тоже тянет шторку */}
        <div
          className="flex h-6 shrink-0 cursor-grab touch-none items-start justify-center pt-2.5 active:cursor-grabbing"
          onPointerDown={(e) => dragControls.start(e)}
        >
          <div className="h-[4.5px] w-9 rounded-full bg-stone-2" />
        </div>

        <div
          className={cx(
            "no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain",
            panel.t === "nearby" ? "pb-nav" : panel.t === "ai" ? "flex flex-col pb-[calc(var(--sab)+14px)]" : "pb-[calc(var(--sab)+24px)]",
          )}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={panel.t + ("id" in panel ? panel.id : "")}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className={cx(panel.t === "ai" && "flex min-h-full flex-1 flex-col")}
            >
              {panel.t === "nearby" && (
                <Nearby
                  list={nearbyList}
                  title={nearbyTitle}
                  quick={inSection ? quick : null}
                  onQuick={(id) => {
                    haptic(5);
                    setQuick((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
                  }}
                  mode={mode}
                  compact={snap === "peek" || snap === "mini"}
                  mini={snap === "mini"}
                  onHeaderPointerDown={(e) => dragControls.start(e)}
                  onHeaderTap={() => goSnap(snap === "mini" ? "peek" : snap === "peek" ? "half" : snap)}
                  onVenue={(id) => {
                    if (cat === "drops" && dropByVenueId[id]) setActiveDrop(dropByVenueId[id]);
                    else selectVenue(id);
                  }}
                  onDistrict={selectDistrict}
                />
              )}
              {panel.t === "friend" && (
                <FriendPanel
                  friend={friends.find((x) => x.id === panel.id)!}
                  onClose={() => {
                    setPanel({ t: "nearby" });
                    goSnap("peek");
                  }}
                  onOpenVenue={(vid) => selectVenue(vid)}
                />
              )}
              {panel.t === "venue" && (
                <VenuePanel
                  venue={venueById[panel.id]}
                  onClose={() => {
                    if (ai) {
                      setPanel({ t: "ai" });
                      goSnap("half");
                    } else {
                      setPanel({ t: "nearby" });
                      goSnap("peek");
                    }
                  }}
                />
              )}
              {panel.t === "district" && (
                <DistrictPanel
                  id={panel.id}
                  onClose={() => {
                    setPanel({ t: "nearby" });
                    goSnap("peek");
                    frameCity(750);
                  }}
                  onVenue={(id) => selectVenue(id)}
                />
              )}
              {panel.t === "ai" && (
                <AiPanel
                  answer={ai}
                  onAnswer={onAiAnswer}
                  onReset={() => setAi(null)}
                  onClose={resetAll}
                  onFocus={() => goSnap("full")}
                  onPick={(id) => selectVenue(id)}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>

      <DropSheet drop={activeDrop} onClose={() => setActiveDrop(null)} />
      <SearchSheet
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onOpenAi={onOpenAi}
        onOpenDrop={(d) => setActiveDrop(d)}
        onPickMapVenue={(vid) => selectVenue(vid)}
      />
      <MapLayersSheet open={layersOpen} layers={layers} onClose={() => setLayersOpen(false)} />
    </div>
  );
}

/** Логотип заведения, а если его нет — 3D-иконка раздела; название и выгода справа. */
function buildVenuePin(v: Venue, onClick: () => void) {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "gp-pin";
  const badge = topPromoOf(v.id).badge;
  el.setAttribute("aria-label", `${v.name} — ${badge}`);

  const mark = document.createElement("span");
  mark.className = "gp-pin__mark";
  const img = document.createElement("img");
  img.alt = "";
  const fallback = () => {
    img.onload = img.onerror = null;
    img.src = TILE_ART[v.category];
    img.className = "gp-pin__art";
  };
  if (v.logoDomain) {
    img.onerror = fallback;
    // Сервис отдаёт мыльную иконку 16×16, если у сайта нет нормального логотипа
    img.onload = () => img.naturalWidth < 32 && fallback();
    img.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(v.logoDomain)}&sz=128`;
  } else fallback();
  mark.appendChild(img);

  const text = document.createElement("span");
  text.className = "gp-pin__text";
  const name = document.createElement("b");
  name.textContent = v.name;
  const deal = document.createElement("i");
  deal.textContent = badge;
  text.append(name, deal);

  el.append(mark, text);
  el.addEventListener("click", (e) => {
    e.stopPropagation();
    onClick();
  });
  return el;
}

function MapLayersSheet({
  open,
  layers,
  onClose,
}: {
  open: boolean;
  layers: { id: string; label: string; hint: string; icon: React.ReactNode; on: boolean; click: () => void }[];
  onClose: () => void;
}) {
  return (
    <AppPortal>
      <AnimatePresence>
        {open && (
          <motion.div
            className="absolute inset-0 z-[130] flex items-end bg-ink/45 backdrop-blur-[4px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={spring.sheet}
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-[30px] bg-canvas px-5 pt-4 shadow-[0_-22px_56px_-18px_rgb(18_19_22/0.45)]"
              style={{ paddingBottom: "calc(var(--sab) + 24px)" }}
            >
              <div className="mx-auto mb-3.5 h-1 w-9 rounded-full bg-stone-2" />
              <div className="mb-4 flex items-center justify-between">
                <h3 className="t-title">Слои карты</h3>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Закрыть"
                  className="press grid size-9 place-items-center rounded-full bg-stone text-ink-2"
                >
                  <X className="size-4" strokeWidth={2.2} />
                </button>
              </div>
              <div className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface shadow-[var(--shadow-hairline)]">
                {layers.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    aria-pressed={l.on}
                    onClick={() => {
                      haptic(6);
                      l.click();
                      onClose();
                    }}
                    className="press flex w-full items-center gap-3 p-3.5 text-left"
                  >
                    <span className={cx("grid size-10 shrink-0 place-items-center rounded-full", l.on ? "bg-ink text-white" : "bg-paper text-ink")}>
                      {l.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14.5px] font-semibold text-ink">{l.label}</span>
                      <span className="block truncate text-[12.5px] text-ink-3">{l.hint}</span>
                    </span>
                    {l.on && <Check className="size-[18px] text-[#800020]" strokeWidth={2.4} />}
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppPortal>
  );
}

function FriendPanel({
  friend,
  onClose,
  onOpenVenue,
}: {
  friend: Friend;
  onClose: () => void;
  onOpenVenue: (venueId: string) => void;
}) {
  const venue = friend.venueId ? venueById[friend.venueId] : null;
  const top = venue ? topPromoOf(venue.id) : null;

  return (
    <div className="px-4 pt-1">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative">
            <img src={sized(friend.avatar, 112, 112)} className="size-14 rounded-full object-cover ring-2 ring-live" alt="" />
            <span className="absolute bottom-0 right-0 size-3.5 rounded-full border-2 border-white bg-live" />
          </div>
          <div>
            <div className="t-micro !text-live">Сейчас в городе · {friend.updatedMinAgo ?? 5} мин назад</div>
            <h3 className="t-display mt-0.5">{friend.name}</h3>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть"
          className="press grid size-8 place-items-center rounded-full bg-stone text-ink-2"
        >
          <X className="size-4" strokeWidth={2} />
        </button>
      </div>

      <p className="mt-3 rounded-[18px] bg-paper px-3.5 py-2.5 text-[14px] text-ink">{friend.status}</p>

      {venue && top && (
        <button
          type="button"
          onClick={() => onOpenVenue(venue.id)}
          className="press mt-3 flex w-full items-center gap-3 rounded-[20px] bg-surface p-2.5 text-left shadow-[var(--shadow-soft)]"
        >
          <Img src={top.photo} w={160} h={160} className="size-16 shrink-0 rounded-[14px] object-cover" />
          <div className="min-w-0 flex-1">
            <div className="text-[12px] text-ink-3">{venue.name} · {venue.cuisine}</div>
            <div className="truncate text-[14.5px] font-semibold text-ink">{top.title}</div>
            <div className="mt-1 inline-flex rounded-full bg-ink px-2 py-0.5 text-[11px] font-semibold text-white t-num">
              {top.badge}
            </div>
          </div>
        </button>
      )}

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={() => {
            haptic(10);
            toast({
              title: `Вы помахали ${friend.name}`,
              body: venue ? `Предложили встретиться в ${venue.name}` : "Отправили приглашение",
            });
          }}
          className="press flex h-11 flex-1 items-center justify-center gap-2 rounded-[15px] bg-ink text-[14px] font-semibold text-white"
        >
          <Send className="size-4" /> Присоединиться
        </button>
        {venue && (
          <button
            type="button"
            onClick={() => onOpenVenue(venue.id)}
            className="press h-11 rounded-[15px] bg-stone px-4 text-[13.5px] font-semibold text-ink"
          >
            Место
          </button>
        )}
      </div>
    </div>
  );
}

function useMotionOffset(y: ReturnType<typeof useMotionValue<number>>, d: number) {
  const v = useMotionValue(y.get() + d);
  useEffect(() => y.on("change", (n) => v.set(n + d)), [y, v, d]);
  return v;
}

/* ─── Панели шторки ─────────────────────────────────────── */

function Nearby({
  list,
  title,
  quick,
  onQuick,
  mode,
  compact = false,
  onVenue,
  onDistrict,
  onHeaderPointerDown,
  onHeaderTap,
  mini = false,
}: {
  list: Venue[];
  title: string;
  /** null — быстрые фильтры скрыты (раздел не выбран) */
  quick: Quick[] | null;
  onQuick: (id: Quick) => void;
  mode: Mode;
  compact?: boolean;
  mini?: boolean;
  onVenue: (id: string) => void;
  onDistrict: (id: string) => void;
  onHeaderPointerDown?: (e: React.PointerEvent) => void;
  onHeaderTap?: () => void;
}) {
  // Заголовок — тоже зона перетаскивания; короткий тап раскрывает шторку на ступень выше
  const tapStart = useRef<{ y: number; t: number } | null>(null);
  const header = {
    onPointerDown: (e: React.PointerEvent) => {
      tapStart.current = { y: e.clientY, t: performance.now() };
      onHeaderPointerDown?.(e);
    },
    onPointerUp: (e: React.PointerEvent) => {
      const s = tapStart.current;
      tapStart.current = null;
      if (s && Math.abs(e.clientY - s.y) < 6 && performance.now() - s.t < 300) onHeaderTap?.();
    },
  };
  const sorted = [...list].sort((a, b) => distanceKm(a.coords) - distanceKm(b.coords));

  if (mode === "districts") {
    return (
      <div className={cx("[&>*:not(:first-child)]:transition-opacity [&>*:not(:first-child)]:duration-200", mini && "[&>*:not(:first-child)]:pointer-events-none [&>*:not(:first-child)]:opacity-0")}>
        <div {...header} className="cursor-grab touch-none select-none px-4 pb-1">
          <h2 className="t-title">Районы Астаны</h2>
          <p className="t-caption mt-0.5">Где закаты и террасы, а где движ до утра</p>
        </div>
        <div className="rail mt-3 gap-3 pb-2">
          {districts.map((d) => {
            const count = venues.filter((v) => v.districtId === d.id).length;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => onDistrict(d.id)}
                className="press w-[192px] shrink-0 snap-start text-left"
              >
                <div className="relative overflow-hidden rounded-[18px] bg-stone">
                  <Img src={d.photo} w={384} h={240} className="aspect-[16/10] w-full object-cover" />
                  <span className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11.5px] font-semibold text-ink shadow-sm">
                    <i className="size-2 rounded-full" style={{ background: d.color }} />
                    {d.vibe}
                  </span>
                </div>
                <div className="mt-2 text-[14.5px] font-semibold tracking-[-0.012em]">{d.name}</div>
                <div className="text-[12px] text-ink-3">{plural(count, ["место", "места", "мест"])}</div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className={cx("[&>*:not(:first-child)]:transition-opacity [&>*:not(:first-child)]:duration-200", mini && "[&>*:not(:first-child)]:pointer-events-none [&>*:not(:first-child)]:opacity-0")}>
      <div {...header} className="flex cursor-grab touch-none select-none items-baseline justify-between px-4 pb-2.5">
        <div>
          <h2 className="t-title">{title}</h2>
          <p className="t-caption mt-0.5">{plural(sorted.length, ["место", "места", "мест"])} · по расстоянию</p>
        </div>
      </div>

      {quick && (
        <div className="rail gap-1.5 pb-3">
          {QUICK.map((q) => {
            const on = quick.includes(q.id);
            return (
              <button
                key={q.id}
                type="button"
                aria-pressed={on}
                onClick={() => onQuick(q.id)}
                className={cx(
                  "press h-8 shrink-0 rounded-full px-3 text-[12.5px] font-semibold transition-colors",
                  on ? "bg-ink text-white" : "bg-paper text-ink",
                )}
              >
                {q.label}
              </button>
            );
          })}
        </div>
      )}

      {sorted.length === 0 && (
        <p className="t-caption px-4 py-6 text-center">Под эти условия ничего не нашлось. Снимите один из фильтров.</p>
      )}

      <div className="rail mt-1 gap-2.5 pb-1">
        {sorted.slice(0, 18).map((v) => {
          const p = topPromoOf(v.id);
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => onVenue(v.id)}
              className="press w-[150px] shrink-0 snap-start text-left"
            >
              <div className="relative overflow-hidden rounded-[16px] bg-stone">
                <Img src={p.photo} w={300} h={210} className="aspect-[16/11] w-full object-cover" />
                <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2.5 py-1 text-[12px] font-semibold leading-none text-ink shadow-sm t-num">
                  {p.badge}
                </span>
                <span className="frost-dark absolute bottom-2 left-2 rounded-full px-2 py-0.5 text-[11px] font-medium text-white t-num">
                  {kmLabel(distanceKm(v.coords))}
                </span>
              </div>
              <div className="mt-1.5 truncate text-[14px] font-semibold tracking-[-0.012em]">{v.name}</div>
              <div className="truncate text-[12px] text-ink-3">{p.title}</div>
            </button>
          );
        })}
      </div>

      {!compact && sorted.length > 0 && (
        <div className="mt-6 space-y-1.5 px-4">
          <h3 className="pb-1 text-[14px] font-semibold tracking-[-0.012em] text-ink-2">Все места рядом</h3>
          {sorted.slice(0, quick ? 40 : 12).map((v) => {
            const cnt = promosOfVenue(v.id).length;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => onVenue(v.id)}
                className="press flex w-full items-center gap-3 rounded-[16px] p-1.5 text-left hover:bg-paper"
              >
                <VenueAvatar venue={v} size={42} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14.5px] font-semibold tracking-[-0.012em]">{v.name}</span>
                  <span className="block truncate text-[12px] text-ink-3">
                    {categoryById[v.category].label} · {districtById[v.districtId].name} · {kmLabel(distanceKm(v.coords))}
                  </span>
                </span>
                <span className="rounded-full bg-paper px-2.5 py-1 text-[12px] font-semibold text-ink t-num">
                  {plural(cnt, ["акция", "акции", "акций"])}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function VenuePanel({ venue, onClose }: { venue: Venue; onClose: () => void }) {
  const open = useOpen();
  const list = promosOfVenue(venue.id);

  return (
    <div>
      <div className="flex items-start gap-3 px-4">
        <button
          type="button"
          onClick={() => open.venue(venue)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <VenueAvatar venue={venue} size={46} ring />
          <span className="min-w-0 flex-1">
            <span className="t-title block truncate">{venue.name}</span>
            <span className="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-ink-2 t-num">
              <span className="shrink-0 font-semibold text-ink">★ {venue.rating}</span>
              <span className="shrink-0 text-ink-3">·</span>
              <span className="shrink-0">{kmLabel(distanceKm(venue.coords))}</span>
              <span className="shrink-0 text-ink-3">·</span>
              <span className="min-w-0 truncate">{venue.cuisine}</span>
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть"
          className="press grid size-9 shrink-0 place-items-center rounded-full bg-stone text-ink-2"
        >
          <X className="size-4" strokeWidth={2} />
        </button>
      </div>

      {/* Акции места — главное, ради чего нажимают на точку */}
      <h3 className="mt-4 px-4 pb-2 text-[14px] font-semibold tracking-[-0.012em] text-ink-2">
        {plural(list.length, ["акция", "акции", "акций"])}
      </h3>
      <div className="rail gap-3 pb-1">
        {list.map((p) => (
          <PromoMini key={p.id} promo={p} />
        ))}
      </div>

      <div className="mt-4 flex gap-2 px-4">
        <a
          href={`https://2gis.kz/astana/geo/${venue.coords.lng},${venue.coords.lat}`}
          target="_blank"
          rel="noreferrer"
          onClick={() => {
            haptic(6);
            track("outbound_click", venue.id);
          }}
          className="press flex h-[50px] flex-1 items-center justify-center gap-2 rounded-[16px] bg-ink text-[14px] font-semibold text-white"
        >
          <Route className="size-4" strokeWidth={2} /> Маршрут
        </a>
        <SubscribeButton venue={venue} />
      </div>

      <button
        type="button"
        onClick={() => open.venue(venue)}
        className="press mt-4 flex w-full items-center gap-3 px-4 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 block text-[13.5px] leading-snug text-ink-2">{venue.why}</span>
          <span className="mt-1 block truncate text-[12.5px] text-ink-3">
            {venue.address} · {venue.hours}
          </span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-ink-3" />
      </button>
    </div>
  );
}

function PromoMini({ promo, index }: { promo: Promo; index?: number }) {
  const open = useOpen();
  return (
    <button
      type="button"
      onClick={() => open.promo(promo)}
      className="press w-[244px] shrink-0 snap-start text-left"
    >
      <div className="relative overflow-hidden rounded-[18px] bg-stone">
        <Img src={promo.photo} w={488} h={320} eager className="aspect-[16/10.5] w-full object-cover" />
        <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2.5 py-1 text-[13px] font-semibold leading-none text-ink shadow-sm t-num">
          {promo.badge}
        </span>
        {index !== undefined && (
          <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-full border-2 border-white bg-accent text-[11.5px] font-bold text-white shadow-sm">
            {index + 1}
          </span>
        )}
      </div>
      <div className="mt-2 line-clamp-1 text-[14.5px] font-semibold tracking-[-0.012em]">{promo.title}</div>
      <div className="mt-1 flex items-center gap-2">
        <LiveChip promo={promo} />
        <span className="text-[13px] font-semibold t-num">{tenge(promo.pricePerPerson)}</span>
      </div>
    </button>
  );
}

function DistrictPanel({
  id,
  onClose,
  onVenue,
}: {
  id: string;
  onClose: () => void;
  onVenue: (id: string) => void;
}) {
  const d = districtById[id];
  const vs = venues.filter((v) => v.districtId === id);

  return (
    <div>
      <div className="flex items-start gap-3 px-4">
        <div className="min-w-0 flex-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-paper px-2.5 py-1 text-[11.5px] font-semibold text-ink-2">
            <i className="size-2 rounded-full" style={{ background: d.color }} />
            {d.vibe}
          </span>
          <h2 className="t-display mt-2">{d.name}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть"
          className="press grid size-9 shrink-0 place-items-center rounded-full bg-stone text-ink-2"
        >
          <X className="size-4" strokeWidth={2} />
        </button>
      </div>
      <p className="mt-2 px-4 text-[14.5px] leading-relaxed text-ink-2">{d.description}</p>
      <div className="mt-4 space-y-2 px-4">
        {vs.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => onVenue(v.id)}
            className="press flex w-full items-center gap-3 rounded-[20px] bg-paper p-2 text-left"
          >
            <Img src={v.photos[0]} w={160} h={160} className="size-15 shrink-0 rounded-[14px] object-cover" />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold tracking-[-0.012em]">{v.name}</span>
              <span className="block truncate text-[12.5px] text-ink-3">{v.cuisine}</span>
              <span className="mt-0.5 block truncate text-[12.5px] font-semibold text-accent">
                {promosOfVenue(v.id)
                  .map((p) => p.badge)
                  .join(" · ") || "Без акций"}
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ─── Быстрый ИИ-консьерж (~1.1с, с маршрутом на карте) ──── */

const THINKING = ["Анализирую акции и бюджет…", "Собираю маршрут на карте…"];

function AiPanel({
  answer,
  onAnswer,
  onReset,
  onClose,
  onFocus,
  onPick,
}: {
  answer: ConciergeAnswer | null;
  onAnswer: (a: ConciergeAnswer) => void;
  onReset: () => void;
  onClose: () => void;
  onFocus: () => void;
  onPick: (id: string) => void;
}) {
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState(answer?.intent.raw ?? "");
  const [thinking, setThinking] = useState(-1);
  const input = useRef<HTMLInputElement>(null);

  function submit(text: string) {
    const t = text.trim();
    if (!t) return;
    haptic(10);
    input.current?.blur();
    setAsked(t);
    setQ("");
    onReset();
    setThinking(0);
    setTimeout(() => setThinking(1), 500);
    setTimeout(() => {
      setThinking(-1);
      const ans = askConcierge(t);
      onAnswer(ans);
    }, 1050);
  }

  return (
    <div className="flex min-h-full flex-1 flex-col px-4">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-white shadow-[0_8px_20px_-8px_rgb(18_19_22/0.55)]">
          <AiMark size={19} tone="dark" thinking={thinking >= 0} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="t-headline">Hostess AI</div>
          <div className="text-[12px] text-ink-3">Подбираю по акциям, бюджету и маршруту</div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть"
          className="press grid size-9 shrink-0 place-items-center rounded-full bg-stone text-ink-2"
        >
          <X className="size-4" strokeWidth={2} />
        </button>
      </div>

      <div className="flex-1">
        {asked && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={spring.base}
            className="ml-auto mt-5 w-fit max-w-[85%] rounded-[22px] rounded-br-[6px] bg-ink px-4 py-2.5 text-[14.5px] leading-snug text-white shadow-sm"
          >
            {asked}
          </motion.div>
        )}

        <AnimatePresence mode="wait">
          {thinking >= 0 && (
            <motion.div
              key={thinking}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-paper px-3.5 py-2"
            >
              <AiMark size={14} tone="accent" thinking />
              <span className="ai-text-shine text-[13.5px] font-medium">{THINKING[thinking]}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {answer && thinking < 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={spring.base}
            className="mt-4"
          >
            <p className="text-[15px] leading-relaxed text-ink">{answer.intro}</p>

            <div className="-mx-4 mt-4">
              <div className="rail gap-3 pb-1">
                {answer.picks.map((p, i) => (
                  <motion.div
                    key={p.promo.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.06, ...spring.base }}
                    className="snap-start"
                  >
                    <PromoMini promo={p.promo} index={i} />
                    <button
                      type="button"
                      onClick={() => onPick(p.venue.id)}
                      className="mt-1.5 w-[244px] text-left text-[12px] leading-snug text-ink-2"
                    >
                      <span className="font-semibold text-ink">{p.venue.name}</span> ·{" "}
                      {p.reasons.slice(1, 3).join(" · ")}
                      <span className="mt-0.5 block font-semibold text-accent t-num">
                        ≈ {tenge(p.total)}
                        {answer.intent.people > 1 ? ` на ${answer.intent.people}` : ""} · показать на карте →
                      </span>
                    </button>
                  </motion.div>
                ))}
              </div>
            </div>

            <p className="mt-3.5 text-[14px] leading-relaxed text-ink-2">{answer.outro}</p>

            <div className="mt-4 flex gap-2 pb-2">
              <button
                type="button"
                onClick={() => {
                  actions.saveCollection(
                    asked,
                    answer.picks.map((p) => p.promo.id),
                  );
                  haptic(12);
                  toast({ title: "Подборка сохранена", body: "Она ждёт в «Кошелёк → Сохранённые»" });
                }}
                className="press flex h-11 flex-1 items-center justify-center gap-2 rounded-[15px] bg-ink text-[13.5px] font-semibold text-white"
              >
                <Bookmark className="size-4" strokeWidth={ICON_STROKE} /> Сохранить
              </button>
              <button
                type="button"
                onClick={async () => {
                  const txt = `${asked}\n\n${answer.picks
                    .map((p, i) => `${i + 1}. ${p.venue.name} — ${p.promo.title} (${p.promo.badge})`)
                    .join("\n")}`;
                  const r = await shareLink("Подборка Hostess", txt, `${location.origin}/map`);
                  if (r === "copied") toast({ title: "Подборка скопирована" });
                }}
                className="press flex h-11 flex-1 items-center justify-center gap-2 rounded-[15px] bg-stone text-[13.5px] font-semibold text-ink"
              >
                <Send className="size-4" strokeWidth={ICON_STROKE} /> Другу
              </button>
              <button
                type="button"
                onClick={() => {
                  onReset();
                  setAsked("");
                  setTimeout(() => input.current?.focus(), 60);
                }}
                aria-label="Новый вопрос"
                className="press grid size-11 shrink-0 place-items-center rounded-[15px] bg-stone text-ink"
              >
                <RotateCcw className="size-4" strokeWidth={ICON_STROKE} />
              </button>
            </div>
          </motion.div>
        )}

        {!answer && thinking < 0 && (
          <AiWelcome skills={GUEST_SKILLS} onPick={(s) => submit(s.query)} />
        )}
      </div>

      {/* Закреплённый нижний композер ИИ-чата (не болтается в середине экрана!) */}
      <div className="sticky bottom-0 mt-auto bg-gradient-to-t from-surface via-surface/96 to-transparent pt-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(q);
          }}
          className="liquid-glass flex items-center gap-2 rounded-full p-1.5 pl-4 transition-shadow focus-within:ring-2 focus-within:ring-accent/25"
        >
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onFocus={onFocus}
            placeholder="Опишите вечер, бюджет и компанию…"
            className="min-w-0 flex-1 bg-transparent text-[14.5px] text-ink placeholder:text-ink-3"
          />
          <button
            type="submit"
            disabled={!q.trim()}
            aria-label="Отправить"
            className={cx(
              "press grid size-10 shrink-0 place-items-center rounded-full transition-colors",
              q.trim() ? "bg-ink text-white" : "bg-stone text-ink-3",
            )}
          >
            <ArrowUp className="size-4" strokeWidth={2.2} />
          </button>
        </form>
      </div>
    </div>
  );
}
