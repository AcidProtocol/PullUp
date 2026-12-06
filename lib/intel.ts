// On-device intelligence: deterministic rules over live aggregates. No third-party AI service.
import { CATEGORIES, SPOTS, schoolName, typicalBusyLabel, walkableFromEastlake, type CategoryId, type SchoolFilter, type SchoolId, type Spot } from "./spots";

export type Wait = "none" | "short" | "long";
export type Noise = "quiet" | "buzzing" | "loud";
export type Report = { wait: Wait; noise: Noise; linger: boolean };
export type VibeReactionId = "packed" | "fast" | "study" | "strict";

export const VIBE_REACTIONS: { id: VibeReactionId; emoji: string; label: string; report: Report }[] = [
  { id: "packed", emoji: "🔥", label: "Packed", report: { wait: "long", noise: "loud", linger: false } },
  { id: "fast", emoji: "⚡", label: "Fast Line", report: { wait: "none", noise: "buzzing", linger: true } },
  { id: "study", emoji: "📚", label: "Good to Study", report: { wait: "none", noise: "quiet", linger: true } },
  { id: "strict", emoji: "🚫", label: "Strict Staff", report: { wait: "short", noise: "quiet", linger: false } },
];

export type SpotLive = {
  now: Partial<Record<SchoolId, number>>;
  hourAgo: Partial<Record<SchoolId, number>>;
  reports: {
    wait: Partial<Record<Wait, number>>;
    noise: Partial<Record<Noise, number>>;
    lingerYes: number;
    total: number;
    reactions?: Partial<Record<VibeReactionId, number>>;
  };
};
export type LiveMap = Record<string, SpotLive>;
export type Weather = { tempF: number; raining: boolean; code?: number; sky?: string } | null;

export const emptyLive = (): SpotLive => ({ now: {}, hourAgo: {}, reports: { wait: {}, noise: {}, lingerYes: 0, total: 0, reactions: {} } });

const sum = (r: Partial<Record<SchoolId, number>>, f: SchoolFilter) =>
  f === "all" ? Object.values(r).reduce((a, b) => a + (b ?? 0), 0) : r[f] ?? 0;
export const count = (live: LiveMap, id: string, f: SchoolFilter) => sum(live[id]?.now ?? {}, f);
export const velocity = (live: LiveMap, id: string, f: SchoolFilter) => count(live, id, f) - sum(live[id]?.hourAgo ?? {}, f);

export function rank(spots: Spot[], live: LiveMap, f: SchoolFilter) {
  return [...spots].sort((a, b) => velocity(live, b.id, f) - velocity(live, a.id, f) || count(live, b.id, f) - count(live, a.id, f));
}
export const inCategory = (s: Spot, c: CategoryId) => c === "trending" || s.categories.includes(c);

/** Categories ordered by combined last-hour jump; "Trending Now" stays first. */
export function rankCategories(live: LiveMap, f: SchoolFilter, spots: Spot[] = SPOTS) {
  const jump = (c: CategoryId) => spots.filter((s) => inCategory(s, c)).reduce((n, s) => n + velocity(live, s.id, f), 0);
  const [head, ...rest] = CATEGORIES;
  return [head, ...rest.sort((a, b) => jump(b.id) - jump(a.id))].map((c) => ({ ...c, jump: jump(c.id) }));
}

function top<K extends string>(r: Partial<Record<K, number>>): K | null {
  const e = (Object.entries(r) as [K, number][]).sort((a, b) => b[1] - a[1])[0];
  return e && e[1] > 0 ? e[0] : null;
}

export function topWait(live: LiveMap, spotId: string): Wait | null {
  return top<Wait>(live[spotId]?.reports.wait ?? {});
}

