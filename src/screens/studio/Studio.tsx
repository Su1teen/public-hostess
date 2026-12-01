import { motion } from "motion/react";
import { Send } from "lucide-react";
import { createContext, lazy, Suspense, useCallback, useContext, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router";
import { venueById } from "@/data/venues";
import { studioFor, WORDS, type StudioData } from "@/data/studio";
import { BackButton, PageShell } from "@/components/PageShell";
import { ICON_STROKE, TokenCoin, VenueAvatar, toast } from "@/components/ui";
import { useStudioTokens } from "@/lib/studioStore";
import { cx, haptic, shareLink } from "@/lib/utils";
import { mln } from "@/components/studio/kit";
import { Overview } from "./Overview";

const AiAnalyst = lazy(() => import("./AiAnalyst"));
const Creatives = lazy(() => import("./Creatives"));
const MenuLab = lazy(() => import("./MenuLab"));
const Finance = lazy(() => import("./Finance"));
const Marketing = lazy(() => import("./Marketing"));
const DataHub = lazy(() => import("./DataHub"));
const Billing = lazy(() => import("./Billing"));
const History = lazy(() => import("./History"));

export type TabId = "overview" | "ai" | "creatives" | "history" | "menu" | "finance" | "marketing" | "data" | "billing";

/** Передача контекста между вкладками: из чата ИИ → в креативы, из меню → в чат и т.д. */
export type Handoff =
  | { to: "ai"; scenario: string; auto?: boolean }
  | { to: "creatives"; draftId?: string; template?: string; galleryId?: string }
  | null;

type Ctx = {
  d: StudioData;
  tab: TabId;
  go: (tab: TabId, handoff?: Handoff) => void;
  handoff: Handoff;
  consume: () => void;
};
const StudioCtx = createContext<Ctx | null>(null);
export const useStudio = () => {
  const c = useContext(StudioCtx);
  if (!c) throw new Error("useStudio вне Studio");
  return c;
};

export default function Studio() {
  const { id = "" } = useParams();
  const v = venueById[id];
  const [params, setParams] = useSearchParams();
  const tab = (params.get("tab") as TabId) || "overview";
  const [handoff, setHandoff] = useState<Handoff>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const d = useMemo(() => (v ? studioFor(v) : null), [v]);
  const { balance } = useStudioTokens(id || "pech");

  const go = useCallback(
    (next: TabId, h: Handoff = null) => {
      haptic(6);
      setHandoff(h);
      setParams((p) => {
        const n = new URLSearchParams(p);
        if (next === "overview") n.delete("tab");
        else n.set("tab", next);
        return n;
      }, { replace: true });
      scroller.current?.scrollTo({ top: 0 });
    },
    [setParams],
  );
  const consume = useCallback(() => setHandoff(null), []);

  if (!v || !d) return null;
  const W = WORDS[d.vertical];
  const TABS: { id: TabId; label: string }[] = [
    { id: "overview", label: "Обзор" },
    { id: "ai", label: "ИИ-аналитик" },
    { id: "creatives", label: "Креативы" },
    { id: "history", label: "История" },
    { id: "menu", label: W.menu },
    { id: "finance", label: "Финансы" },
    { id: "marketing", label: "Маркетинг" },
    { id: "data", label: "Данные" },
    { id: "billing", label: "Подписка" },
  ];

  return (
    <StudioCtx.Provider value={{ d, tab, go, handoff, consume }}>
      <PageShell scrollRef={scroller}>
        {/* Шапка + вкладки — липкие, со стеклом только там, где под ними едет контент */}
        <header className="sticky top-0 z-30 bg-canvas/88 backdrop-blur-xl backdrop-saturate-150">
          <div className="flex items-center gap-2.5 px-4 pt-safe">
            <BackButton glass={false} />
            <VenueAvatar venue={v} size={36} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h1 className="truncate text-[17px] font-semibold tracking-[-0.02em]">{v.name}</h1>
                <button
                  type="button"
                  onClick={() => go("billing")}
                  aria-label={`Осталось ${balance} токенов`}
                  className="press inline-flex shrink-0 items-center gap-1 rounded-full bg-[#f9ebef] px-2 py-0.5 text-[12px] font-semibold text-[#800020] t-num"
                >
                  <TokenCoin size={14} />
                  <span>{balance}</span>
                </button>
              </div>
              <div className="t-caption truncate !text-[12px]">Hostess Studio · {v.cuisine.split("·")[0].trim()}</div>
            </div>
            <button
              type="button"
              onClick={async () => {
                const k = d.kpi;
                const txt = `${v.name} · Hostess Studio\n• Выручка за ноябрь: ${mln(k.revenueMonth)}\n• Гостей: ${k.guestsMonth.toLocaleString("ru-RU")}\n• Доля Hostess: ${Math.round(k.hostessShare * 100)}%\n• ROMI Hostess: ${k.romi.toFixed(1)}×`;
                const r = await shareLink(`Отчёт: ${v.name}`, txt, `${location.origin}/business/${v.id}`);
                if (r === "copied") toast({ title: "Отчёт скопирован", body: "Можно вставить в WhatsApp владельцу" });
              }}
              aria-label="Отправить отчёт владельцу"
              className="press grid size-10 place-items-center rounded-full bg-surface text-ink shadow-[var(--shadow-soft)]"
            >
              <Send className="size-4" strokeWidth={ICON_STROKE} />
            </button>
          </div>
          <nav className="rail mt-3 gap-1 pb-2.5" aria-label="Разделы Studio">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => go(t.id)}
                aria-current={tab === t.id ? "page" : undefined}
                className={cx(
                  "h-9 shrink-0 rounded-full px-3.5 text-[13.5px] font-semibold transition-[background-color,color] duration-200",
                  tab === t.id ? "bg-ink text-white" : "text-ink-2 hover:text-ink",
                )}
              >
                {t.label}
              </button>
            ))}
          </nav>
          <div className="h-px bg-line" />
        </header>

        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        >
          <Suspense fallback={<TabSkeleton />}>
            {tab === "overview" && <Overview />}
            {tab === "ai" && <AiAnalyst />}
            {tab === "creatives" && <Creatives />}
            {tab === "history" && <History />}
            {tab === "menu" && <MenuLab />}
            {tab === "finance" && <Finance />}
            {tab === "marketing" && <Marketing />}
            {tab === "data" && <DataHub />}
            {tab === "billing" && <Billing />}
          </Suspense>
        </motion.div>
      </PageShell>
    </StudioCtx.Provider>
  );
}

function TabSkeleton() {
  return (
    <div className="space-y-3 p-4">
      <div className="skeleton h-28 rounded-[22px]" />
      <div className="skeleton h-48 rounded-[22px]" />
      <div className="skeleton h-40 rounded-[22px]" />
    </div>
  );
}
