import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
export const metadata: Metadata = {
  title: { default: "PRAVAAH — Flood Risk Intelligence", template: "%s | PRAVAAH" },
  description: "An explainable, database-free flash-flood risk simulation workspace. Explore village risk, sensors, alerts and response planning. Built for Vercel.",
  applicationName: "PRAVAAH", icons: { icon: "/icon.svg" },
};
export const viewport: Viewport = { themeColor: "#0e151f", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: { children: ReactNode }) { return <html lang="en"><body>{children}</body></html>; }