export function pulse(spot: Spot, live: LiveMap, f: SchoolFilter) {
  const n = count(live, spot.id, f), v = velocity(live, spot.id, f);
  const r = live[spot.id]?.reports ?? emptyLive().reports;
  const energy = v >= 5 ? "Filling up fast" : v >= 2 ? "Picking up" : v <= -3 ? "Winding down" : n >= 15 ? "Steady crowd" : n > 0 ? "Light crowd" : "Quiet right now";
  const w = top<Wait>(r.wait), z = top<Noise>(r.noise);
  const wait = w === "long" ? "15+ min wait" : w === "short" ? "5–10 min wait" : w === "none" ? "No wait" : null;
  const noise = z === "quiet" ? "Quiet enough to study" : z === "buzzing" ? "Chatty, headphones help" : z === "loud" ? "Loud, not for studying" : null;
  const linger = r.total === 0
    ? `Usually picks up ${typicalBusyLabel(spot)}`
    : r.total < 3
      ? `Early consensus (${r.total} report${r.total === 1 ? "" : "s"})`
      : r.lingerYes / r.total >= 0.6
        ? "Students say lingering is fine"
        : "Order something if you stay";
  const basis = r.total ? `Based on ${r.total} recent report${r.total === 1 ? "" : "s"}` : "No live vibe reports yet — tap a quick reaction below";
  const parts = [energy, wait, noise].filter(Boolean);
  const summary = r.total === 0 ? `${energy} · Usually picks up ${typicalBusyLabel(spot)}.` : `${parts.join(". ")}.`;
  return { energy, wait, noise, linger, basis, summary };
}

export function localTime(d = new Date()) {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", weekday: "short", hour: "numeric", hourCycle: "h23" }).formatToParts(d);
  return { day: p.find((x) => x.type === "weekday")!.value, hour: Number(p.find((x) => x.type === "hour")!.value) };
}

function moment(day: string, hour: number) {
  if ((day === "Fri" || day === "Sat") && hour >= 18) return { title: "Move of the Night", why: day === "Sat" ? "Saturday night, the Eastside is out" : "Friday night, game crowds are out", boost: ["postgame", "latenight"] as CategoryId[] };
  if (day === "Wed" && hour >= 12 && hour < 17) return { title: "Early Release Move", why: "Wednesday early release — afternoon is open", boost: ["boba", "study"] as CategoryId[] };
  if (hour >= 20 || hour < 4) return { title: "Late Move", why: "It's late", boost: ["latenight"] as CategoryId[] };
  if (["Mon", "Tue", "Thu", "Fri"].includes(day) && hour >= 14 && hour < 18) return { title: "After-School Move", why: "Weekday after-school window", boost: ["boba", "under12"] as CategoryId[] };
  if ((day === "Sat" || day === "Sun") && hour >= 12 && hour < 18) return { title: "Weekend Afternoon Move", why: "Weekend afternoon on the Eastside", boost: ["boba", "outdoor", "under12"] as CategoryId[] };
  return { title: "Smartest Move Now", why: hour < 14 ? "Daytime" : "Evening", boost: ["under12"] as CategoryId[] };
}

export function scoreSpot(s: Spot, live: LiveMap, f: SchoolFilter, weather: Weather, at = new Date()) {
  const { day, hour } = localTime(at);
  const m = moment(day, hour);
  const v = velocity(live, s.id, f);
  const wet = !!weather && (weather.raining || weather.tempF < 45);
  const cold = !!weather && weather.tempF < 50;
  const clear = !!weather && !weather.raining && (weather.code ?? 0) <= 2 && weather.tempF >= 58;
  return count(live, s.id, f) + v * (v >= 5 ? 5 : 3) +
    (s.categories.some((c) => m.boost.includes(c)) ? 12 : 0) +
    (wet && s.categories.includes("outdoor") ? -40 : 0) +
    (wet && (s.categories.includes("study") || s.categories.includes("boba") || s.kind === "Mall") ? 10 : 0) +
    (cold && s.categories.includes("study") ? 6 : 0) +
    (clear && s.categories.includes("outdoor") ? 14 : 0) +
    (walkableFromEastlake(s) ? 3 : 0);
}

export function rankSmart(spots: Spot[], live: LiveMap, f: SchoolFilter, weather: Weather, at = new Date()) {
  return [...spots].sort((a, b) => scoreSpot(b, live, f, weather, at) - scoreSpot(a, live, f, weather, at) || a.name.localeCompare(b.name));
}

