import { VILLAGES, type Session } from "./catalog";
export function download(content: string, filename: string, type = "application/json") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url; link.download = filename; document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function exportReport(session: Session) {
  const escape = (v: string | number) => `"${String(v).replace(/^[=+@-]/, "'$&").replaceAll('"', '""')}"`;
  const rows: (string | number)[][] = [["PRAVAAH DEMO REPORT — NOT AN OFFICIAL WARNING"], ["Village", "District", "State", "Risk score", "Risk level", "Illustrative lead time (min)", "Rainfall (mm/h)", "Relative soil moisture (%)", "Water level (m)", "Source", "Timestamp", "Model"]];
  VILLAGES.forEach(v => { const s = session.snapshots[v.id]; rows.push([v.name, v.district, v.state, s.risk.score, s.risk.level, s.risk.leadTimeMinutes, s.inputs.rainfall1h, s.inputs.soilMoisture, s.inputs.waterLevel, s.source, s.createdAt, s.risk.modelVersion]); });
  download(rows.map(row => row.map(escape).join(",")).join("\r\n"), "pravaah-risk-report.csv", "text/csv;charset=utf-8");
}
export function formatTime(time: string) { return new Date(time).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" }); }
export function formatDate(time: string) { return new Date(time).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }); }
