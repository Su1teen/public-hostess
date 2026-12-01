import { useMemo } from "react";
import { createStore } from "./store";
import type { CreativeSpec } from "@/data/creatives";
import type { ScenarioId } from "@/data/studio";

export const AI_TOKEN_COST = 15;

export type StudioPlanId = "start" | "pro" | "flagship";

export const STUDIO_PLANS: {
  id: StudioPlanId;
  name: string;
  priceMonth: number;
  monthlyTokens: number;
  tagline: string;
  perks: string[];
  popular?: boolean;
}[] = [
  {
    id: "start",
    name: "Start",
    priceMonth: 0,
    monthlyTokens: 100,
    tagline: "Базовая аналитика и первые акции",
    perks: ["100 токенов ИИ каждый месяц", "Базовая аналитика просмотров", "До 2 активных акций в ленте"],
  },
  {
    id: "pro",
    name: "Pro",
    priceMonth: 29900,
    monthlyTokens: 600,
    tagline: "Полный ИИ-аналитик и генератор креативов",
    perks: ["600 токенов ИИ каждый месяц", "ИИ-аналитик, меню-матрица и финансы", "Генерация креативов 4:5 и 9:16"],
    popular: true,
  },
  {
    id: "flagship",
    name: "Flagship",
    priceMonth: 69900,
    monthlyTokens: 2000,
    tagline: "Приоритет в городе и максимум генераций",
    perks: ["2 000 токенов ИИ каждый месяц", "Приоритетный показ в ленте и на карте", "Авто-публикация в Instagram, 2ГИС и Telegram"],
  },
];

export const TOKEN_PACKS: {
  id: string;
  tokens: number;
  price: number;
  badge?: string;
}[] = [
  { id: "pack-150", tokens: 150, price: 4900 },
  { id: "pack-500", tokens: 500, price: 12900, badge: "Популярный" },
  { id: "pack-1500", tokens: 1500, price: 29900, badge: "Выгода 40%" },
];

export type TokenTx = {
  id: string;
  venueId: string;
  delta: number;
  label: string;
  category: "ai" | "creative" | "menu" | "topup" | "plan";
  at: number;
};

export type PromoDraft = {
  id: string;
  venueId: string;
  title: string;
  mechanic: string;
  scenario: ScenarioId | "manual";
  window: string;
  discount: number;
  forecast: { guests: number; profitDelta: number; breakevenUplift: number };
  status: "draft" | "scheduled" | "live";
  createdAt: number;
};

export type SavedCreative = { id: string; venueId: string; spec: CreativeSpec; draftId?: string; createdAt: number };

export type Publication = {
  id: string;
  venueId: string;
  creativeId: string;
  spec: CreativeSpec;
  channels: string[];
  caption: string;
  when: string;
  at: number;
};

export type UploadedFile = { id: string; venueId: string; name: string; kind: string; size: number; found: string; at: number };

type StudioState = {
  drafts: PromoDraft[];
  creatives: SavedCreative[];
  publications: Publication[];
  files: UploadedFile[];
  connected: Record<string, string[]>;
  tokenBalances: Record<string, number>;
  plans: Record<string, StudioPlanId>;
  tokenLogs: TokenTx[];
};

export const studioStore = createStore<StudioState>("ph.studio.v2", {
  drafts: [],
  creatives: [],
  publications: [],
  files: [],
  connected: {},
  tokenBalances: {},
  plans: {},
  tokenLogs: [],
});

const uid = () => Math.random().toString(36).slice(2, 9);

