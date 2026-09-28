"use client";
import { useEffect, useRef, useState } from "react";
import { CloudRain, RefreshCw, Thermometer, Droplets, Wind, ExternalLink } from "lucide-react";
import { VILLAGES } from "@/lib/catalog";
import { formatDate, formatTime } from "@/lib/export";
import { Empty, Notice, PageHeading, Panel, StatusPill } from "./ui";
import { ForecastChart } from "./charts";
type Weather = { villageId: number; provider: string; source: string; observedAt: string; temperature: number | null; humidity: number | null; wind: number | null; precipitation: number | null; hourly: { time: string; rainfall: number | null; temperature: number | null }[] };
export function WeatherPanel({ villageId }: { villageId: number }) {
  const [data, setData] = useState<Weather | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  const sequence = useRef(0);
  useEffect(() => { sequence.current += 1; controller.current?.abort(); setData(null); setError(""); setLoading(false); return () => { sequence.current += 1; controller.current?.abort(); }; }, [villageId]);
  const load = async () => {
    controller.current?.abort(); const current = ++sequence.current;
    const abort = new AbortController(); controller.current = abort;
    const timer = setTimeout(() => abort.abort(), 11000);
    setLoading(true); setError("");
    try {
      const res = await fetch(`/api/weather/${villageId}`, { signal: abort.signal });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Forecast unavailable");
      if (current === sequence.current) setData(body);
    } catch (err) { if (current === sequence.current) setError(err instanceof Error && err.name === "AbortError" ? "The weather request timed out. Please retry." : err instanceof Error ? err.message : "Unable to load weather."); }
    finally { clearTimeout(timer); if (current === sequence.current) setLoading(false); }
  };
  const v = VILLAGES.find(v => v.id === villageId)!;
  return <Panel title={`Weather intelligence · ${v.name}`} subtitle="External model forecast · kept separate from demo sensor readings" icon={CloudRain} action={<button className="button secondary small" disabled={loading} onClick={load}><RefreshCw size={13} className={loading ? "spin" : ""}/>{loading ? "Fetching…" : data ? "Refresh forecast" : "Fetch forecast"}</button>}><div className="panel-body">{error && <div className="inline-error" role="alert">{error}</div>}{loading && !data ? <div className="weather-loading"><RefreshCw className="spin" size={25}/><span>Requesting Open-Meteo forecast…</span></div> : !data ? <Empty title="Real weather. Clearly separated." description="Fetch the latest model-based weather for this location from Open-Meteo. No API key needed for non-commercial prototype use." action={<button className="button secondary" disabled={loading} onClick={load}><CloudRain size={15}/>Load weather forecast</button>}/> : <><div className="toolbar" style={{ marginTop: 5 }}><StatusPill tone="blue">Open-Meteo model data</StatusPill><span className="helper-text">Model time {formatDate(data.observedAt)} · {formatTime(data.observedAt)} IST</span></div><div className="weather-summary"><div className="weather-stat"><small><Thermometer size={14}/>Temperature</small><strong>{data.temperature?.toFixed(1) ?? "—"}</strong><span>°C</span></div><div className="weather-stat"><small><Droplets size={14}/>Humidity</small><strong>{data.humidity ?? "—"}</strong><span>%</span></div><div className="weather-stat"><small><Wind size={14}/>Wind speed</small><strong>{data.wind?.toFixed(1) ?? "—"}</strong><span>km/h</span></div></div><div className="chart-legend" style={{ padding: 0 }}><span><i className="blue-line"/>Precipitation · mm/h</span><span><i className="amber-line"/>Temperature · °C</span><span className="chart-time">Next 24 hours · IST</span></div><ForecastChart hours={data.hourly}/><p className="small-note">Forecast grid resolution is not village-level ground truth. Missing values remain missing; unavailable data is never replaced with simulated readings.</p></>}<div className="separator"/><a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="text-link">Weather data by Open-Meteo <ExternalLink size={12}/></a></div></Panel>;
}
export function WeatherView() {
  const [id, setId] = useState(1);
  return <div className="page-stack"><PageHeading eyebrow="EXTERNAL WEATHER FEED" title="Weather intelligence" description="An independent weather-model feed for your monitored locations."/><div className="toolbar"><label className="inline-group"><span className="helper-text">Choose a village</span><select aria-label="Weather village" className="compact-select" value={id} onChange={e => setId(Number(e.target.value))}>{VILLAGES.map(v => <option key={v.id} value={v.id}>{v.name}, {v.state}</option>)}</select></label></div><WeatherPanel villageId={id}/><Notice>This feed is fetched on demand through a Vercel-compatible API route and cached for ten minutes. It does not overwrite simulated sensors or risk scores.</Notice></div>;
}
