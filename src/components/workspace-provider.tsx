"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { applySnapshot, createInitialSession, VILLAGES, type Session, type Snapshot } from "@/lib/catalog";
import { parseSession } from "@/lib/validation";

export const STORAGE_KEY = "pravaah-workspace-v2";
type Toast = { message: string; tone: "success" | "error" | "info" } | null;
type Workspace = {
  session: Session; ready: boolean; storage: "local" | "memory"; region: string; setRegion: (value: string) => void;
  query: string; setQuery: (value: string) => void; toast: Toast; notify: (message: string, tone?: "success" | "error" | "info") => void;
  apply: (snapshot: Snapshot) => void; acknowledge: (id: string) => void; acknowledgeAll: () => void;
  reset: () => void; importWorkspace: (raw: unknown) => void; setNotifications: (value: boolean) => void;
};
const Context = createContext<Workspace | null>(null);
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>(createInitialSession);
  const [ready, setReady] = useState(false);
  const [storage, setStorage] = useState<"local" | "memory">("local");
  const [region, setRegion] = useState("All regions");
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState<Toast>(null);
  const persistent = useRef(true);
  const notify = useCallback((message: string, tone: "success" | "error" | "info" = "success") => setToast({ message, tone }), []);
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try { setSession(parseSession(JSON.parse(stored))); }
        catch { setToast({ message: "The saved workspace could not be restored. The demo dataset has been loaded.", tone: "info" }); }
      }
    } catch { persistent.current = false; setStorage("memory"); }
    setReady(true);
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try { setSession(parseSession(JSON.parse(event.newValue))); } catch { /* Reject malformed cross-tab data. */ }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  useEffect(() => {
    if (!ready || !persistent.current) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(session)); }
    catch { persistent.current = false; setStorage("memory"); setToast({ message: "Browser storage is unavailable. Export your workspace to keep this session.", tone: "error" }); }
  }, [session, ready]);
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(null), 5500); return () => clearTimeout(timer); }, [toast]);
  const apply = useCallback((snapshot: Snapshot) => setSession(current => applySnapshot(current, snapshot)), []);
  const acknowledge = (id: string) => { setSession(current => ({ ...current, alerts: current.alerts.map(a => a.id === id && a.status === "ACTIVE" ? { ...a, status: "ACK" } : a) })); notify("Alert acknowledged in this workspace."); };
  const acknowledgeAll = () => { setSession(current => ({ ...current, alerts: current.alerts.map(a => a.status === "ACTIVE" ? { ...a, status: "ACK" } : a) })); notify("All active exercise alerts acknowledged."); };
  const reset = () => { setSession(createInitialSession()); setRegion("All regions"); setQuery(""); notify("Demo workspace restored to its initial snapshot."); };
  const importWorkspace = (raw: unknown) => { const next = parseSession(raw); setSession(next); setRegion("All regions"); setQuery(""); notify("Workspace imported. Risk scores were recomputed and validated."); };
  const setNotifications = (value: boolean) => setSession(current => ({ ...current, notifications: value }));
  return <Context.Provider value={{ session, ready, storage, region, setRegion, query, setQuery, toast, notify, apply, acknowledge, acknowledgeAll, reset, importWorkspace, setNotifications }}>{children}</Context.Provider>;
}
export function useWorkspace() { const context = useContext(Context); if (!context) throw new Error("WorkspaceProvider is missing"); return context; }
export function useVillages() {
  const { session, region, query } = useWorkspace();
  return VILLAGES.filter(v => (region === "All regions" || v.state === region) && `${v.name} ${v.district} ${v.state}`.toLowerCase().includes(query.toLowerCase())).map(v => ({ ...v, snapshot: session.snapshots[v.id] })).sort((a, b) => b.snapshot.risk.score - a.snapshot.risk.score);
}
export async function requestPrediction(endpoint: string, body: unknown, signal?: AbortSignal): Promise<{ prediction: Snapshot; note?: string; done?: boolean }> {
  const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: signal ?? AbortSignal.timeout(12000) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.details?.join(" · ") ?? data.error ?? "Unable to compute prediction");
  return data;
}
