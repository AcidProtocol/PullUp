// Runs PullUp's own rules over the aggregates the client sends, adding live Sammamish weather.
// Deliberately no Gemini call: Google's Gemini API terms bar apps likely to be used by under-18s.
import { NextResponse } from "next/server";
import { ask, planMove, type LiveMap, type Weather } from "@/lib/intel";
import { loadEastsidePlaces, SAMMAMISH } from "@/lib/places";
import { SCHOOLS, type SchoolFilter, type Spot } from "@/lib/spots";

const SKY: Record<number, string> = {
  0: "clear", 1: "mostly clear", 2: "partly cloudy", 3: "overcast",
  45: "foggy", 48: "foggy", 51: "drizzling", 53: "drizzling", 55: "drizzling",
  61: "raining", 63: "raining", 65: "raining", 71: "snowing", 73: "snowing", 75: "snowing",
  80: "showers", 81: "showers", 82: "heavy showers", 95: "stormy", 96: "stormy", 99: "stormy",
};

async function weather(): Promise<Weather> {
  try {
    const r = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${SAMMAMISH[0]}&longitude=${SAMMAMISH[1]}&current=temperature_2m,precipitation,weather_code,cloud_cover&temperature_unit=fahrenheit`,
      { next: { revalidate: 600 }, signal: AbortSignal.timeout(2500) },
    );
    if (!r.ok) return null;
    const c = (await r.json()).current;
    if (typeof c?.temperature_2m !== "number") return null;
    const code = typeof c.weather_code === "number" ? c.weather_code : 0;
    const raining = c.precipitation > 0 || (code >= 51 && code < 70) || code >= 80;
    return { tempF: c.temperature_2m, raining, code, sky: SKY[code] ?? (raining ? "raining" : "fair") };
  } catch { return null; }
}

function catalogFrom(body: { spots?: unknown }, fallback: Spot[]): Spot[] {
  if (!Array.isArray(body.spots) || !body.spots.length) return fallback;
  return body.spots.filter((s): s is Spot => !!s && typeof s === "object" && typeof (s as Spot).id === "string" && typeof (s as Spot).lat === "number");
}

export async function POST(req: Request) {
  let body: { kind?: string; question?: unknown; school?: string; live?: LiveMap; spots?: unknown };
  try {
    const text = await req.text();
    if (text.length > 200000) return NextResponse.json({ error: "Request too large" }, { status: 413 });
    body = JSON.parse(text);
  } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!body || typeof body.live !== "object" || body.live === null) return NextResponse.json({ error: "Missing live data" }, { status: 400 });
  const school: SchoolFilter = SCHOOLS.some((s) => s.id === body.school) ? (body.school as SchoolFilter) : "all";
  try {
    const loaded = await loadEastsidePlaces();
    const spots = catalogFrom(body, loaded.places);
    if (body.kind === "ask") return NextResponse.json(ask(String(body.question ?? ""), body.live, school, spots));
    return NextResponse.json(planMove(body.live, school, await weather(), spots));
  } catch { return NextResponse.json({ error: "Could not read live data" }, { status: 400 }); }
}
