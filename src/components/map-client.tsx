"use client";
import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MapContainer, TileLayer, CircleMarker, Marker, Popup, Polyline, Tooltip, ZoomControl, useMap, GeoJSON, Pane } from "react-leaflet";
import L from "leaflet";
import type { FeatureCollection } from "geojson";
import regionalBasemap from "@/data/region-basemap.json";
import { SENSORS, SAFE_ZONES, HISTORICAL_EVENTS, type Village, type Snapshot } from "@/lib/catalog";
import { COLORS } from "./ui";
export type MapVillage = Village & { snapshot: Snapshot };
export type MapProps = { villages: MapVillage[]; focusId?: number | null; height?: string; showSensors?: boolean; showSafeZones?: boolean; showHistory?: boolean; showRoutes?: boolean; showRainfall?: boolean; interactive?: boolean; onSelect?: (id: number) => void };
const safeIcon = L.divIcon({ html: '<div class="safe-map-icon">+</div>', className: "", iconSize: [24, 24], iconAnchor: [12, 12] });
const countryLabels: [string, number, number][] = [["INDIA", 23, 78.7], ["CHINA", 33.7, 89], ["PAKISTAN", 28.9, 67.5], ["NEPAL", 28.1, 84.5], ["MYANMAR", 20.7, 96.2], ["SRI LANKA", 6.4, 80.8], ["BANGLADESH", 23.4, 90.4]];
function ViewController({ villages, focusId }: { villages: MapVillage[]; focusId?: number | null }) {
  const map = useMap();
  const coordinatesKey = villages.map(v => v.id).join(",");
  useEffect(() => {
    const focus = villages.find(v => v.id === focusId);
    if (focus) map.flyTo([focus.latitude, focus.longitude], 10, { duration: .75 });
    else if (villages.length > 1) map.fitBounds(L.latLngBounds(villages.map(v => [v.latitude, v.longitude] as [number, number])), { padding: [50, 32], maxZoom: 6 });
    else if (villages[0]) map.setView([villages[0].latitude, villages[0].longitude], 8);
    else map.setView([23, 81], 4);
    // Catalog coordinates never change; assessment updates must not reset panning.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, focusId, coordinatesKey]);
  useEffect(() => { const timer = setTimeout(() => map.invalidateSize(), 150); return () => clearTimeout(timer); }, [map]);
  return null;
}
export default function MapClient({ villages, focusId, height = "350px", showSensors, showSafeZones, showHistory, showRoutes, showRainfall, interactive = false, onSelect }: MapProps) {
  const [tileErrors, setTileErrors] = useState(0);
  const ids = useMemo(() => new Set(villages.map(v => v.id)), [villages]);
  return <div className="risk-map" style={{ height }}><MapContainer center={[23, 81]} zoom={4} zoomSnap={.25} zoomControl={false} scrollWheelZoom={interactive} className="map-canvas" attributionControl>
    <Pane name="regional-basemap" style={{ zIndex: 180 }}><GeoJSON data={regionalBasemap as FeatureCollection} interactive={false} style={feature => ({ color: "#34505f", weight: .8, fillColor: feature?.properties?.iso === "IND" ? "#243946" : "#1b2934", fillOpacity: 1 })} attribution='<a href="https://www.naturalearthdata.com/">Natural Earth</a> · generalized boundaries'/></Pane>
    {interactive && <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' eventHandlers={{ tileerror: () => setTileErrors(n => n + 1) }}/>}<Pane name="regional-labels" style={{ zIndex: 250 }}>{(!interactive || tileErrors > 8) && countryLabels.map(([name, lat, lng]) => <Marker key={name} position={[lat, lng]} interactive={false} icon={L.divIcon({ html: `<span class="country-label ${name === "INDIA" ? "is-india" : ""}">${name}</span>`, className: "country-map-label", iconSize: [100, 14], iconAnchor: [50, 7] })}/>)}</Pane>
    <ZoomControl position="bottomright"/><ViewController villages={villages} focusId={focusId}/>{villages.map(v => { const color = COLORS[v.snapshot.risk.level]; const high = v.snapshot.risk.score >= 51; return <Fragment key={v.id}>{showRainfall && <CircleMarker center={[v.latitude, v.longitude]} radius={30 + v.snapshot.inputs.rainfall1h / 2} pathOptions={{ color: "#51b8ff", fillColor: "#51b8ff", fillOpacity: .13, weight: 0 }}/>}<CircleMarker center={[v.latitude, v.longitude]} radius={high ? 14 + v.snapshot.risk.score / 13 : 9} pathOptions={{ color, fillColor: color, fillOpacity: .14, weight: 1, opacity: .65 }} eventHandlers={{ click: () => onSelect?.(v.id) }}><Tooltip direction="top" offset={[0, -10]} permanent={focusId === v.id || (high && !focusId && v.id % 3 === 1)} className="village-map-tooltip">{v.name}<span style={{ color }}>{v.snapshot.risk.score}</span></Tooltip><Popup><div className="map-popup"><small>{v.state}</small><h3>{v.name}</h3><div style={{ color }}>{v.snapshot.risk.level} · {v.snapshot.risk.score}/100</div><p>{v.snapshot.inputs.rainfall1h.toFixed(1)} mm/h rain · {v.snapshot.inputs.soilMoisture.toFixed(0)}% soil</p><p>Demo planning window: {v.snapshot.risk.leadTimeMinutes} min</p><Link href={`/dashboard/villages/${v.id}`}>View village details →</Link></div></Popup></CircleMarker><CircleMarker center={[v.latitude, v.longitude]} radius={high ? 4 : 3} pathOptions={{ color, fillColor: color, fillOpacity: 1, weight: 1 }} interactive={false}/></Fragment>; })}
    {showSensors && SENSORS.filter(s => ids.has(s.villageId)).map(s => <CircleMarker key={s.id} center={[s.latitude, s.longitude]} radius={4} pathOptions={{ color: s.status === "ONLINE" ? "#66b8f9" : "#64748b", fillOpacity: .9, weight: 1 }}><Tooltip>{s.id} · {s.status} · simulated</Tooltip></CircleMarker>)}
    {showHistory && HISTORICAL_EVENTS.filter(e => ids.has(e.villageId)).map(e => { const v = villages.find(v => v.id === e.villageId)!; return <CircleMarker key={e.id} center={[v.latitude + .018, v.longitude - .015]} radius={7} pathOptions={{ color: "#b69afc", fillOpacity: .6 }}><Popup><strong>{e.name}</strong><p>{e.date} · {e.type}</p><p>{e.description}</p></Popup></CircleMarker>; })}
    {(showSafeZones || showRoutes) && SAFE_ZONES.filter(s => ids.has(s.villageId)).map(s => <Marker key={s.id} position={[s.latitude, s.longitude]} icon={safeIcon}><Popup><strong>{s.name}</strong><p>Illustrative shelter · capacity {s.capacity}</p><p>Not field-verified. Do not use for actual navigation.</p></Popup></Marker>)}
    {showRoutes && SAFE_ZONES.filter(s => ids.has(s.villageId)).map(s => { const v = villages.find(v => v.id === s.villageId)!; return <Polyline key={s.id} positions={[[v.latitude, v.longitude], [s.latitude, s.longitude]]} pathOptions={{ color: "#45cfa6", weight: 3, dashArray: "5 7" }}><Tooltip>Illustrative connection — not a navigable route</Tooltip></Polyline>; })}
    </MapContainer><div className="map-label"><i/>VILLAGE RISK <span>INDIA</span></div>{tileErrors > 8 && <div className="map-offline">Street tiles unavailable · regional overview retained</div>}<div className="map-scale"><span/>Generalized boundaries</div></div>;
}
