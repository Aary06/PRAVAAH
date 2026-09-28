"use client";
import dynamic from "next/dynamic";
import type { MapProps } from "./map-client";
const Map = dynamic(() => import("./map-client"), { ssr: false, loading: () => <div className="map-loading"><div className="radar-loader"/><span>Loading risk layers…</span></div> });
export default function MapWrapper(props: MapProps) { return <div style={{ height: props.height ?? "350px" }}><Map {...props}/></div>; }
export type { MapProps, MapVillage } from "./map-client";
