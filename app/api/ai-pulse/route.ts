// Runs PullUp's own rules over the aggregates the client sends, adding local weather.
// Deliberately no Gemini call: Google's Gemini API terms bar apps likely to be used by under-18s.
import { NextResponse } from "next/server";
import { ask, planMove, type LiveMap, type Weather } from "@/lib/intel";
import { CENTER, SCHOOLS, type SchoolFilter } from "@/lib/spots";

async function weather(): Promise<Weather> {
  try {
    const r = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${CENTER[0]}&longitude=${CENTER[1]}&current=temperature_2m,precipitation&temperature_unit=fahrenheit`,
      { next: { revalidate: 600 }, signal: AbortSignal.timeout(2500) },
    );
    if (!r.ok) return null;
    const c = (await r.json()).current;
    return typeof c?.temperature_2m === "number" ? { tempF: c.temperature_2m, raining: c.precipitation > 0 } : null;
  } catch { return null; }
}

export async function POST(req: Request) {
  let body: { kind?: string; question?: unknown; school?: string; live?: LiveMap };
  try {
    const text = await req.text();
    if (text.length > 20000) return NextResponse.json({ error: "Request too large" }, { status: 413 });
    body = JSON.parse(text);
  } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  if (!body || typeof body.live !== "object" || body.live === null) return NextResponse.json({ error: "Missing live data" }, { status: 400 });
  const school: SchoolFilter = SCHOOLS.some((s) => s.id === body.school) ? (body.school as SchoolFilter) : "all";
  try {
    if (body.kind === "ask") return NextResponse.json(ask(String(body.question ?? ""), body.live, school));
    return NextResponse.json(planMove(body.live, school, await weather()));
  } catch { return NextResponse.json({ error: "Could not read live data" }, { status: 400 }); }
}
