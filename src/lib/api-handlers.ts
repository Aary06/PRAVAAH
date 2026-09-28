import { z } from "zod";
import { VILLAGES, SENSORS, SAFE_ZONES, HISTORICAL_EVENTS, DEMO_STEPS, DEMO_NOTICE, createInitialSession, inputsFor, makeSnapshot } from "@/lib/catalog";
import { predictSchema, predictionFromRequest, simulationSchema, telemetrySchema } from "@/lib/validation";
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
async function readBody(request: Request) {
  if (!request.headers.get("content-type")?.includes("application/json")) throw new Error("CONTENT_TYPE");
  if (Number(request.headers.get("content-length") ?? 0) > 16384) throw new Error("TOO_LARGE");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("INVALID_JSON");
  let bytes = 0; let text = "";
  const decoder = new TextDecoder();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > 16384) { await reader.cancel(); throw new Error("TOO_LARGE"); }
    text += decoder.decode(value, { stream: true });
  }
  text += decoder.decode();
  try { return JSON.parse(text) as unknown; } catch { throw new Error("INVALID_JSON"); }
}
export async function handlePost(request: Request, path: string[]) {
  const route = path.join("/");
  if (!["predict", "simulate", "iot/telemetry", "sensors/readings"].includes(route)) return json({ error: "Unknown endpoint" }, 404);
  try {
    const raw = await readBody(request);
    if (route === "predict") return json({ prediction: predictionFromRequest(predictSchema.parse(raw)), persisted: false, notice: DEMO_NOTICE });
    if (route === "simulate") {
      const parsed = simulationSchema.parse(raw);
      const village = VILLAGES.find(v => v.id === parsed.villageId)!;
      const step = DEMO_STEPS[parsed.step];
      return json({ prediction: makeSnapshot(village, inputsFor(village, step.rain, step.soil, step.water), "demo"), step: parsed.step, note: step.note, done: parsed.step === DEMO_STEPS.length - 1, persisted: false });
    }
    const parsed = telemetrySchema.parse(raw);
    const sensor = SENSORS.find(s => s.id === parsed.sensor_id);
    if (!sensor) return json({ error: "Unknown sensor code" }, 404);
    const prediction = predictionFromRequest({ villageId: sensor.villageId, rainfall: parsed.rainfall, soil: parsed.soil_moisture, water: parsed.water_level, source: "telemetry" });
    return json({ prediction, sensor: parsed.sensor_id, persisted: false, notice: "Stateless prototype: this response is not broadcast or stored. Apply it to a browser workspace to retain it." });
  } catch (error) {
    if (error instanceof z.ZodError) return json({ error: "Invalid input", details: error.issues.map(i => `${i.path.join(".")}: ${i.message}`) }, 422);
    if (error instanceof Error && error.message === "TOO_LARGE") return json({ error: "Request body exceeds 16 KB" }, 413);
    if (error instanceof Error && error.message === "CONTENT_TYPE") return json({ error: "Use Content-Type: application/json" }, 415);
    if (error instanceof Error && error.message === "INVALID_JSON") return json({ error: "Request body must be valid JSON" }, 400);
    console.error("PRAVAAH API error", error);
    return json({ error: "Unable to process request" }, 500);
  }
}
export async function handleGet(path: string[]) {
  const route = path[0];
  if (route === "villages" && path.length <= 2) {
    if (!path[1]) return json({ villages: VILLAGES, source: "illustrative-catalog" });
    const village = VILLAGES.find(v => String(v.id) === path[1]);
    return village ? json({ village, source: "illustrative-catalog" }) : json({ error: "Village not found" }, 404);
  }
  if (route === "sensors" && path.length === 1) return json({ sensors: SENSORS, source: "simulated" });
  if (route === "historical-events" && path.length === 1) return json({ events: HISTORICAL_EVENTS, notice: "Contextual references, not a validated training dataset." });
  if (route === "evacuation" && path.length === 2) {
    if (!VILLAGES.some(v => String(v.id) === path[1])) return json({ error: "Village not found" }, 404);
    return json({ routes: SAFE_ZONES.filter(r => String(r.villageId) === path[1]), notice: "Illustrative connections, not verified walkable routes or safe shelters." });
  }
  if ((route === "predictions" || route === "alerts") && path.length === 1) {
    const session = createInitialSession();
    return json({ [route]: route === "predictions" ? Object.values(session.snapshots) : session.alerts, source: "bundled-demo", notice: "Browser edits are local and are not visible through this stateless API." });
  }
  return json({ error: "Unknown endpoint" }, 404);
}
