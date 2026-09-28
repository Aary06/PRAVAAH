import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function fmt(n: number, digits = 1) {
  if (!Number.isFinite(n)) return "–";
  return Number(n).toFixed(digits);
}

export function riskColor(level: string) {
  switch ((level || "").toUpperCase()) {
    case "CRITICAL":
      return { bg: "bg-red-500/15", text: "text-red-400", dot: "bg-red-500", ring: "ring-red-500/40", solid: "bg-red-500" };
    case "HIGH":
      return { bg: "bg-orange-500/15", text: "text-orange-400", dot: "bg-orange-500", ring: "ring-orange-500/40", solid: "bg-orange-500" };
    case "MODERATE":
      return { bg: "bg-yellow-500/15", text: "text-yellow-400", dot: "bg-yellow-500", ring: "ring-yellow-500/40", solid: "bg-yellow-500" };
    default:
      return { bg: "bg-emerald-500/15", text: "text-emerald-400", dot: "bg-emerald-500", ring: "ring-emerald-500/40", solid: "bg-emerald-500" };
  }
}

export function riskFromScore(score: number): "LOW" | "MODERATE" | "HIGH" | "CRITICAL" {
  if (score >= 76) return "CRITICAL";
  if (score >= 51) return "HIGH";
  if (score >= 26) return "MODERATE";
  return "LOW";
}

export function severityFromLevel(level: string): "ADVISORY" | "WARNING" | "EMERGENCY" {
  if (level === "CRITICAL") return "EMERGENCY";
  if (level === "HIGH") return "WARNING";
  return "ADVISORY";
}

export function timeAgo(d: Date | string) {
  const date = typeof d === "string" ? new Date(d) : d;
  const diff = Math.max(1, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}
