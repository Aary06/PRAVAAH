"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, CloudRain, Download, Droplets, FlaskConical, LoaderCircle, MapPin, Pause, Play, RotateCcw, SkipForward, SlidersHorizontal, Waves } from "lucide-react";
import { DEMO_STEPS, VILLAGES } from "@/lib/catalog";
import type { RiskLevel } from "@/lib/risk-engine";
import { exportReport } from "@/lib/export";
import { requestPrediction, useWorkspace } from "./workspace-provider";
import { Empty, Notice, PageHeading, Panel, RiskBadge, StatusPill } from "./ui";
import { PredictionExplanation } from "./explorer";
import MapClient from "./map-wrapper";
type Log = { step: number; score: number; level: RiskLevel; note: string };
export function SimulationStudio() {
  const { session, apply, notify } = useWorkspace();
  const [id, setId] = useState(1);
  const [mode, setMode] = useState<"replay" | "manual">("replay");
  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [speed, setSpeed] = useState(12000);
  const [logs, setLogs] = useState<Log[]>([]);
  const [error, setError] = useState("");
  const [manual, setManual] = useState({ rainfall: 22, soil: 78, water: 2.3, forecast: 66 });
  const token = useRef(0);
  const stepRef = useRef(-1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const controller = useRef<AbortController | null>(null);
  const v = VILLAGES.find(v => v.id === id)!;
  const snapshot = session.snapshots[id];
  const stop = useCallback(() => { token.current += 1; if (timer.current) clearTimeout(timer.current); controller.current?.abort(); setPlaying(false); setBusy(false); }, []);
  useEffect(() => {
    const requested = Number(new URLSearchParams(window.location.search).get("village"));
    if (VILLAGES.some(v => v.id === requested)) setId(requested);
    return () => { token.current += 1; if (timer.current) clearTimeout(timer.current); controller.current?.abort(); };
  }, []);
  const runStep = async (index: number, currentToken: number, autoplay: boolean) => {
    if (currentToken !== token.current) return;
    setBusy(true); setError("");
    const abort = new AbortController(); controller.current = abort;
    const timeout = setTimeout(() => abort.abort(), 12000);
    try {
      const result = await requestPrediction("/api/simulate", { villageId: id, step: index }, abort.signal);
      if (currentToken !== token.current) return;
      apply(result.prediction); setStep(index); stepRef.current = index;
      setLogs(previous => [...previous, { step: index, score: result.prediction.risk.score, level: result.prediction.risk.level, note: result.note ?? DEMO_STEPS[index].note }].slice(-10));
      if (index < 9 && autoplay) timer.current = setTimeout(() => { void runStep(index + 1, currentToken, true); }, speed);
      else { setPlaying(false); if (index === 9 && session.notifications) notify("Scenario complete. Review the exercise alerts or export your report."); }
    } catch (err) {
      if (currentToken !== token.current) return;
      setPlaying(false); setError(err instanceof Error && err.name === "AbortError" ? "The server request timed out. You can resume from the last completed step." : err instanceof Error ? err.message : "Unable to run scenario");
    } finally { clearTimeout(timeout); if (currentToken === token.current) setBusy(false); }
  };
  const play = () => {
    const next = stepRef.current >= 9 ? 0 : stepRef.current + 1;
    if (next === 0) { setLogs([]); setStep(-1); stepRef.current = -1; }
    const current = ++token.current; setPlaying(true); void runStep(next, current, true);
  };
  const next = () => { if (stepRef.current < 9) void runStep(stepRef.current + 1, ++token.current, false); };
  const reset = () => { stop(); stepRef.current = -1; setStep(-1); setLogs([]); void runStep(0, ++token.current, false); };
  const changeVillage = (villageId: number) => { stop(); setId(villageId); setStep(-1); stepRef.current = -1; setLogs([]); setError(""); const s = session.snapshots[villageId].inputs; setManual({ rainfall: s.rainfall1h, soil: s.soilMoisture, water: s.waterLevel, forecast: s.forecastRainfall }); };
  const changeMode = (value: "replay" | "manual") => { stop(); setMode(value); setError(""); if (value === "manual") setManual({ rainfall: snapshot.inputs.rainfall1h, soil: snapshot.inputs.soilMoisture, water: snapshot.inputs.waterLevel, forecast: snapshot.inputs.forecastRainfall }); };
  const evaluate = async () => {
    setBusy(true); setError(""); const current = ++token.current;
    const abort = new AbortController(); controller.current = abort;
    const timeout = setTimeout(() => abort.abort(), 12000);
    try { const result = await requestPrediction("/api/predict", { villageId: id, ...manual, source: "manual" }, abort.signal); if (current === token.current) { apply(result.prediction); if (session.notifications) notify(`Assessment saved: ${v.name} · ${result.prediction.risk.level} · ${result.prediction.risk.score}/100.`); } }
    catch (err) { if (current === token.current) setError(err instanceof Error && err.name === "AbortError" ? "Request timed out. Please retry." : err instanceof Error ? err.message : "Unable to evaluate inputs"); }
    finally { clearTimeout(timeout); if (current === token.current) setBusy(false); }
  };
  return <div className="page-stack"><PageHeading eyebrow="THE FULL PREDICTION-TO-RESPONSE LOOP" title="Simulation studio" description="Turn changing conditions into explainable risk, local alerts and response plans."><button className="button secondary" onClick={() => exportReport(session)}><Download size={15}/>Export results</button><StatusPill tone="amber">Synthetic exercise</StatusPill></PageHeading><div className="toolbar"><div className="segmented"><button className={mode === "replay" ? "active" : ""} onClick={() => changeMode("replay")}><Play size={12} style={{ display: "inline", marginRight: 5 }}/>Guided scenario</button><button className={mode === "manual" ? "active" : ""} onClick={() => changeMode("manual")}><SlidersHorizontal size={12} style={{ display: "inline", marginRight: 5 }}/>What-if analysis</button></div><span className="helper-text">Stateless computation · browser-saved results</span></div><div className="two-column"><Panel title={mode === "replay" ? "Monsoon escalation scenario" : "Build your own scenario"} subtitle={mode === "replay" ? "10 steps · a calm catchment to a critical flood-risk exercise" : "Adjust the signals, then run the server-side risk engine"} icon={FlaskConical}><div className="panel-body"><div className="field"><label htmlFor="scenario-village">Focus village</label><select id="scenario-village" value={id} disabled={playing || busy} onChange={e => changeVillage(Number(e.target.value))}>{VILLAGES.map(v => <option key={v.id} value={v.id}>{v.name} · {v.district}, {v.state}</option>)}</select></div>{mode === "replay" ? <><div className="simulation-status"><StatusPill tone={playing ? "teal" : "gray"}>{playing ? "Playing" : step === 9 ? "Complete" : step >= 0 ? "Paused" : "Ready to start"}</StatusPill><span>Step {step + 1} of 10</span></div><div className="progress-track"><span style={{ width: `${(step + 1) * 10}%` }}/></div><div className="readout"><small>SCENARIO UPDATE</small><p className="helper-text" style={{ color: "#c8dbe7", minHeight: 36 }}>{step >= 0 ? DEMO_STEPS[step].note : "Start from a low-risk baseline, then observe rainfall, soil saturation and water levels rise together."}</p></div><div className="three-columns mobile-three" style={{ marginTop: 15 }}>{[{ icon: CloudRain, label: "Rainfall", value: snapshot.inputs.rainfall1h.toFixed(1), unit: "mm/h" }, { icon: Droplets, label: "Soil", value: snapshot.inputs.soilMoisture.toFixed(0), unit: "%" }, { icon: Waves, label: "Water", value: snapshot.inputs.waterLevel.toFixed(1), unit: "m" }].map(r => <div className="readout" key={r.label}><small><r.icon size={13}/>{r.label}</small><div><strong>{r.value}</strong><span>{r.unit}</span></div></div>)}</div><div className="toolbar" style={{ marginTop: 20 }}><div className="inline-group">{playing ? <button className="button primary" onClick={stop}><Pause size={15}/>Pause</button> : <button className="button primary" disabled={busy} onClick={play}><Play size={15}/>{step === 9 ? "Replay scenario" : step >= 0 ? "Resume simulation" : "Start simulation"}</button>}<button className="button secondary" disabled={playing || busy || step === 9} onClick={next}><SkipForward size={14}/>Next step</button><button className="icon-button" aria-label="Reset scenario to baseline" disabled={busy} onClick={reset}><RotateCcw size={16}/></button></div><select className="compact-select" aria-label="Playback speed" value={speed} disabled={playing || busy} onChange={e => setSpeed(Number(e.target.value))}><option value={12000}>1× · ~2 min</option><option value={3000}>4× · ~30 sec</option><option value={1000}>12× · ~10 sec</option></select></div><p className="small-note" style={{ marginTop: 15 }}>Playback stops when you leave this page. Every completed assessment stays in your workspace. You can pause even while a request is in progress.</p></> : <><div className="inline-group">{[{ label: "Calm", rainfall: 2, soil: 38, water: .6, forecast: 6 }, { label: "Heavy rain", rainfall: 32, soil: 85, water: 3, forecast: 96 }, { label: "Cloudburst", rainfall: 70, soil: 98, water: 4.4, forecast: 210 }].map(p => <button className="button ghost small" key={p.label} disabled={busy} onClick={() => setManual({ rainfall: p.rainfall, soil: p.soil, water: p.water, forecast: p.forecast })}>{p.label} preset</button>)}</div>{([{ key: "rainfall", label: "Rainfall intensity", max: 120, unit: "mm/h", step: 1 }, { key: "soil", label: "Relative soil moisture", max: 100, unit: "%", step: 1 }, { key: "water", label: "River water level", max: 8, unit: "m", step: .1 }, { key: "forecast", label: "Scenario forecast · next 6h", max: 600, unit: "mm", step: 1 }] as const).map(f => <div key={f.key}><label className="range-label" htmlFor={`input-${f.key}`}>{f.label}<strong>{manual[f.key]} <small>{f.unit}</small></strong></label><input id={`input-${f.key}`} type="range" style={{ width: "100%", accentColor: "#30ccb8" }} min={0} max={f.max} step={f.step} value={manual[f.key]} disabled={busy} onChange={e => setManual(s => ({ ...s, [f.key]: Number(e.target.value) }))}/><div className="range-ends"><span>0 {f.unit}</span><span>{f.max} {f.unit}</span></div></div>)}<button style={{ marginTop: 24 }} className="button primary wide" disabled={busy} onClick={evaluate}>{busy ? <LoaderCircle size={16} className="spin"/> : <FlaskConical size={16}/>}Run risk assessment</button><p className="small-note" style={{ marginTop: 12 }}>Longer rainfall windows are synthetic aggregates of this intensity. A real deployment needs timestamp-aligned, observed rainfall totals.</p></>}{error && <div className="inline-error" role="alert">{error}</div>}</div></Panel><Panel title={`${v.name} · risk assessment`} subtitle="Updates after each completed API evaluation"><PredictionExplanation snapshot={snapshot} compact/></Panel></div><div className="two-column"><Panel title="Scenario location" subtitle="Geographic coordinates from the village catalog" icon={MapPin} action={<Link href={`/dashboard/villages/${id}`} className="text-link">Village details <ArrowRight size={13}/></Link>}><MapClient villages={VILLAGES.map(v => ({ ...v, snapshot: session.snapshots[v.id] }))} focusId={id} height="350px" showSensors interactive/></Panel><Panel title="Scenario timeline" subtitle="Each step records the evaluated risk, not a fabricated forecast" action={<span className="small-tag">{logs.length} / 10 STEPS</span>}><div className="panel-body"><div className="event-feed">{logs.map(l => <div key={l.step}><div><span>Step {l.step + 1} · score {l.score}</span><RiskBadge level={l.level}/></div><p>{l.note}</p></div>)}{!logs.length && <Empty title="Your scenario starts here" description="Use Start simulation or Next step to begin the guided exercise."/>}</div>{step === 9 && <Link className="button primary wide" style={{ marginTop: 15 }} href="/dashboard/alerts">Review generated alerts <ArrowRight size={14}/></Link>}</div></Panel></div><Notice>This is a synthetic scenario, not a reconstruction of a historical disaster. All assessments use heuristic-v2. No external alerts are sent.</Notice></div>;
}
