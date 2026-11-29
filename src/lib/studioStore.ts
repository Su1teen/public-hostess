import { useMemo } from "react";
import { createStore } from "./store";
import type { CreativeSpec } from "@/data/creatives";
import type { ScenarioId } from "@/data/studio";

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
};

export const studioStore = createStore<StudioState>("ph.studio.v1", {
  drafts: [],
  creatives: [],
  publications: [],
  files: [],
  connected: {},
});

const uid = () => Math.random().toString(36).slice(2, 9);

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
};

export const DEFAULT_CONNECTED = ["iiko", "instagram", "2gis", "kaspi"];
export const useConnected = (venueId: string) => studioStore.use((s) => s.connected[venueId] ?? DEFAULT_CONNECTED);

/** Списки стора по заведению: селектор возвращает стабильный массив, фильтр — в useMemo (без бесконечного ререндера). */
export function useVenueList<K extends "drafts" | "creatives" | "publications" | "files">(key: K, venueId: string): StudioState[K] {
  const all = studioStore.use((s) => s[key]);
  return useMemo(() => (all as { venueId: string }[]).filter((x) => x.venueId === venueId) as StudioState[K], [all, venueId]);
}
