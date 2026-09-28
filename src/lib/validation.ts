import { z } from "zod";
import { VILLAGES, inputsFor, makeSnapshot, type Session, type Alert } from "./catalog";
import type { RiskInputs } from "./risk-engine";
const finite = (max: number, min = 0) => z.number().finite().min(min).max(max);
export const villageIdSchema = z.number().int().refine(id => VILLAGES.some(v => v.id === id), "Unknown village");
export const inputsSchema = z.object({
  rainfall1h: finite(500), rainfall3h: finite(1500), rainfall6h: finite(3000),
  rainfall12h: finite(6000), rainfall24h: finite(12000), rainfall72h: finite(36000),
  forecastRainfall: finite(3000), soilMoisture: finite(100), soilSaturation: finite(1).optional(),
  elevation: finite(9000, -500), slope: finite(90), flowAccumulation: finite(1),
  waterLevel: finite(50), historicalEventCount: finite(1000), slopeAngle: finite(90).optional(),
}).strict();
export const predictSchema = z.object({ villageId: villageIdSchema, rainfall: finite(150), soil: finite(100), water: finite(15), forecast: finite(1000).optional(), source: z.enum(["demo", "manual", "telemetry"]).default("manual") }).strict();
export const simulationSchema = z.object({ villageId: villageIdSchema, step: z.number().int().min(0).max(9) }).strict();
export const telemetrySchema = z.object({ sensor_id: z.string().regex(/^(RF|SM|WL|WS)-\d{3}$/), rainfall: finite(150), soil_moisture: finite(100), water_level: finite(15), temperature: finite(65, -60).optional(), humidity: finite(100).optional(), slope_angle: finite(90).optional() }).strict();
const level = z.enum(["LOW", "MODERATE", "HIGH", "CRITICAL"]);
const date = z.string().datetime();
const sessionSchema = z.object({
  version: z.literal(2), updatedAt: date, notifications: z.boolean(),
  snapshots: z.record(z.string(), z.object({ villageId: villageIdSchema, inputs: inputsSchema, createdAt: date, source: z.enum(["demo", "manual", "telemetry"]) })),
  alerts: z.array(z.object({ id: z.string().min(1).max(200), villageId: villageIdSchema, level, title: z.string().max(200), message: z.string().max(2000), status: z.enum(["ACTIVE", "ACK", "EXPIRED"]), issuedAt: date })).max(200),
  history: z.array(z.object({ villageId: villageIdSchema, timestamp: date, rainfall: finite(500), soil: finite(100), water: finite(50), score: finite(100) })).max(1500),
});
export function parseSession(raw: unknown): Session {
  const parsed = sessionSchema.parse(raw);
  if (Object.keys(parsed.snapshots).length !== VILLAGES.length) throw new Error("Workspace must contain all 24 village snapshots.");
  const snapshots: Session["snapshots"] = {};
  for (const v of VILLAGES) {
    const s = parsed.snapshots[v.id];
    if (!s || s.villageId !== v.id) throw new Error(`Missing snapshot for ${v.name}`);
    // Never trust imported scores: recompute using the same engine as the API.
    const inputs: RiskInputs = { ...s.inputs, elevation: v.elevation, slope: v.slope, flowAccumulation: v.flowAccumulation, historicalEventCount: v.historicalEventCount };
    snapshots[v.id] = makeSnapshot(v, inputs, s.source, s.createdAt);
  }
  const alerts: Alert[] = parsed.alerts;
  if (new Set(alerts.map(a => a.id)).size !== alerts.length) throw new Error("Duplicate alert IDs in workspace.");
  return { ...parsed, snapshots, alerts };
}
export function predictionFromRequest(input: z.infer<typeof predictSchema>) {
  const village = VILLAGES.find(v => v.id === input.villageId)!;
  return makeSnapshot(village, inputsFor(village, input.rainfall, input.soil, input.water, input.forecast), input.source);
}
