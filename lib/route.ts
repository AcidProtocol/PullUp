// Walking, biking and driving routes from the community OSRM server run by FOSSGIS
// (router.project-osrm.org is car-only). Light, non-commercial use: max ~1 request per second.
export type Mode = "walk" | "bike" | "drive";
export type LngLat = [number, number];
export type Step = { text: string; at: LngLat; meters: number; seconds: number };
export type Route = { mode: Mode; line: LngLat[]; steps: Step[]; meters: number; seconds: number };

const PROFILE: Record<Mode, string> = { walk: "routed-foot", bike: "routed-bike", drive: "routed-car" };

function phrase(s: any): string {
  const m = s.maneuver, road = s.name ? ` onto ${s.name}` : "";
  const mod: string = m.modifier ?? "straight";
  if (m.type === "depart") return `Head out${s.name ? ` on ${s.name}` : ""}`;
  if (m.type === "arrive") return "Arrive at your spot";
  if (m.type === "roundabout" || m.type === "rotary") return `Take exit ${m.exit ?? 1} at the roundabout${road}`;
  if (mod === "uturn") return `Make a U-turn${road}`;
  if (mod === "straight") return `Continue straight${road}`;
  if (m.type === "fork" || m.type === "off ramp") return `Keep ${mod.replace("slight ", "")}${road}`;
  return `${mod.startsWith("slight") ? "Bear" : "Turn"} ${mod.replace("slight ", "").replace("sharp ", "sharp ")}${road}`;
}

export async function fetchRoute(mode: Mode, from: LngLat, to: LngLat, signal?: AbortSignal): Promise<Route> {
  const url = `https://routing.openstreetmap.de/${PROFILE[mode]}/route/v1/driving/${from.join(",")};${to.join(",")}?overview=full&geometries=geojson&steps=true`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error("The routing server didn't answer. Try again in a moment.");
  const r = (await res.json()).routes?.[0];
  if (!r) throw new Error("No route found from here.");
  return {
    mode, line: r.geometry.coordinates, meters: r.distance, seconds: r.duration,
    steps: r.legs[0].steps.map((s: any) => ({ text: phrase(s), at: s.maneuver.location, meters: s.distance, seconds: s.duration })),
  };
}

export function metersBetween(a: LngLat, b: LngLat) {
  const k = 111320, x = (b[0] - a[0]) * k * Math.cos((a[1] * Math.PI) / 180), y = (b[1] - a[1]) * k;
  return Math.hypot(x, y);
}

/** Closest point on the line: distance off route, and distance travelled along it. */
export function project(line: LngLat[], p: LngLat) {
  const kx = 111320 * Math.cos((p[1] * Math.PI) / 180), ky = 111320;
  let best = { off: Infinity, along: 0 }, run = 0;
  for (let i = 1; i < line.length; i++) {
    const ax = (line[i - 1][0] - p[0]) * kx, ay = (line[i - 1][1] - p[1]) * ky;
    const dx = (line[i][0] - line[i - 1][0]) * kx, dy = (line[i][1] - line[i - 1][1]) * ky;
    const len = Math.hypot(dx, dy);
    const t = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (len * len))) : 0;
    const off = Math.hypot(ax + t * dx, ay + t * dy);
    if (off < best.off) best = { off, along: run + t * len };
    run += len;
  }
  return best;
}

/** Next maneuver, distance to it and remaining time for a position along the route. */
export function guidance(route: Route, p: LngLat) {
  const { off, along } = project(route.line, p);
  const marks = route.steps.map((s) => project(route.line, s.at).along);
  marks[0] = 0; marks[marks.length - 1] = project(route.line, route.line[route.line.length - 1]).along;
  let i = marks.findIndex((m, n) => n > 0 && m > along + 12);
  if (i < 0) i = route.steps.length - 1;
  const total = marks[marks.length - 1] || 1;
  const left = Math.max(0, total - along);
  return { off, index: i, toNext: Math.max(0, marks[i] - along), remaining: left, seconds: route.seconds * (left / total), arrived: left < 20 && off < 40 };
}

export const feet = (m: number) => (m < 300 ? `${Math.round((m * 3.281) / 10) * 10} ft` : `${(m / 1609.34).toFixed(1)} mi`);
export const clock = (secondsFromNow: number) => new Date(Date.now() + secondsFromNow * 1000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
