import { computeRisk, type RiskInputs, type RiskResult, type RiskLevel } from "./risk-engine";

export const DEMO_TIME = "2026-07-18T08:30:00.000Z";
export const DEMO_NOTICE = "Demonstration only. Sensor readings, risk scores, planning windows and routes are illustrative. Follow official local warnings.";
export type Village = {
  id: number; name: string; district: string; state: string; latitude: number; longitude: number;
  population: number; elevation: number; slope: number; flowAccumulation: number; historicalEventCount: number;
};
type VillageSeed = [string, string, string, number, number, number, number, number, number, number, number, number, number];
// Real place names / approximate coordinates; all demographic, terrain and sensor
// attributes are illustrative fixtures, not official measurements or inventory.
const seeds: VillageSeed[] = [
  ["Joshimath", "Chamoli", "Uttarakhand", 30.5525, 79.5639, 16709, 1890, 34, .72, 4, 45, 93, 3.8],
  ["Tapovan", "Chamoli", "Uttarakhand", 30.493, 79.626, 1240, 2000, 41, .75, 3, 32, 87, 3.1],
  ["Malpa", "Pithoragarh", "Uttarakhand", 30.03, 80.73, 420, 2340, 46, .8, 5, 12, 68, 1.5],
  ["Munnar", "Idukki", "Kerala", 10.0889, 77.0595, 32000, 1580, 28, .62, 3, 18, 75, 2.0],
  ["Kalpetta", "Wayanad", "Kerala", 11.608, 76.083, 2100, 880, 30, .68, 2, 8, 62, 1.4],
  ["Pettimudi", "Idukki", "Kerala", 10.131, 77.018, 350, 1400, 48, .74, 4, 25, 83, 2.8],
  ["Chungthang", "Mangan", "Sikkim", 27.6026, 88.6466, 3400, 1790, 38, .82, 3, 48, 94, 4.1],
  ["Lachen", "Mangan", "Sikkim", 27.7269, 88.55, 1050, 2750, 32, .58, 2, 2, 43, .8],
  ["Cherrapunji", "East Khasi Hills", "Meghalaya", 25.3019, 91.7053, 11200, 1430, 36, .9, 6, 30, 86, 2.9],
  ["Mawlynnong", "East Khasi Hills", "Meghalaya", 25.201, 91.916, 520, 340, 26, .7, 3, 7, 58, 1.1],
  ["Bageshwar", "Bageshwar", "Uttarakhand", 29.8382, 79.7711, 9072, 1004, 22, .66, 2, 3, 48, .9],
  ["Gangotri", "Uttarkashi", "Uttarakhand", 30.9946, 78.9384, 680, 3415, 44, .5, 4, 8, 59, 1.3],
  ["Sonamarg", "Ganderbal", "Jammu & Kashmir", 34.3037, 75.2932, 1120, 2800, 35, .52, 1, 1, 34, .6],
  ["Kodaikanal", "Dindigul", "Tamil Nadu", 10.2381, 77.4892, 3650, 2133, 30, .48, 2, 4, 55, 1.0],
  ["Darjeeling", "Darjeeling", "West Bengal", 27.041, 88.2663, 11800, 2045, 34, .6, 5, 13, 76, 1.8],
  ["Kalimpong", "Kalimpong", "West Bengal", 27.0656, 88.4703, 4900, 1250, 28, .56, 3, 16, 74, 2.2],
  ["Kedarnath", "Rudraprayag", "Uttarakhand", 30.7352, 79.0669, 1200, 3553, 42, .86, 6, 40, 94, 3.9],
  ["Dharamshala", "Kangra", "Himachal Pradesh", 32.219, 76.323, 1870, 1457, 29, .61, 3, 10, 62, 1.6],
  ["Manali", "Kullu", "Himachal Pradesh", 32.2432, 77.1892, 8096, 2050, 27, .52, 2, 5, 57, 1.2],
  ["Kullu", "Kullu", "Himachal Pradesh", 31.9579, 77.1095, 4560, 1279, 21, .76, 4, 15, 75, 2.1],
  ["Rishikesh", "Dehradun", "Uttarakhand", 30.0869, 78.2676, 7200, 340, 18, .82, 4, 10, 73, 2.0],
  ["Tezpur", "Sonitpur", "Assam", 26.6528, 92.7926, 6800, 48, 4, .88, 5, 6, 65, 1.5],
  ["Guwahati", "Kamrup", "Assam", 26.1445, 91.7362, 12000, 55, 12, .85, 5, 18, 82, 2.7],
  ["Dibrugarh", "Dibrugarh", "Assam", 27.4728, 94.9120, 5500, 108, 6, .74, 3, 1, 38, .5],
];
export const VILLAGES: Village[] = seeds.map((s, n) => ({ id: n + 1, name: s[0], district: s[1], state: s[2], latitude: s[3], longitude: s[4], population: s[5], elevation: s[6], slope: s[7], flowAccumulation: s[8], historicalEventCount: s[9] }));
export const STATES = [...new Set(VILLAGES.map(v => v.state))].sort();
export const SENSOR_TYPES = ["RAIN", "SOIL", "WATER", "WEATHER"] as const;
export type Sensor = { id: string; villageId: number; type: typeof SENSOR_TYPES[number]; status: "ONLINE" | "OFFLINE"; battery: number; latitude: number; longitude: number };
export const SENSORS: Sensor[] = VILLAGES.flatMap(v => SENSOR_TYPES.map((type, j) => ({ id: `${["RF", "SM", "WL", "WS"][j]}-${String(v.id).padStart(3, "0")}`, villageId: v.id, type, status: (v.id * 4 + j) % 13 === 0 ? "OFFLINE" : "ONLINE", battery: 52 + ((v.id * 9 + j * 13) % 48), latitude: v.latitude + .003 * (j - 1), longitude: v.longitude + .004 * (j - 2) })));
export const SAFE_ZONES = VILLAGES.map(v => ({ id: v.id, villageId: v.id, name: `${v.name} · School relief point`, latitude: v.latitude + .018, longitude: v.longitude + .012, distanceKm: 1.6 + (v.id % 4) * .4, estimatedMinutes: 18 + (v.id % 4) * 5, capacity: 300 + (v.id % 5) * 150, verified: false as const }));
export const HISTORICAL_EVENTS = [
  { id: 1, name: "Teesta basin flooding", villageId: 7, date: "2023-10-04", type: "GLOF", severity: "CRITICAL" as RiskLevel, description: "The South Lhonak lake outburst affected the Teesta basin. Contextual event reference, not a calibrated training sample.", source: "https://ndma.gov.in/" },
  { id: 2, name: "Meghalaya monsoon flooding", villageId: 9, date: "2022-06-17", type: "FLOOD", severity: "HIGH" as RiskLevel, description: "Heavy monsoon rainfall caused regional flooding. Readings in the simulation are synthetic, not an event reconstruction.", source: "https://mausam.imd.gov.in/" },
  { id: 3, name: "Chamoli flood disaster", villageId: 2, date: "2021-02-07", type: "FLASH FLOOD", severity: "CRITICAL" as RiskLevel, description: "A rock and ice avalanche triggered a destructive flood in the Rishiganga–Dhauliganga valleys. A rainfall-only model cannot cover this mechanism.", source: "https://ndma.gov.in/" },
  { id: 4, name: "Pettimudi landslide", villageId: 6, date: "2020-08-07", type: "LANDSLIDE", severity: "HIGH" as RiskLevel, description: "Rain-triggered slope failure in Idukki. Included as supporting terrain context, not a flood-target label.", source: "https://sdma.kerala.gov.in/" },
  { id: 5, name: "Kerala monsoon floods", villageId: 4, date: "2018-08-15", type: "FLOOD", severity: "CRITICAL" as RiskLevel, description: "Widespread flooding during the 2018 monsoon. Regional context only; no local casualty or rainfall claims are inferred.", source: "https://sdma.kerala.gov.in/" },
  { id: 6, name: "Uttarakhand flood disaster", villageId: 17, date: "2013-06-17", type: "FLASH FLOOD", severity: "CRITICAL" as RiskLevel, description: "Extreme precipitation and cascading hazards affected the Kedarnath valley. The demo is not a replay of observed event measurements.", source: "https://ndma.gov.in/" },
];
export type Snapshot = { villageId: number; inputs: RiskInputs; risk: RiskResult; createdAt: string; source: "demo" | "manual" | "telemetry" };
export type Alert = { id: string; villageId: number; level: RiskLevel; title: string; message: string; status: "ACTIVE" | "ACK" | "EXPIRED"; issuedAt: string };
export type HistorySample = { villageId: number; timestamp: string; rainfall: number; soil: number; water: number; score: number };
export type Session = { version: 2; updatedAt: string; snapshots: Record<number, Snapshot>; alerts: Alert[]; history: HistorySample[]; notifications: boolean };
export function inputsFor(v: Village, rain: number, soil: number, water: number, forecast = rain * 3): RiskInputs {
  return { rainfall1h: rain, rainfall3h: rain * 2.4, rainfall6h: rain * 4.2, rainfall12h: rain * 7, rainfall24h: rain * 10, rainfall72h: rain * 18, forecastRainfall: forecast, soilMoisture: soil, waterLevel: water, elevation: v.elevation, slope: v.slope, flowAccumulation: v.flowAccumulation, historicalEventCount: v.historicalEventCount };
}
export function makeSnapshot(v: Village, inputs: RiskInputs, source: Snapshot["source"] = "demo", time = new Date().toISOString()): Snapshot {
  return { villageId: v.id, inputs, risk: computeRisk(inputs), createdAt: time, source };
}
export function makeAlert(s: Snapshot): Alert {
  const village = VILLAGES.find(v => v.id === s.villageId)!;
  return { id: `${s.villageId}-${s.createdAt}-${s.risk.level}`, villageId: s.villageId, level: s.risk.level, title: s.risk.level === "CRITICAL" ? "Critical flash-flood scenario" : s.risk.level === "HIGH" ? "Elevated flash-flood scenario" : "Flood-risk advisory", message: `${village.name}: illustrative risk ${s.risk.score}/100. ${s.risk.level === "CRITICAL" ? "Exercise action: review the evacuation plan and contact the response team." : "Exercise action: monitor rainfall, check local conditions and prepare response resources."} This is a simulation, not an official warning.`, status: "ACTIVE", issuedAt: s.createdAt };
}
export function createInitialSession(): Session {
  const snapshots: Record<number, Snapshot> = {};
  const history: HistorySample[] = [];
  VILLAGES.forEach((v, i) => {
    const seed = seeds[i];
    snapshots[v.id] = makeSnapshot(v, inputsFor(v, seed[10], seed[11], seed[12]), "demo", DEMO_TIME);
    for (let h = 0; h < 12; h++) {
      const scale = .34 + h / 17;
      const input = inputsFor(v, seed[10] * scale, seed[11] * (.68 + h / 35), seed[12] * (.55 + h / 25));
      history.push({ villageId: v.id, timestamp: new Date(Date.parse(DEMO_TIME) - (11 - h) * 1800000).toISOString(), rainfall: input.rainfall1h, soil: input.soilMoisture, water: input.waterLevel, score: computeRisk(input).score });
    }
  });
  return { version: 2, updatedAt: DEMO_TIME, snapshots, alerts: Object.values(snapshots).filter(s => s.risk.score >= 51).map(makeAlert).sort((a, b) => (a.level === "CRITICAL" ? -1 : 1) - (b.level === "CRITICAL" ? -1 : 1)), history, notifications: true };
}
export function applySnapshot(session: Session, snapshot: Snapshot): Session {
  const previous = session.snapshots[snapshot.villageId];
  let alerts = session.alerts;
  if (previous?.risk.level !== snapshot.risk.level) {
    alerts = alerts.map(a => a.villageId === snapshot.villageId && a.status === "ACTIVE" ? { ...a, status: "EXPIRED" as const } : a);
    if (snapshot.risk.score >= 26) alerts = [makeAlert(snapshot), ...alerts];
  }
  const history = [...session.history, { villageId: snapshot.villageId, timestamp: snapshot.createdAt, rainfall: snapshot.inputs.rainfall1h, soil: snapshot.inputs.soilMoisture, water: snapshot.inputs.waterLevel, score: snapshot.risk.score }];
  return { ...session, updatedAt: snapshot.createdAt, snapshots: { ...session.snapshots, [snapshot.villageId]: snapshot }, alerts: alerts.slice(0, 200), history: history.filter((s, index, all) => s.villageId !== snapshot.villageId || index >= all.length - 80).slice(-1500) };
}
export const DEMO_STEPS = [
  { rain: 1, soil: 35, water: .5, note: "Baseline established. Catchment conditions are calm." },
  { rain: 4, soil: 48, water: .8, note: "Rainfall begins across the upper catchment." },
  { rain: 8, soil: 60, water: 1.2, note: "Soil moisture is increasing. Monitor surface runoff." },
  { rain: 14, soil: 70, water: 1.8, note: "Sustained rain increases runoff into drainage channels." },
  { rain: 22, soil: 78, water: 2.3, note: "An advisory is triggered. Check response readiness." },
  { rain: 30, soil: 85, water: 2.8, note: "High-risk scenario. Prepare the evacuation exercise." },
  { rain: 40, soil: 91, water: 3.3, note: "Saturation and river rise compound the risk." },
  { rain: 52, soil: 95, water: 3.8, note: "Critical threshold crossed. Review the exercise alert." },
  { rain: 65, soil: 98, water: 4.2, note: "Response teams review designated shelter capacity." },
  { rain: 78, soil: 99, water: 4.6, note: "Scenario complete. Inspect alerts and export the report." },
];
