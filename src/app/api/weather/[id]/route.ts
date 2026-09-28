import { z } from "zod";
import { VILLAGES } from "@/lib/catalog";
export const runtime = "nodejs";
export const maxDuration = 15;
const upstreamSchema = z.object({
  current: z.object({ time: z.number(), temperature_2m: z.number().nullable(), relative_humidity_2m: z.number().nullable(), precipitation: z.number().nullable(), wind_speed_10m: z.number().nullable(), weather_code: z.number().nullable() }),
  hourly: z.object({ time: z.array(z.number()), precipitation: z.array(z.number().nullable()), temperature_2m: z.array(z.number().nullable()) }),
});
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const village = VILLAGES.find(v => String(v.id) === id);
  if (!village) return Response.json({ error: "Village not found" }, { status: 404 });
  const paramsQuery = new URLSearchParams({ latitude: String(village.latitude), longitude: String(village.longitude), current: "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code", hourly: "precipitation,temperature_2m", forecast_days: "2", timezone: "Asia/Kolkata", timeformat: "unixtime" });
  try {
    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${paramsQuery}`, { next: { revalidate: 600 }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`Open-Meteo returned ${response.status}`);
    const data = upstreamSchema.parse(await response.json());
    if (data.hourly.time.length !== data.hourly.precipitation.length || data.hourly.time.length !== data.hourly.temperature_2m.length) throw new Error("Incomplete forecast");
    const hourly = data.hourly.time.map((time, i) => ({ time: new Date(time * 1000).toISOString(), rainfall: data.hourly.precipitation[i], temperature: data.hourly.temperature_2m[i] })).filter(h => Date.parse(h.time) >= data.current.time * 1000).slice(0, 24);
    return Response.json({ villageId: village.id, provider: "Open-Meteo", source: "weather-model", observedAt: new Date(data.current.time * 1000).toISOString(), temperature: data.current.temperature_2m, humidity: data.current.relative_humidity_2m, precipitation: data.current.precipitation, wind: data.current.wind_speed_10m, weatherCode: data.current.weather_code, hourly, notice: "Model-based forecast, not a deployed sensor measurement. Kept separate from demo risk inputs.", attribution: "https://open-meteo.com/" }, { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=300" } });
  } catch (error) {
    console.warn("Weather provider unavailable", error instanceof Error ? error.message : "Unknown error");
    return Response.json({ error: "Weather provider is temporarily unavailable. Your simulation data is unchanged. Please retry shortly." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
