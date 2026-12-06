"use client";

import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { CENTER, schoolName, type SchoolId, type Spot } from "@/lib/spots";
import type { Friend, Squad } from "@/lib/supabase";
import type { LngLat, Route } from "@/lib/route";

export type Theme = "day" | "evening";
type Props = {
  theme: Theme; spots: Spot[]; counts: Record<string, number>; owners?: Record<string, SchoolId | null>; selectedId: string | null;
  friends: Friend[]; squads: Squad[]; me: LngLat | null; ghost: boolean; route: Route | null;
  navPoint: LngLat | null; onSelect: (id: string) => void;
};

const STYLE: Record<Theme, string> = {
  day: "https://tiles.openfreemap.org/styles/positron",
  evening: "https://tiles.openfreemap.org/styles/dark",
};
const PALETTE = {
  day: { land: "#F6F4EE", water: "#CBDAD3", green: "#DCE5D3", road: "#FFFFFF", major: "#C9D3C0", label: "#4F5B52", halo: "#FAF9F6", lowB: "#E9DFC4", highB: "#B9C8B2", route: "#0F3D2E", glow: "#C59B27" },
  evening: { land: "#0C241B", water: "#081B22", green: "#10301F", road: "#1D4636", major: "#2E6049", label: "#CFC8AE", halo: "#0C241B", lowB: "#1F5741", highB: "#8C7B3F", route: "#F3D77A", glow: "#D4AF37" },
};
const lngLat = (s: { lat: number; lng: number }): LngLat => [s.lng, s.lat];

