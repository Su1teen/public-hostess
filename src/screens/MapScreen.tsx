import mapboxgl from "mapbox-gl";
import { AnimatePresence, animate, motion, useDragControls, useMotionValue } from "motion/react";
import { ArrowUp, Bookmark, LocateFixed, RotateCcw, Send, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { promos, promosOfVenue } from "@/data/promos";
import { venueById, venues } from "@/data/venues";
import { categories, categoryById, CITY_CENTER, districtById, districts, emoji3d, moodMeta, USER_LOCATION } from "@/data/meta";
import { sized } from "@/data/images";
import type { CategoryId, Promo, Venue } from "@/data/types";
import { Chip3D, Img, LiveChip, SubscribeButton, VenueAvatar, spring, toast, useOpen } from "@/components/ui";
import { AI_SUGGESTIONS, askConcierge, type ConciergeAnswer } from "@/lib/ai";
import { track } from "@/lib/analytics";
import { actions } from "@/lib/store";
import { cx, distanceKm, haptic, kmLabel, promoNow, shareLink, tenge } from "@/lib/utils";
import { MAPBOX_TOKEN } from "@/lib/map";

type Mode = "promos" | "districts";
type Panel = { t: "nearby" } | { t: "venue"; id: string } | { t: "district"; id: string } | { t: "ai" };

const venuesWithPromos = venues.filter((v) => promosOfVenue(v.id).length);

export default function MapScreen({ active }: { active: boolean }) {
  const container = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const pins = useRef(new Map<string, { el: HTMLDivElement; wrap: HTMLDivElement; marker: mapboxgl.Marker; live: boolean }>());
  const labels = useRef<mapboxgl.Marker[]>([]);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<Mode>("promos");
  const [cat, setCat] = useState<CategoryId | "date" | null>(null);
  const [panel, setPanel] = useState<Panel>({ t: "nearby" });
  const [ai, setAi] = useState<ConciergeAnswer | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  /* ── Sheet ───────────────────────────── */
  const [H, setH] = useState(800);
  const y = useMotionValue(9999);
  const dragControls = useDragControls();
  const snaps = useMemo(() => ({ full: 60, half: Math.round(H * 0.42), peek: Math.round(H - 292 - 84) }), [H]);
  const [snap, setSnap] = useState<"peek" | "half" | "full">("peek");
  const goSnap = (s: keyof typeof snaps) => {
    setSnap(s);
    animate(y, snaps[s], spring.base);
  };
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setH(e.contentRect.height));
    if (frame.current) ro.observe(frame.current);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    y.set(snaps[snap]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snaps]);

  const visibleSheet = () => H - y.get();
  const latest = useRef({ selectVenue: (_id: string, _fromPin?: boolean) => {}, selectDistrict: (_id: string) => {}, declutter: () => {}, mode: "promos" as Mode });
  const meY = useMotionOffset(y, -64);
  // шторка двигается — пересчитываем, какие выноски помещаются
  useEffect(() => {
    let raf = 0;
    return y.on("change", () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => latest.current.declutter());
    });
  }, [y]);

  /* ── Map init ────────────────────────── */
  useEffect(() => {
    if (!container.current || map.current || !MAPBOX_TOKEN) return;
    mapboxgl.accessToken = MAPBOX_TOKEN;
    const m = new mapboxgl.Map({
      container: container.current,
      style: "mapbox://styles/mapbox/light-v11",
      center: [CITY_CENTER.lng, CITY_CENTER.lat - 0.025],
      zoom: 11.6,
      attributionControl: false,
      pitchWithRotate: false,
      dragRotate: false,
      language: "ru",
    });
    m.touchZoomRotate.disableRotation();
    m.addControl(new mapboxgl.AttributionControl({ compact: true }), "bottom-left");
    map.current = m;
    if (import.meta.env.DEV) (window as unknown as { __map: mapboxgl.Map }).__map = m;
    m.on("load", () => {
      paintBase(m);
      addDistricts(m);
      addMe(m);
      buildPins(m);
      setReady(true);
      frameCity(1800);
    });
    m.on("click", (e) => {
      const f = m.queryRenderedFeatures(e.point, { layers: ["districts-fill"] })[0];
      if (f && latest.current.mode === "districts") latest.current.selectDistrict(String((f as unknown as { properties?: { id?: string } }).properties?.id));
    });
    return () => {
      m.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (active) setTimeout(() => map.current?.resize(), 60);
  }, [active]);

  /* ?ai=1 → открыть ИИ */
  useEffect(() => {
    if (new URLSearchParams(location.search).get("ai") === "1") {
      openAi();
      navigate("/map", { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search]);

  function paintBase(m: mapboxgl.Map) {
    const set = (layer: string, prop: string, value: unknown) => {
      if (m.getLayer(layer)) m.setPaintProperty(layer, prop as never, value as never);
    };
    // Натуральные, но приглушённые тона: город читается и не спорит с метками
    set("land", "background-color", "#f6f5f2");
    set("water", "fill-color", "#cddff0");
    set("waterway", "line-color", "#cddff0");
    set("landuse", "fill-color", ["match", ["get", "class"], "park", "#dfe9d8", "grass", "#e5eddf", "#efeee9"]);
    set("national-park", "fill-color", "#dfe9d8");
    for (const l of m.getStyle().layers ?? []) {
      if (l.id.startsWith("poi-label") || l.id.startsWith("transit")) m.setLayoutProperty(l.id, "visibility", "none");
      if (l.type === "line" && (l.id.startsWith("road") || l.id.startsWith("bridge") || l.id.startsWith("tunnel")) && !l.id.includes("case")) {
        m.setPaintProperty(l.id, "line-color", "#ffffff");
      }
      if (l.type === "line" && /^(road|bridge|tunnel).*case/.test(l.id)) m.setPaintProperty(l.id, "line-color", "#e6e7eb");
      if (l.type === "fill" && l.id.startsWith("building")) m.setPaintProperty(l.id, "fill-color", "#ecebe6");
      if (l.type === "symbol" && (l.id.includes("label") || l.id.includes("place"))) {
        try {
          m.setPaintProperty(l.id, "text-color", "#9599a1");
          m.setPaintProperty(l.id, "text-halo-color", "#f6f5f2");
          m.setLayoutProperty(l.id, "text-font", ["DIN Pro Medium", "Arial Unicode MS Regular"]);
        } catch {
          /* noop */
        }
      }
    }
  }

  function addDistricts(m: mapboxgl.Map) {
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
        paint: { "fill-color": ["get", "color"], "fill-opacity": 0.5, "fill-opacity-transition": { duration: 500 } },
      },
      firstRoad,
    );
  }

  function addMe(m: mapboxgl.Map) {
    const el = document.createElement("div");
    el.className = "ph-me";
    el.innerHTML = "<i></i>Вы здесь";
    new mapboxgl.Marker({ element: el }).setLngLat([USER_LOCATION.lng, USER_LOCATION.lat]).addTo(m);
  }

  function buildPins(m: mapboxgl.Map) {
    venuesWithPromos.forEach((v, i) => {
      const top = [...promosOfVenue(v.id)].sort((a, b) => (b.discount ?? 0) - (a.discount ?? 0))[0];
      const st = promoNow(top);
      const wrap = document.createElement("div");
      wrap.className = "ph-pin-wrap";
      const el = document.createElement("div");
      el.className = "ph-pin";
      el.style.opacity = "0";
      el.style.transform = "translateY(14px) scale(0.5)";
      el.innerHTML = `<div class="ph-pin__card"><img src="${sized(top.photo, 120, 120)}" alt=""/><span><span class="ph-pin__name">${v.name}</span><span class="ph-pin__sub"><i class="${st.live ? "live" : ""}"></i><b>${top.badge}</b>· ${st.live ? "сейчас" : st.label.toLowerCase()}</span></span></div><span class="ph-pin__dot"></span>`;
      wrap.appendChild(el);
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        latest.current.selectVenue(v.id, true);
      });
      const marker = new mapboxgl.Marker({ element: wrap, anchor: "bottom", offset: [0, 5] }).setLngLat([v.coords.lng, v.coords.lat]).addTo(m);
      pins.current.set(v.id, { el, wrap, marker, live: st.live });
      const d = distanceKm(v.coords, CITY_CENTER);
      setTimeout(() => {
        el.style.opacity = "";
        el.style.transform = "";
      }, 700 + d * 70 + i * 40);
    });
    // Без наложений: полные выноски у приоритетных, остальные — точки
    let raf = 0;
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => latest.current.declutter());
    };
    m.on("move", schedule);
    m.on("zoomend", schedule);
    districts.forEach((d) => {
      const el = document.createElement("button");
      el.className = "ph-district";
      el.style.setProperty("--c", d.color);
      el.textContent = d.name;
      el.style.display = "none";
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        latest.current.selectDistrict(d.id);
      });
      labels.current.push(new mapboxgl.Marker({ element: el }).setLngLat([d.center.lng, d.center.lat]).addTo(m));
    });
  }

  /* ── Видимость меток по режиму / фильтру / ИИ ── */
  const aiIds = useMemo(() => (ai ? ai.picks.map((p) => p.venue.id) : null), [ai]);
  useEffect(() => {
    if (!ready) return;
    const selected = panel.t === "venue" ? panel.id : null;
    pins.current.forEach(({ el, wrap }, id) => {
      const v = venueById[id];
      const matchCat = !cat || (cat === "date" ? v.moods.includes("date") : v.category === cat);
      const inDistrict = panel.t === "district" ? v.districtId === panel.id : true;
      const aiIdx = aiIds ? aiIds.indexOf(id) : -1;
      const hidden = mode === "districts" && panel.t !== "district" ? true : aiIds ? aiIdx < 0 : !matchCat;
      wrap.style.display = hidden ? "none" : "";
      el.classList.toggle("ph-pin--sel", selected === id);
      wrap.classList.toggle("ph-pin-wrap--sel", selected === id);
      wrap.classList.toggle("ph-pin-wrap--ai", aiIdx >= 0);
      el.classList.toggle("ph-pin--dim", !inDistrict);
      const card = el.querySelector(".ph-pin__card")!;
      card.querySelector(".ph-pin__num")?.remove();
      card.querySelector(".ph-pin__pulse")?.remove();
      if (aiIdx >= 0) {
        const n = document.createElement("span");
        n.className = "ph-pin__num";
        n.textContent = String(aiIdx + 1);
        card.appendChild(n);
        if (aiIdx === 0) {
          const pulse = document.createElement("span");
          pulse.className = "ph-pin__pulse";
          card.appendChild(pulse);
        }
      }
    });
    declutter();
    labels.current.forEach((mk) => {
      const el = mk.getElement();
      el.style.display = mode === "districts" && !aiIds ? "" : "none";
    });
    const m = map.current!;
    if (m.getLayer("districts-fill"))
      m.setPaintProperty(
        "districts-fill",
        "fill-opacity",
        // на крупном масштабе район бледнеет: заливка — ориентир издалека, а не пятно на весь экран
        fadeByZoom(panel.t === "district" ? ["case", ["==", ["get", "id"], panel.id], 0.75, 0.18] : mode === "districts" ? 0.62 : aiIds ? 0.22 : 0.42),
      );
  }, [ready, mode, cat, panel, aiIds]);

  /** Жадная раскладка: выбранная и подборка ИИ всегда раскрыты, дальше — те, что работают
   *  сейчас, потом по рейтингу. Выноска, которая наехала бы на уже показанную, сворачивается в точку. */
  function declutter() {
    const m = map.current;
    if (!m) return;
    const selected = panel.t === "venue" ? panel.id : null;
    // Зоны интерфейса (шапка с чипами, шторка) считаем занятыми — выноски под них не лезут
    const W = frame.current?.clientWidth ?? 400;
    const placed: { x: number; y: number; w: number; h: number }[] = [
      { x: -999, y: -999, w: W + 2000, h: 999 + 128 },
      { x: -999, y: y.get() - 6, w: W + 2000, h: 9999 },
      { x: W - 72, y: y.get() - 74, w: 80, h: 62 }, // кнопка «где я»
    ];
    const items = [...pins.current.entries()]
      .filter(([, p]) => p.wrap.style.display !== "none")
      .map(([id, p]) => ({ id, p, pt: m.project([venueById[id].coords.lng, venueById[id].coords.lat]) }))
      .sort((a, b) => prio(b.id, b.p.live) - prio(a.id, a.p.live));
    function prio(id: string, live: boolean) {
      if (id === selected) return 1000;
      if (aiIds?.includes(id)) return 500 - aiIds.indexOf(id);
      return (live ? 100 : 0) + venueById[id].rating * 10;
    }
    for (const { id, p, pt } of items) {
      const big = id === selected;
      const card = p.el.querySelector<HTMLElement>(".ph-pin__card")!;
      const w = (card.offsetWidth || 150) + 4;
      const h = (card.offsetHeight || 38) + 4;
      const box = { x: pt.x - w / 2, y: pt.y - h - 20, w, h: h + 14 };
      const hit = placed.some((b) => box.x < b.x + b.w + 4 && box.x + box.w + 4 > b.x && box.y < b.y + b.h + 4 && box.y + box.h + 4 > b.y);
      const force = big || (aiIds?.includes(id) ?? false);
      const collapse = hit && !force;
      p.el.classList.toggle("ph-pin--collapsed", collapse);
      if (!collapse) placed.push(box);
    }
  }

  /** Кадр «весь город»: все места с акциями в видимой части карты между шапкой и шторкой. */
  function frameCity(duration: number) {
    const m = map.current;
    if (!m) return;
    const b = new mapboxgl.LngLatBounds();
    venuesWithPromos.forEach((v) => b.extend([v.coords.lng, v.coords.lat]));
    const h = frame.current?.clientHeight ?? H;
    const peek = Math.round(h - 292 - 84);
    m.fitBounds(b, { padding: { top: 150, bottom: h - peek + 24, left: 36, right: 36 }, duration, maxZoom: 13.6 });
  }

  /* ── Действия ────────────────────────── */
  function fly(center: [number, number], zoom = 14) {
    const m = map.current;
    if (!m) return;
    m.easeTo({ center, zoom, duration: 1100, padding: { top: 140, bottom: Math.min(visibleSheet(), H * 0.55), left: 0, right: 0 }, easing: (t) => 1 - Math.pow(1 - t, 4) });
  }

  function selectVenue(id: string, fromPin = false) {
    haptic(8);
    const v = venueById[id];
    setPanel({ t: "venue", id });
    if (fromPin) track("map_pin_click", id);
    if (snap === "full") goSnap("half");
    fly([v.coords.lng, v.coords.lat], 14.2);
  }

  function selectDistrict(id: string) {
    haptic(8);
    const d = districtById[id];
    setPanel({ t: "district", id });
    goSnap("half");
    const b = new mapboxgl.LngLatBounds();
    d.shape.forEach((p) => b.extend(p));
    map.current?.fitBounds(b, { padding: { top: 150, bottom: H * 0.6, left: 30, right: 30 }, duration: 1100 });
  }

  latest.current = { selectVenue, selectDistrict, declutter, mode };

  function openAi() {
    setPanel({ t: "ai" });
    goSnap("full");
  }

  function resetAll() {
    setAi(null);
    setPanel({ t: "nearby" });
    goSnap("peek");
    frameCity(900);
  }

  function onAiAnswer(ans: ConciergeAnswer) {
    setAi(ans);
    ans.picks.forEach((p) => track("ai_suggested", p.venue.id, { promoId: p.promo.id }));
    goSnap("half");
    const b = new mapboxgl.LngLatBounds();
    ans.picks.forEach((p) => b.extend([p.venue.coords.lng, p.venue.coords.lat]));
    if (!b.isEmpty())
      setTimeout(() => map.current?.fitBounds(b, { padding: { top: 190, bottom: H - snaps.half + 30, left: 60, right: 60 }, maxZoom: 14.2, duration: 1300 }), 150);
  }

  const chips: { id: string; label: string; icon?: string; on: boolean; click: () => void }[] = [
    { id: "districts", label: "Районы", icon: emoji3d("World map", "world_map"), on: mode === "districts", click: () => { setMode(mode === "districts" ? "promos" : "districts"); setAi(null); setPanel({ t: "nearby" }); } },
    { id: "all", label: "Все акции", icon: emoji3d("Fire", "fire"), on: mode === "promos" && !cat && !ai, click: () => { setMode("promos"); setCat(null); setAi(null); setPanel({ t: "nearby" }); } },
    { id: "date", label: "Свидание", icon: moodMeta.date.icon, on: cat === "date", click: () => { setMode("promos"); setCat("date"); setAi(null); } },
    ...categories.map((c) => ({ id: c.id, label: c.label, icon: c.icon, on: cat === c.id, click: () => { setMode("promos"); setCat(c.id); setAi(null); } })),
  ];

  return (
    <div ref={frame} className="relative size-full overflow-hidden bg-[#f6f5f2]">
      <div ref={container} style={{ position: "absolute", inset: 0 }} />
      {!MAPBOX_TOKEN && (
        <div className="absolute inset-0 grid place-items-center p-8 text-center text-ink-2">Нет токена Mapbox: добавьте VITE_MAPBOX_TOKEN в .env.local</div>
      )}

      {/* верх: заголовок и чипы */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[150px] bg-gradient-to-b from-white/85 via-white/40 to-transparent" />
        <div className="relative pt-safe text-center">
          <div className="text-[19px] font-bold tracking-tight">Астана</div>
          <div className="text-[12.5px] text-ink-2">
            {ai ? `ИИ нашёл ${ai.picks.length} места` : `${promos.length} акций · ${venuesWithPromos.length} мест`}
          </div>
        </div>
        <div className="pointer-events-auto rail mt-3 gap-2 pb-3">
          {chips.map((c) => (
            <Chip3D key={c.id} label={c.label} icon={c.icon} active={c.on} onClick={() => { haptic(6); c.click(); }} />
          ))}
        </div>
      </div>

      {/* кнопка «я» */}
      <motion.button
        style={{ y: meY }}
        onClick={() => fly([USER_LOCATION.lng, USER_LOCATION.lat], 14)}
        aria-label="Где я"
        className="press absolute right-4 top-0 z-10 grid size-12 place-items-center rounded-full bg-white shadow-[var(--shadow-float)]"
      >
        <LocateFixed className="size-5" />
      </motion.button>

      {/* шторка */}
      <motion.div
        className="absolute inset-x-0 top-0 z-20 flex flex-col rounded-t-[30px] bg-white shadow-[0_-10px_40px_-18px_rgb(17_18_20/0.35)]"
        style={{ y, height: H - snaps.full }}
        drag="y"
        dragListener={false}
        dragControls={dragControls}
        dragConstraints={{ top: snaps.full, bottom: snaps.peek }}
        dragElastic={0.08}
        dragMomentum={false}
        onDragEnd={(_, info) => {
          const cur = y.get() + info.velocity.y * 0.18;
          const order: (keyof typeof snaps)[] = ["full", "half", "peek"];
          const best = order.reduce((a, b) => (Math.abs(snaps[b] - cur) < Math.abs(snaps[a] - cur) ? b : a));
          goSnap(best);
        }}
      >
        <div className="shrink-0 cursor-grab touch-none pb-1 pt-2.5" onPointerDown={(e) => dragControls.start(e)}>
          <div className="mx-auto h-[5px] w-10 rounded-full bg-stone-2" />
        </div>
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain pb-nav">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={panel.t + ("id" in panel ? panel.id : "")}
              initial={{ opacity: 0, y: 18, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            >
              {panel.t === "nearby" && (
                <Nearby
                  onAi={openAi}
                  list={venuesWithPromos.filter((v) => !cat || (cat === "date" ? v.moods.includes("date") : v.category === cat))}
                  mode={mode}
                  onVenue={(id) => selectVenue(id)}
                  onDistrict={selectDistrict}
                />
              )}
              {panel.t === "venue" && <VenuePanel venue={venueById[panel.id]} onClose={() => (ai ? setPanel({ t: "ai" }) : setPanel({ t: "nearby" }))} />}
              {panel.t === "district" && <DistrictPanel id={panel.id} onClose={() => setPanel({ t: "nearby" })} onVenue={(id) => selectVenue(id)} />}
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
    </div>
  );
}

function fadeByZoom(v: unknown) {
  return ["interpolate", ["linear"], ["zoom"], 11, v, 13.2, v, 14.6, typeof v === "number" ? v * 0.22 : ["*", v, 0.22]] as never;
}

/** Смещение кнопки «я» над шторкой. */
function useMotionOffset(y: ReturnType<typeof useMotionValue<number>>, d: number) {
  const v = useMotionValue(y.get() + d);
  useEffect(() => y.on("change", (n) => v.set(n + d)), [y, v, d]);
  return v;
}

/* ─── Панели шторки ─────────────────────────────────────── */

function AiBar({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="press mx-4 flex w-[calc(100%-32px)] items-center gap-3 rounded-[20px] bg-paper p-2 pr-3 text-left">
      <span className="ai-orb size-10 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">Спросите консьержа</span>
        <span className="block truncate text-[13px] text-ink-3">«Свидание до 10 тыс, где красиво?»</span>
      </span>
      <span className="grid size-9 place-items-center rounded-full bg-ink text-white">
        <ArrowUp className="size-4" />
      </span>
    </button>
  );
}

function Nearby({ onAi, list, mode, onVenue, onDistrict }: { onAi: () => void; list: Venue[]; mode: Mode; onVenue: (id: string) => void; onDistrict: (id: string) => void }) {
  const sorted = [...list].sort((a, b) => distanceKm(a.coords) - distanceKm(b.coords));
  if (mode === "districts")
    return (
      <div>
        <div className="px-4 pb-1 pt-1">
          <h2 className="t-title">Районы</h2>
          <p className="t-caption mt-1">В красках рассказываем, как устроен город: где движ, где тишь</p>
        </div>
        <div className="rail mt-3 gap-3 pb-2">
          {districts.map((d) => (
            <button key={d.id} onClick={() => onDistrict(d.id)} className="press w-[200px] shrink-0 snap-start text-left">
              <div className="relative overflow-hidden rounded-[20px]">
                <Img src={d.photo} w={400} h={300} className="aspect-[4/3] w-full object-cover" />
                <span className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[12px] font-semibold">
                  <i className="size-2 rounded-full" style={{ background: d.color }} />
                  {d.vibe}
                </span>
              </div>
              <div className="mt-2 text-[15px] font-semibold">{d.name}</div>
              <div className="text-[12.5px] text-ink-3">{venues.filter((v) => v.districtId === d.id).length} мест</div>
            </button>
          ))}
        </div>
        <div className="mt-4">
          <AiBar onClick={onAi} />
        </div>
      </div>
    );
  return (
    <div>
      <div className="flex items-end justify-between px-4 pb-3 pt-1">
        <div>
          <h2 className="t-title">Акции рядом</h2>
          <p className="t-caption mt-0.5">{sorted.length} мест · сортируем по расстоянию</p>
        </div>
      </div>
      <AiBar onClick={onAi} />
      <div className="rail mt-4 gap-3 pb-2">
        {sorted.map((v) => {
          const p = promosOfVenue(v.id)[0];
          return (
            <button key={v.id} onClick={() => onVenue(v.id)} className="press w-[168px] shrink-0 snap-start text-left">
              <div className="relative overflow-hidden rounded-[20px]">
                <Img src={p.photo} w={340} h={400} className="aspect-[4/4.6] w-full object-cover" />
                <span className="absolute left-2 top-2 rounded-full bg-white px-2.5 py-1 text-[13px] font-bold leading-none text-ink">{p.badge}</span>
                <span className="frost-dark absolute bottom-2 left-2 rounded-full px-2 py-0.5 text-[11.5px] text-white">{kmLabel(distanceKm(v.coords))}</span>
              </div>
              <div className="mt-2 truncate text-[14.5px] font-semibold">{v.name}</div>
              <div className="truncate text-[12.5px] text-ink-3">{p.title}</div>
            </button>
          );
        })}
      </div>
      <div className="mt-5 space-y-2 px-4">
        {sorted.slice(0, 8).map((v) => (
          <button key={v.id} onClick={() => onVenue(v.id)} className="press flex w-full items-center gap-3 rounded-[18px] p-1.5 text-left">
            <VenueAvatar venue={v} size={44} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold">{v.name}</span>
              <span className="block truncate text-[12.5px] text-ink-3">
                {categoryById[v.category].label} · {districtById[v.districtId].name} · {kmLabel(distanceKm(v.coords))}
              </span>
            </span>
            <span className="text-[13px] font-semibold text-hot">{promosOfVenue(v.id).length} акц.</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function VenuePanel({ venue, onClose }: { venue: Venue; onClose: () => void }) {
  const open = useOpen();
  const list = promosOfVenue(venue.id);
  return (
    <div>
      <div className="flex items-start gap-3 px-4 pt-1">
        <button onClick={(e) => open.venue(venue, e.currentTarget)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <VenueAvatar venue={venue} size={48} ring />
          <span className="min-w-0">
            <span className="t-editorial-md block truncate">{venue.name}</span>
            <span className="block truncate text-[13px] text-ink-3">
              {venue.cuisine} · ★ {venue.rating} · {kmLabel(distanceKm(venue.coords))}
            </span>
          </span>
        </button>
        <button onClick={onClose} aria-label="Закрыть" className="press grid size-9 place-items-center rounded-full bg-stone">
          <X className="size-[18px]" />
        </button>
      </div>
      <div className="mt-3 flex gap-2 px-4">
        {venue.moods.slice(0, 3).map((m) => (
          <span key={m} className="rounded-full bg-stone px-3 py-1 text-[12.5px] font-medium text-ink-2">
            {moodMeta[m].label}
          </span>
        ))}
      </div>
      <p className="mt-3 px-4 text-[14.5px] leading-relaxed text-ink-2">{venue.why}</p>
      <div className="rail mt-4 gap-3 pb-1">
        {list.map((p) => (
          <PromoMini key={p.id} promo={p} />
        ))}
      </div>
      <div className="mt-4 flex gap-2.5 px-4">
        <SubscribeButton venue={venue} />
        <button onClick={(e) => open.venue(venue, e.currentTarget)} className="press h-[52px] flex-1 rounded-[18px] bg-stone text-[15px] font-semibold">
          О месте
        </button>
      </div>
    </div>
  );
}

function PromoMini({ promo, index }: { promo: Promo; index?: number }) {
  const open = useOpen();
  return (
    <button onClick={(e) => open.promo(promo, e.currentTarget.firstElementChild)} className="press w-[250px] shrink-0 snap-start text-left">
      <div className="relative overflow-hidden rounded-[20px]">
        <Img src={promo.photo} w={500} h={340} className="aspect-[16/11] w-full object-cover" />
        <span className="absolute left-2 top-2 rounded-full bg-white px-2.5 py-1 text-[14px] font-bold leading-none text-ink">{promo.badge}</span>
        {index !== undefined && (
          <span className="absolute right-2 top-2 grid size-7 place-items-center rounded-full border-2 border-white text-[12px] font-bold text-white" style={{ background: "var(--color-ink)" }}>
            {index + 1}
          </span>
        )}
      </div>
      <div className="mt-2 line-clamp-1 text-[15px] font-semibold">{promo.title}</div>
      <div className="mt-1 flex items-center gap-2">
        <LiveChip promo={promo} />
        <span className="text-[13px] font-semibold t-num">{tenge(promo.pricePerPerson)}</span>
      </div>
    </button>
  );
}

function DistrictPanel({ id, onClose, onVenue }: { id: string; onClose: () => void; onVenue: (id: string) => void }) {
  const d = districtById[id];
  const vs = venues.filter((v) => v.districtId === id);
  return (
    <div>
      <div className="flex items-start gap-3 px-4 pt-1">
        <div className="min-w-0 flex-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-stone px-2.5 py-1 text-[12px] font-semibold text-ink-2">
            <i className="size-2 rounded-full" style={{ background: d.color }} />
            {d.vibe}
          </span>
          <h2 className="t-editorial mt-2">{d.name}</h2>
        </div>
        <button onClick={onClose} aria-label="Закрыть" className="press grid size-9 place-items-center rounded-full bg-stone">
          <X className="size-[18px]" />
        </button>
      </div>
      <p className="mt-2 px-4 text-[15px] leading-relaxed text-ink-2">{d.description}</p>
      <div className="mt-4 space-y-2 px-4">
        {vs.map((v) => (
          <button key={v.id} onClick={() => onVenue(v.id)} className="press flex w-full items-center gap-3 rounded-[20px] bg-paper p-2 text-left">
            <Img src={v.photos[0]} w={160} h={160} className="size-16 rounded-[14px] object-cover" />
            <span className="min-w-0 flex-1">
              <span className="block text-[15.5px] font-semibold">{v.name}</span>
              <span className="block truncate text-[12.5px] text-ink-3">{v.cuisine}</span>
              <span className="mt-0.5 block truncate text-[12.5px] font-medium text-hot">{promosOfVenue(v.id).map((p) => p.badge).join(" · ") || "Без акций"}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ─── ИИ ─────────────────────────────────────────────────── */

const THINKING = ["Разбираю запрос…", `Смотрю ${promos.length} акций…`, "Считаю бюджет на всех…", "Проверяю, что работает сейчас…", "Отмечаю на карте…"];

function AiPanel({ answer, onAnswer, onReset, onClose, onFocus, onPick }: { answer: ConciergeAnswer | null; onAnswer: (a: ConciergeAnswer) => void; onReset: () => void; onClose: () => void; onFocus: () => void; onPick: (id: string) => void }) {
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState(answer?.intent.raw ?? "");
  const [thinking, setThinking] = useState(-1);
  const [words, setWords] = useState(answer ? 999 : 0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!answer) setTimeout(() => input.current?.focus(), 350);
  }, [answer]);

  function submit(text: string) {
    const t = text.trim();
    if (!t) return;
    haptic(10);
    input.current?.blur();
    setAsked(t);
    setQ("");
    onReset();
    setWords(0);
    setThinking(0);
    let i = 0;
    const iv = setInterval(() => {
      i++;
      if (i < THINKING.length) setThinking(i);
      else {
        clearInterval(iv);
        setThinking(-1);
        const ans = askConcierge(t);
        onAnswer(ans);
        const total = ans.intro.split(" ").length;
        let w = 0;
        const wi = setInterval(() => {
          w += 1;
          setWords(w);
          if (w > total + 2) clearInterval(wi);
        }, 32);
      }
    }, 380);
  }

  const introWords = answer?.intro.split(" ") ?? [];
  const introDone = words >= introWords.length;

  return (
    <div className="px-4">
      <div className="flex items-center gap-3 pt-1">
        <span className={cx("ai-orb size-11 shrink-0", thinking >= 0 && "ai-orb--thinking")} />
        <div className="min-w-0 flex-1">
          <div className="t-editorial-md">{answer || thinking >= 0 ? "Консьерж Hostess" : "Куда сегодня?"}</div>
          <div className="text-[12.5px] text-ink-3">Подберу по акциям, бюджету и настроению</div>
        </div>
        <button onClick={onClose} aria-label="Закрыть" className="press grid size-9 place-items-center rounded-full bg-stone">
          <X className="size-[18px]" />
        </button>
      </div>

      {asked && (
        <motion.div initial={{ opacity: 0, y: 10, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="ml-auto mt-4 w-fit max-w-[85%] rounded-[20px] rounded-br-[6px] bg-ink px-4 py-2.5 text-[15px] text-white">
          {asked}
        </motion.div>
      )}

      <AnimatePresence mode="wait">
        {thinking >= 0 && (
          <motion.div key={thinking} initial={{ opacity: 0, y: 6, filter: "blur(4px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -6 }} className="ai-text ai-text--shine mt-4 text-[15px] font-medium">
            {THINKING[thinking]}
          </motion.div>
        )}
      </AnimatePresence>

      {answer && thinking < 0 && (
        <div className="mt-4">
          <p className="text-[16px] leading-relaxed">
            {introWords.map((w, i) => (
              <motion.span key={i} initial={{ opacity: 0, filter: "blur(6px)" }} animate={i < words ? { opacity: 1, filter: "blur(0px)" } : {}} transition={{ duration: 0.35 }}>
                {w}{" "}
              </motion.span>
            ))}
          </p>
          {introDone && (
            <>
              <div className="-mx-4 mt-4">
                <div className="rail gap-3 pb-1">
                  {answer.picks.map((p, i) => (
                    <motion.div key={p.promo.id} initial={{ opacity: 0, y: 24, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: i * 0.09, ...spring.base }} className="snap-start">
                      <PromoMini promo={p.promo} index={i} />
                      <button onClick={() => onPick(p.venue.id)} className="mt-1.5 w-[250px] text-left text-[12.5px] leading-snug text-ink-2">
                        <span className="font-semibold text-ink">{p.venue.name}</span> · {p.reasons.slice(1, 3).join(" · ")}
                        <span className="mt-0.5 block font-semibold text-ink">≈ {tenge(p.total)}{answer.intent.people > 1 ? ` на ${answer.intent.people}` : ""} · на карте →</span>
                      </button>
                    </motion.div>
                  ))}
                </div>
              </div>
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="mt-4 text-[15px] leading-relaxed text-ink-2">
                {answer.outro}
              </motion.p>
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="mt-4 flex gap-2">
                <button
                  onClick={() => {
                    actions.saveCollection(asked, answer.picks.map((p) => p.promo.id));
                    haptic(12);
                    toast({ title: "Подборка сохранена", body: "Она в разделе «Моё»" });
                  }}
                  className="press flex h-11 flex-1 items-center justify-center gap-2 rounded-[16px] bg-ink text-[14px] font-semibold text-white"
                >
                  <Bookmark className="size-[18px]" /> Сохранить
                </button>
                <button
                  onClick={async () => {
                    const txt = `${asked}\n\n${answer.picks.map((p, i) => `${i + 1}. ${p.venue.name} — ${p.promo.title} (${p.promo.badge})`).join("\n")}`;
                    const r = await shareLink("Подборка Hostess", txt, `${location.origin}/map`);
                    if (r === "copied") toast({ title: "Подборка скопирована" });
                  }}
                  className="press flex h-11 flex-1 items-center justify-center gap-2 rounded-[16px] bg-stone text-[14px] font-semibold"
                >
                  <Send className="size-[18px]" /> Другу
                </button>
                <button onClick={() => { onReset(); setAsked(""); setTimeout(() => input.current?.focus(), 50); }} aria-label="Новый вопрос" className="press grid size-11 place-items-center rounded-[16px] bg-stone">
                  <RotateCcw className="size-[18px]" />
                </button>
              </motion.div>
            </>
          )}
        </div>
      )}

      {!answer && thinking < 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {AI_SUGGESTIONS.map((s, i) => (
            <motion.button key={s} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }} onClick={() => submit(s)} className="press rounded-[16px] border border-line bg-white px-3.5 py-2.5 text-left text-[14px] leading-snug">
              {s}
            </motion.button>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(q);
        }}
        className="mt-5 flex items-center gap-2 rounded-[22px] bg-stone p-1.5 pl-4"
      >
        <input
          ref={input}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={onFocus}
          placeholder={answer ? "Уточните: «а потише?», «ближе к центру»" : "Опишите вечер, который хотите"}
          className="min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-ink-3"
          enterKeyHint="send"
        />
        <button type="submit" disabled={!q.trim()} aria-label="Спросить" className="press grid size-10 place-items-center rounded-full bg-ink text-white disabled:opacity-30">
          <ArrowUp className="size-5" />
        </button>
      </form>
    </div>
  );
}
