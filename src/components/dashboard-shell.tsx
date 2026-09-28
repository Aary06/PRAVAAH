"use client";
import { useState, type ReactNode } from "react";
import { CheckCircle2, CircleAlert, Info } from "lucide-react";
import { Sidebar } from "./sidebar";
import { Navbar } from "./navbar";
import { useWorkspace } from "./workspace-provider";
export function DashboardShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { toast, storage } = useWorkspace();
  const Icon = toast?.tone === "error" ? CircleAlert : toast?.tone === "info" ? Info : CheckCircle2;
  return <div className="application"><a className="skip-link" href="#main-content">Skip to content</a><Sidebar open={open} close={() => setOpen(false)}/><div className="app-body"><Navbar onMenu={() => setOpen(true)}/>{storage === "memory" && <div className="storage-warning">Browser persistence is unavailable. Export your workspace before closing this page.</div>}<main id="main-content" className="main-content">{children}</main><footer className="app-footer"><span><span className="status-dot"/>PRAVAAH · SIH26192 prototype</span><span>Illustrative data. Not for emergency decisions.</span><span>SERVERLESS <b>v2.0</b></span></footer></div>{toast && <div className={`toast toast-${toast.tone}`} role={toast.tone === "error" ? "alert" : "status"}><Icon size={18}/><span>{toast.message}</span></div>}</div>;
}
