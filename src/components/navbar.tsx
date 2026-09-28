"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, Bell, Menu, ChevronRight, PanelLeft, HardDrive, X } from "lucide-react";
import { VILLAGES } from "@/lib/catalog";
import { useWorkspace } from "./workspace-provider";
const labels: Record<string, string> = { map: "Live risk map", predictions: "Predictions", villages: "Villages & wards", sensors: "Sensor network", alerts: "Alerts & warnings", evacuation: "Evacuation planner", history: "Event archive", demo: "Simulation studio", settings: "Settings & deployment", weather: "Weather intelligence" };
export function Navbar({ onMenu }: { onMenu: () => void }) {
  const { query, setQuery, session, storage } = useWorkspace();
  const pathname = usePathname();
  const [focused, setFocused] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const results = VILLAGES.filter(v => `${v.name} ${v.district} ${v.state}`.toLowerCase().includes(query.toLowerCase())).slice(0, 5);
  const active = session.alerts.filter(a => a.status === "ACTIVE").length;
  useEffect(() => { const handler = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key === "k") { e.preventDefault(); ref.current?.focus(); } if (e.key === "Escape") setFocused(false); }; window.addEventListener("keydown", handler); return () => window.removeEventListener("keydown", handler); }, []);
  return <header className="topbar"><div className="breadcrumbs"><button className="icon-button mobile-menu" aria-label="Open navigation" onClick={onMenu}><Menu size={20}/></button><PanelLeft size={16} className="desktop-icon"/><span>Workspace</span><ChevronRight size={13}/><strong>{labels[pathname.split("/")[2]] ?? "Overview"}</strong></div><div className="topbar-right"><div className="global-search"><Search size={16}/><input ref={ref} aria-label="Search villages" placeholder="Search a village…" value={query} onChange={e => setQuery(e.target.value)} onFocus={() => setFocused(true)} onBlur={() => setTimeout(() => setFocused(false), 160)}/>{query ? <button onClick={() => setQuery("")} aria-label="Clear search"><X size={13}/></button> : <kbd>⌘ K</kbd>}{focused && query && <div className="search-results">{results.length ? results.map(v => <Link key={v.id} href={`/dashboard/villages/${v.id}`} onClick={() => { setFocused(false); setQuery(""); }}><strong>{v.name}</strong><span>{v.district} · {v.state}</span></Link>) : <p>No villages found.</p>}</div>}</div><span className="storage-chip" title="Workspace data stays in this browser; it is not shared between users."><HardDrive size={13}/>{storage === "local" ? "Local workspace" : "Session only"}</span><Link className="notification-button" href="/dashboard/alerts" aria-label={`${active} active alerts`}><Bell size={19}/>{active > 0 && <i/>}</Link><div className="profile-avatar" title="Demo operator — no authentication configured">DO</div></div></header>;
}
