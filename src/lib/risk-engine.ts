/**
 * PRAVAAH demonstration risk engine. This is an explainable heuristic, NOT a
 * trained ML model, calibrated flood probability, or operational warning system.
 * Thresholds and planning windows are illustrative and require local validation.
 */
export type RiskInputs = {
  rainfall1h: number; rainfall3h: number; rainfall6h: number;
  rainfall12h: number; rainfall24h: number; rainfall72h: number;
  forecastRainfall: number; soilMoisture: number; soilSaturation?: number;
  elevation: number; slope: number; flowAccumulation: number;
  waterLevel: number; historicalEventCount: number; slopeAngle?: number;
};
export type RiskLevel = "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
export type RiskFactor = {
  key: string; label: string; value: number; weight: number;
  contribution: number; detail: string; active: boolean;
};
export type RiskResult = {
  score: number; level: RiskLevel; riskIndex: number;
  leadTimeMinutes: number; factors: RiskFactor[];
  modelVersion: "heuristic-v2";
};
export const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n));
export function riskLevel(score: number): RiskLevel {
  return score >= 76 ? "CRITICAL" : score >= 51 ? "HIGH" : score >= 26 ? "MODERATE" : "LOW";
}
export function computeRisk(i: RiskInputs): RiskResult {
  const rain = clamp(0.45 * clamp(i.rainfall1h / 40) + 0.35 * clamp(i.rainfall6h / 110) + 0.2 * clamp(i.rainfall24h / 260));
  const soil = clamp((i.soilMoisture - 25) / 70);
  const water = clamp((i.waterLevel - 0.4) / 3.5);
  const terrain = clamp(0.5 * i.slope / 45 + 0.4 * i.flowAccumulation + 0.1 * clamp((500 - i.elevation) / 500));
  const historical = clamp(i.historicalEventCount / 6);
  const composite = clamp(0.42 * rain + 0.21 * soil + 0.2 * water + 0.09 * terrain + 0.05 * historical + 0.03 * clamp(i.forecastRainfall / 80));
  const factors: RiskFactor[] = [
    { key: "composite", label: "Multi-source index", value: composite, weight: 0.4, contribution: composite * 0.4, detail: "Rule-based feature fusion · not a trained ML probability", active: composite > 0.55 },
    { key: "rainfall", label: "Rainfall intensity", value: rain, weight: 0.2, contribution: rain * 0.2, detail: `${i.rainfall1h.toFixed(1)} mm/h · ${i.rainfall6h.toFixed(1)} mm over 6h`, active: rain > 0.5 },
    { key: "soil", label: "Soil saturation", value: soil, weight: 0.15, contribution: soil * 0.15, detail: `${i.soilMoisture.toFixed(0)}% relative moisture · simulated soil probe`, active: i.soilMoisture >= 75 },
    { key: "terrain", label: "Terrain & drainage", value: terrain, weight: 0.1, contribution: terrain * 0.1, detail: `${i.slope.toFixed(0)}° slope · ${i.elevation.toFixed(0)} m elevation`, active: terrain > 0.6 },
    { key: "water", label: "River level", value: water, weight: 0.1, contribution: water * 0.1, detail: `${i.waterLevel.toFixed(2)} m · illustrative local gauge datum`, active: i.waterLevel >= 2.5 },
    { key: "historical", label: "Historical exposure", value: historical, weight: 0.05, contribution: historical * 0.05, detail: `${i.historicalEventCount} illustrative regional event records`, active: historical > 0.5 },
  ];
  const score = Math.round(factors.reduce((sum, f) => sum + f.contribution, 0) * 100);
  return {
    score, level: riskLevel(score), riskIndex: score / 100,
    leadTimeMinutes: Math.round(clamp(160 - score * 1.15 - i.rainfall1h * 0.65, 18, 180)),
    factors: factors.sort((a, b) => b.contribution - a.contribution), modelVersion: "heuristic-v2",
  };
}
