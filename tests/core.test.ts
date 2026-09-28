import test from "node:test";
import assert from "node:assert/strict";
import { applySnapshot, createInitialSession, DEMO_STEPS, inputsFor, makeSnapshot, SENSORS, VILLAGES } from "../src/lib/catalog";
import { computeRisk, riskLevel } from "../src/lib/risk-engine";
import { parseSession } from "../src/lib/validation";
import { handleGet, handlePost } from "../src/lib/api-handlers";
import { GET as health } from "../src/app/api/health/route";
import { GET as weather } from "../src/app/api/weather/[id]/route";
const request = (body: unknown) => new Request("http://localhost/api/predict", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

test("catalog is populated, bounded and database-free", async () => {
  const initial = createInitialSession();
  assert.equal(VILLAGES.length, 24); assert.equal(SENSORS.length, 96);
  assert.equal(Object.keys(initial.snapshots).length, 24);
  assert.equal(new Set(VILLAGES.map(v => v.state)).size, 9);
  assert.deepEqual(parseSession(initial), initial);
  const env = process.env.DATABASE_URL; delete process.env.DATABASE_URL;
  const result = await (await health()).json();
  assert.equal(result.ok, true); assert.equal(result.databaseRequired, false);
  if (env !== undefined) process.env.DATABASE_URL = env;
});

test("risk bands use all boundary values correctly", () => {
  for (const [score, level] of [[0,"LOW"],[25,"LOW"],[26,"MODERATE"],[50,"MODERATE"],[51,"HIGH"],[75,"HIGH"],[76,"CRITICAL"],[100,"CRITICAL"]] as const) assert.equal(riskLevel(score), level);
});

test("every guided scenario progresses from low to critical with explainable totals", () => {
  for (const v of VILLAGES) {
    const results = DEMO_STEPS.map(step => computeRisk(inputsFor(v, step.rain, step.soil, step.water)));
    assert.equal(results[0].level, "LOW", v.name);
    assert.equal(results.at(-1)!.level, "CRITICAL", v.name);
    results.forEach((r, i) => {
      assert.ok(r.score >= 0 && r.score <= 100);
      assert.equal(Math.round(r.factors.reduce((n, f) => n + f.contribution, 0) * 100), r.score);
      assert.ok(r.leadTimeMinutes >= 18 && r.leadTimeMinutes <= 180);
      if (i) assert.ok(r.score >= results[i - 1].score, `${v.name} step ${i}`);
    });
  }
});

test("unchanged risk does not reissue acknowledged alerts; low risk expires warnings", () => {
  let initial = createInitialSession();
  const v = VILLAGES[0];
  const alert = initial.alerts.find(a => a.villageId === v.id)!;
  assert.ok(alert);
  initial = { ...initial, alerts: initial.alerts.map(a => a.id === alert.id ? { ...a, status: "ACK" as const } : a) };
  const result = applySnapshot(initial, makeSnapshot(v, initial.snapshots[v.id].inputs, "demo"));
  assert.equal(result.alerts.length, initial.alerts.length);
  assert.equal(result.alerts.find(a => a.id === alert.id)!.status, "ACK");
  const calm = applySnapshot(createInitialSession(), makeSnapshot(v, inputsFor(v, 1, 35, .5), "manual"));
  assert.equal(calm.snapshots[v.id].risk.level, "LOW");
  assert.equal(calm.alerts.filter(a => a.villageId === v.id && a.status === "ACTIVE").length, 0);
});

test("workspace imports validate inputs and recompute untrusted scores", () => {
  const original = createInitialSession();
  const forged = JSON.parse(JSON.stringify(original));
  forged.snapshots[1].risk.score = 999;
  assert.equal(parseSession(forged).snapshots[1].risk.score, original.snapshots[1].risk.score);
  forged.snapshots[1].inputs.soilMoisture = 300;
  assert.throws(() => parseSession(forged));
  assert.throws(() => parseSession({ version: 1 }));
  const missing = JSON.parse(JSON.stringify(original)); delete missing.snapshots[2];
  assert.throws(() => parseSession(missing));
});

test("stateless prediction API returns a computed result without persistence", async () => {
  const response = await handlePost(request({ villageId: 1, rainfall: 65, soil: 98, water: 4.5 }), ["predict"]);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.persisted, false); assert.equal(body.prediction.risk.level, "CRITICAL");
  const catalog = await (await handleGet(["predictions"])).json();
  assert.equal(catalog.predictions[0].inputs.rainfall1h, 45);
});

test("API rejects invalid, malformed, oversized, and unknown requests", async () => {
  assert.equal((await handlePost(request({ villageId: 1, rainfall: -1, soil: 80, water: 2 }), ["predict"])).status, 422);
  assert.equal((await handlePost(request({ villageId: 999, rainfall: 10, soil: 80, water: 2 }), ["predict"])).status, 422);
  assert.equal((await handlePost(request({ villageId: 1, rainfall: "10", soil: 80, water: 2 }), ["predict"])).status, 422);
  assert.equal((await handlePost(new Request("http://localhost", { method: "POST", body: "{}" }), ["predict"])).status, 415);
  assert.equal((await handlePost(new Request("http://localhost", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{broken" }), ["predict"])).status, 400);
  assert.equal((await handlePost(request({ payload: "x".repeat(20000) }), ["predict"])).status, 413);
  assert.equal((await handleGet(["villages", "999"])).status, 404);
  assert.equal((await handleGet(["does-not-exist"])).status, 404);
  assert.equal((await handlePost(request({ villageId: 1, step: 10 }), ["simulate"])).status, 422);
});

test("telemetry validates device identity and returns all physical signals", async () => {
  const response = await handlePost(request({ sensor_id: "SM-001", rainfall: 40, soil_moisture: 85, water_level: 3.2 }), ["iot", "telemetry"]);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.prediction.inputs.soilMoisture, 85); assert.equal(body.prediction.inputs.waterLevel, 3.2);
  assert.equal(body.prediction.source, "telemetry"); assert.equal(body.persisted, false);
  assert.equal((await handlePost(request({ sensor_id: "RF-999", rainfall: 10, soil_moisture: 50, water_level: 1 }), ["iot", "telemetry"])).status, 404);
});

test("weather validates upstream values and does not substitute simulated data", async () => {
  const original = globalThis.fetch;
  const time = 1784363400;
  try {
    globalThis.fetch = async () => Response.json({ current: { time, temperature_2m: 24, relative_humidity_2m: 80, precipitation: .4, wind_speed_10m: 10, weather_code: 61 }, hourly: { time: Array.from({ length: 24 }, (_, i) => time + i * 3600), temperature_2m: Array.from({ length: 24 }, () => 24), precipitation: Array.from({ length: 24 }, () => 2) } });
    const response = await weather(new Request("http://localhost"), { params: Promise.resolve({ id: "1" }) });
    assert.equal(response.status, 200);
    const body = await response.json(); assert.equal(body.source, "weather-model"); assert.equal(body.hourly.length, 24);
    globalThis.fetch = async () => Response.json({ error: "Provider unavailable" }, { status: 503 });
    const unavailable = await weather(new Request("http://localhost"), { params: Promise.resolve({ id: "1" }) });
    assert.equal(unavailable.status, 502); assert.ok((await unavailable.json()).error);
  } finally { globalThis.fetch = original; }
});