export function planMove(live: LiveMap, f: SchoolFilter, weather: Weather, spots: Spot[] = SPOTS, at = new Date()) {
  const { day, hour } = localTime(at);
  const m = moment(day, hour);
  const list = spots.length ? spots : SPOTS;
  const spot = rankSmart(list, live, f, weather, at)[0] ?? list[0];
  const n = count(live, spot.id, f), v = velocity(live, spot.id, f);
  const t = spot.transit[0];
  const ride = walkableFromEastlake(spot) ? "Walkable from Eastlake." : t ? `Route ${t.route} stops about ${t.walkMin} min walk away.` : "You'll need a ride.";
  const lastBus = !walkableFromEastlake(spot) && (hour >= 21 || hour < 4) ? "It's late: confirm your last bus home before leaving." : null;
  const sky = weather ? `${Math.round(weather.tempF)}°F${weather.sky ? `, ${weather.sky}` : weather.raining ? " and raining" : ""}` : "weather unavailable";
  return {
    title: m.title, spotId: spot.id, weather,
    headline: n > 0
      ? `${n} ${schoolName(f)} students at ${spot.name}${v > 0 ? `, up ${v} this hour` : ""}.`
      : `Top pick right now: ${spot.name}.`,
    reasons: [`${m.why}, ${sky}.`, ride, pulse(spot, live, f).summary], lastBus,
    feed: rankSmart(list, live, f, weather, at).map((s) => s.id),
  };
}

export function ask(question: string, live: LiveMap, f: SchoolFilter, spots: Spot[] = SPOTS) {
  const q = question.toLowerCase().slice(0, 200);
  const budget = Number(q.match(/(?:under|below|less than|<)\s*\$?\s*(\d+)/)?.[1] ?? (/\b(free|broke|cheap)\b/.test(q) ? (/free/.test(q) ? 0 : 8) : NaN));
  const wants: CategoryId[] = [];
  if (/stud|homework|wifi|wi-fi|chill|quiet/.test(q)) wants.push("study");
  if (/boba|matcha|tea|coffee|drink/.test(q)) wants.push("boba");
  if (/snack|grocery|pharmacy|cvs|safeway|qfc|trader|convenience|cookie|doughnut|donut/.test(q)) wants.push("snacks");
  if (/game/.test(q)) wants.push("postgame");
  if (/eat|food|pizza|hungry|late/.test(q)) wants.push("latenight");
  if (/outside|outdoor|view|lake|park|sunset/.test(q)) wants.push("outdoor");
  const noCar = /walk|bus|no car|no-car|transit/.test(q);
  const quiet = /quiet|chill|stud|homework/.test(q);
  const catalog = spots.length ? spots : SPOTS;
  let pool = catalog.filter((s) => (Number.isNaN(budget) || s.from <= budget) && (!wants.length || wants.some((w) => s.categories.includes(w))));
  if (noCar) pool = pool.filter((s) => walkableFromEastlake(s) || s.transit.length);
  const score = (s: Spot) => wants.filter((w) => s.categories.includes(w)).length * 20 +
    (quiet ? (live[s.id]?.reports.noise.quiet ?? 0) * 4 - (live[s.id]?.reports.noise.loud ?? 0) * 4 : count(live, s.id, f)) +
    (noCar && walkableFromEastlake(s) ? 15 : 0);
  const picks = pool.sort((a, b) => score(b) - score(a)).slice(0, 3);
  return {
    answer: picks.length
      ? Number.isNaN(budget) && !wants.length && !noCar ? "Here's where the crowd is. Add a budget or a mood to narrow it." : "Best matches right now:"
      : "Nothing fits all of that. Try raising the budget or dropping one condition.",
    picks: picks.map((s) => ({ spotId: s.id, why: `${s.range}. ${pulse(s, live, f).summary}` })),
  };
}

/** Typical-day shape for the sparkline: 11 AM to 10 PM, 0..1. */
export const forecast = (s: Spot) => Array.from({ length: 12 }, (_, i) => 0.12 + 0.88 * Math.exp(-(((11 + i - s.peakHour) / 2.4) ** 2)));