/** Детерминированный стартовый баланс токенов для каждого заведения строго в диапазоне 200–1000. */
export function initialTokensFor(venueId: string): number {
  let h = 2166136261;
  for (let i = 0; i < venueId.length; i++) {
    h ^= venueId.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const steps = Math.abs(h) % 161; // 0..160 -> *5 = 0..800 -> +200 = 200..1000
  return 200 + steps * 5;
}

function defaultLogsFor(venueId: string): TokenTx[] {
  const now = Date.now();
  return [
    { id: `seed-1-${venueId}`, venueId, delta: -15, label: "ИИ-аналитик · разбор тихого окна", category: "ai", at: now - 1000 * 60 * 35 },
    { id: `seed-2-${venueId}`, venueId, delta: -15, label: "ИИ-варианты креатива 4:5", category: "creative", at: now - 1000 * 60 * 140 },
    { id: `seed-3-${venueId}`, venueId, delta: -15, label: "ИИ-фото для обложки акции", category: "creative", at: now - 1000 * 60 * 320 },
    { id: `seed-4-${venueId}`, venueId, delta: -15, label: "Матрица меню и расчёт маржи", category: "menu", at: now - 1000 * 60 * 60 * 18 },
    { id: `seed-5-${venueId}`, venueId, delta: 600, label: "Ежемесячное начисление · тариф Pro", category: "plan", at: now - 1000 * 60 * 60 * 24 * 6 },
  ];
}

export const studio = {
  addDraft(d: Omit<PromoDraft, "id" | "createdAt" | "status">) {
    const draft: PromoDraft = { ...d, id: uid(), createdAt: Date.now(), status: "draft" };
    studioStore.set((s) => ({ ...s, drafts: [draft, ...s.drafts] }));
    return draft;
  },
  setDraftStatus(id: string, status: PromoDraft["status"]) {
    studioStore.set((s) => ({ ...s, drafts: s.drafts.map((d) => (d.id === id ? { ...d, status } : d)) }));
  },
  removeDraft(id: string) {
    studioStore.set((s) => ({ ...s, drafts: s.drafts.filter((d) => d.id !== id) }));
  },
  saveCreative(venueId: string, spec: CreativeSpec, draftId?: string) {
    const c: SavedCreative = { id: uid(), venueId, spec, draftId, createdAt: Date.now() };
    studioStore.set((s) => ({ ...s, creatives: [c, ...s.creatives].slice(0, 60) }));
    return c;
  },
  publish(p: Omit<Publication, "id" | "at">) {
    const pub: Publication = { ...p, id: uid(), at: Date.now() };
    studioStore.set((s) => ({ ...s, publications: [pub, ...s.publications].slice(0, 60) }));
    return pub;
  },
  addFile(f: Omit<UploadedFile, "id" | "at">) {
    studioStore.set((s) => ({ ...s, files: [{ ...f, id: uid(), at: Date.now() }, ...s.files] }));
  },
  toggleConnect(venueId: string, integration: string) {
    studioStore.set((s) => {
      const cur = s.connected[venueId] ?? DEFAULT_CONNECTED;
      const next = cur.includes(integration) ? cur.filter((x) => x !== integration) : [...cur, integration];
      return { ...s, connected: { ...s.connected, [venueId]: next } };
    });
  },
  getBalance(venueId: string) {
    const s = studioStore.get();
    return s.tokenBalances[venueId] ?? initialTokensFor(venueId);
  },
  spendTokens(venueId: string, amount: number, label: string, category: "ai" | "creative" | "menu" = "ai"): boolean {
    const cur = studio.getBalance(venueId);
    if (cur < amount) return false;
    const tx: TokenTx = { id: uid(), venueId, delta: -amount, label, category, at: Date.now() };
    studioStore.set((s) => ({
      ...s,
      tokenBalances: { ...s.tokenBalances, [venueId]: cur - amount },
      tokenLogs: [tx, ...s.tokenLogs].slice(0, 120),
    }));
    return true;
  },
  topUpTokens(venueId: string, amount: number, label: string) {
    const cur = studio.getBalance(venueId);
    const tx: TokenTx = { id: uid(), venueId, delta: amount, label, category: "topup", at: Date.now() };
    studioStore.set((s) => ({
      ...s,
      tokenBalances: { ...s.tokenBalances, [venueId]: cur + amount },
      tokenLogs: [tx, ...s.tokenLogs].slice(0, 120),
    }));
  },
  setPlan(venueId: string, planId: StudioPlanId) {
    const plan = STUDIO_PLANS.find((p) => p.id === planId)!;
    const cur = studio.getBalance(venueId);
    const bonus = plan.monthlyTokens;
    const tx: TokenTx = {
      id: uid(),
      venueId,
      delta: bonus,
      label: `Подписка ${plan.name} · начисление токенов`,
      category: "plan",
      at: Date.now(),
    };
    studioStore.set((s) => ({
      ...s,
      plans: { ...s.plans, [venueId]: planId },
      tokenBalances: { ...s.tokenBalances, [venueId]: cur + bonus },
      tokenLogs: [tx, ...s.tokenLogs].slice(0, 120),
    }));
  },
};

export const DEFAULT_CONNECTED = ["iiko", "instagram", "2gis", "kaspi"];
export const useConnected = (venueId: string) => studioStore.use((s) => s.connected[venueId] ?? DEFAULT_CONNECTED);

export function useStudioTokens(venueId: string) {
  const balances = studioStore.use((s) => s.tokenBalances);
  const plans = studioStore.use((s) => s.plans);
  const allLogs = studioStore.use((s) => s.tokenLogs);

  return useMemo(() => {
    const balance = balances[venueId] ?? initialTokensFor(venueId);
    const planId: StudioPlanId = plans[venueId] ?? "pro";
    const plan = STUDIO_PLANS.find((p) => p.id === planId) ?? STUDIO_PLANS[1];
    const customLogs = allLogs.filter((x) => x.venueId === venueId);
    const logs = [...customLogs, ...defaultLogsFor(venueId)];

    const spentBy = {
      ai: 90,
      creative: 120,
      menu: 45,
    };
    customLogs.forEach((tx) => {
      if (tx.delta < 0 && (tx.category === "ai" || tx.category === "creative" || tx.category === "menu")) {
        spentBy[tx.category] += Math.abs(tx.delta);
      }
    });
    const usedThisMonth = spentBy.ai + spentBy.creative + spentBy.menu;

    return { balance, planId, plan, logs, spentBy, usedThisMonth };
  }, [balances, plans, allLogs, venueId]);
}

/** Списки стора по заведению: селектор возвращает стабильный массив, фильтр — в useMemo (без бесконечного ререндера). */
export function useVenueList<K extends "drafts" | "creatives" | "publications" | "files">(key: K, venueId: string): StudioState[K] {
  const all = studioStore.use((s) => s[key]);
  return useMemo(() => (all as { venueId: string }[]).filter((x) => x.venueId === venueId) as StudioState[K], [all, venueId]);
}