/** Recolour whatever layers the base style ships, then add our translucent buildings and route layers. */
function dress(map: maplibregl.Map, theme: Theme) {
  const c = PALETTE[theme];
  for (const layer of map.getStyle().layers ?? []) {
    const src = (layer as any)["source-layer"] as string | undefined;
    const set = (k: string, v: unknown) => { try { map.setPaintProperty(layer.id, k as any, v as any); } catch {} };
    if (layer.type === "background") set("background-color", c.land);
    else if (layer.type === "fill-extrusion") map.setLayoutProperty(layer.id, "visibility", "none");
    else if (layer.type === "fill") {
      if (src === "water") set("fill-color", c.water);
      else if (src === "park" || src === "landcover") set("fill-color", c.green);
      else if (src === "landuse") set("fill-color", c.land);
      else if (src === "building") set("fill-opacity", 0.2);
    } else if (layer.type === "line") {
      if (src === "transportation") set("line-color", /motorway|trunk|primary|major/.test(layer.id) ? c.major : c.road);
      else if (src === "waterway") set("line-color", c.water);
    } else if (layer.type === "symbol") { set("text-color", c.label); set("text-halo-color", c.halo); }
  }
  const firstLabel = map.getStyle().layers?.find((l) => l.type === "symbol")?.id;
  if (map.getSource("openmaptiles") && !map.getLayer("pu-buildings")) {
    map.addLayer({
      id: "pu-buildings", type: "fill-extrusion", source: "openmaptiles", "source-layer": "building", minzoom: 13.5,
      paint: {
        "fill-extrusion-color": ["interpolate", ["linear"], ["coalesce", ["get", "render_height"], 6], 0, c.lowB, 30, c.highB],
        "fill-extrusion-height": ["coalesce", ["get", "render_height"], 6],
        "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
        "fill-extrusion-opacity": 0.45,
      },
    }, firstLabel);
  }
  if (!map.getSource("pu-route")) {
    map.addSource("pu-route", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    const line = (id: string, paint: any) => map.addLayer({ id, type: "line", source: "pu-route", layout: { "line-cap": "round", "line-join": "round" }, paint });
    // Added above the buildings so the path reads through them.
    line("pu-route-glow", { "line-color": c.glow, "line-width": 18, "line-blur": 12, "line-opacity": 0.75 });
    line("pu-route-edge", { "line-color": c.glow, "line-width": 8 });
    line("pu-route-core", { "line-color": c.route, "line-width": 4 });
  }
}

function el(cls: string, parts: [string, string][], label: string, onClick?: () => void) {
  const node = document.createElement(onClick ? "button" : "div");
  node.className = cls;
  node.setAttribute("aria-label", label);
  for (const [tag, text] of parts) { const c = document.createElement(tag); c.textContent = text; node.appendChild(c); } // textContent: handles are user input
  if (onClick) node.addEventListener("click", (e) => { e.stopPropagation(); onClick(); });
  return node;
}

export default function PullUpMap3D({ theme, spots, counts, owners = {}, selectedId, friends, squads, me, ghost, route, navPoint, onSelect }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<maplibregl.Map | null>(null);
  const [styleTick, setStyleTick] = useState(0);
  const [tilted, setTilted] = useState(true);
  const [failed, setFailed] = useState(false);
  const themeRef = useRef(theme);
  const select = useRef(onSelect);
  select.current = onSelect;

  useEffect(() => {
    let m: maplibregl.Map;
    try {
      m = new maplibregl.Map({ container: box.current!, style: STYLE[themeRef.current], center: [CENTER[1], CENTER[0]], zoom: 14.2, pitch: 52, bearing: -15, maxPitch: 65, attributionControl: false });
    } catch { setFailed(true); return; }
    m.addControl(new maplibregl.AttributionControl({ compact: true }), "top-left");
    m.on("style.load", () => { dress(m, themeRef.current); setStyleTick((t) => t + 1); });
    const ro = new ResizeObserver(() => m.resize());
    ro.observe(box.current!);
    setMap(m);
    return () => { ro.disconnect(); m.remove(); };
  }, []);

  useEffect(() => {
    if (!map || themeRef.current === theme) return;
    themeRef.current = theme;
    map.setStyle(STYLE[theme], { diff: false });
  }, [map, theme]);

  // Pins, friends, squad beacons
  useEffect(() => {
    if (!map) return;
    const made: maplibregl.Marker[] = [];
    const add = (node: HTMLElement, at: LngLat, offset: [number, number] = [0, 0]) =>
      made.push(new maplibregl.Marker({ element: node, offset }).setLngLat(at).addTo(map));
    for (const s of spots) {
      const n = counts[s.id] ?? 0;
      const squad = squads.some((q) => q.spotId === s.id);
      const owner = owners[s.id];
      const parts: [string, string][] = [["b", String(n)], ["em", s.name]];
      if (owner) parts.push(["small", `${schoolName(owner)} Turf`]);
      add(el(`pin${s.id === selectedId ? " pin-on" : ""}${squad ? " pin-squad" : ""}`,
        parts, `${s.name}, ${n} pulling up${owner ? `, ${schoolName(owner)} Turf` : ""}`, () => select.current(s.id)), lngLat(s));
    }
    friends.forEach((f, i) => {
      const s = spots.find((x) => x.id === f.spotId);
      if (!s) return;
      add(el("friend", [["span", f.name[0].toUpperCase()], ["em", f.name]], `${f.name} is at ${s.name}`, () => select.current(s.id)),
        lngLat(s), [i % 2 ? 40 : -40, -30]);
    });
    return () => made.forEach((x) => x.remove());
  }, [map, spots, counts, owners, selectedId, friends, squads]);

  // You
  useEffect(() => {
    const p = navPoint ?? me;
    if (!map || !p) return;
    const hide = ghost && !navPoint;
    const at: LngLat = hide ? [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100] : p;
    const mk = new maplibregl.Marker({ element: el(hide ? "me-ghost" : "me", [["span", ""]], hide ? "Your location is hidden" : "You") }).setLngLat(at).addTo(map);
    return () => { mk.remove(); };
  }, [map, me, ghost, navPoint]);

  // Route line
  useEffect(() => {
    const src = map?.getSource("pu-route") as maplibregl.GeoJSONSource | undefined;
    src?.setData({ type: "FeatureCollection", features: route ? [{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: route.line } }] : [] });
  }, [map, route, styleTick]);

  useEffect(() => {
    if (!map || !route) return;
    const b = route.line.reduce((acc, p) => acc.extend(p), new maplibregl.LngLatBounds(route.line[0], route.line[0]));
    map.fitBounds(b, { padding: { top: 190, bottom: 150, left: 50, right: 70 }, pitch: tilted ? 52 : 0, bearing: tilted ? -15 : 0, maxZoom: 16, duration: 900 });
  }, [map, route]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (map && navPoint) map.easeTo({ center: navPoint, zoom: 16.4, duration: 700 });
  }, [map, navPoint]);

  useEffect(() => {
    const s = spots.find((x) => x.id === selectedId);
    if (!map || !s || route) return;
    const wide = window.matchMedia("(min-width: 900px)").matches;
    map.easeTo({ center: lngLat(s), zoom: Math.max(map.getZoom(), 15.2), offset: wide ? [-180, 0] : [0, -map.getContainer().clientHeight * 0.27], duration: 700 });
  }, [map, selectedId]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleTilt = () => {
    const next = !tilted;
    setTilted(next);
    map?.easeTo({ pitch: next ? 52 : 0, bearing: next ? -15 : 0, duration: 600 });
  };

  return (
    <>
      <div ref={box} className="map" aria-label="3D map of Eastside hangout spots" />
      {failed && <p className="map-fail">The 3D map needs WebGL, which this browser has turned off. The list still works.</p>}
      <div className="map-tools">
        <button onClick={toggleTilt} aria-label={tilted ? "Switch to 2D" : "Switch to 3D"}>{tilted ? "2D" : "3D"}</button>
        <button onClick={() => map?.easeTo({ center: [CENTER[1], CENTER[0]], zoom: 14.2 })} aria-label="Recenter on Sammamish">⌖</button>
      </div>
    </>
  );
}
