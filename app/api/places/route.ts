import { NextResponse } from "next/server";
import { loadEastsidePlaces, searchEastsidePlaces } from "@/lib/places";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length >= 3) {
    const { places, source, photonHits } = await searchEastsidePlaces(q);
    return NextResponse.json({ places, source, query: q, photonHits, at: Date.now() });
  }
  const { places, source } = await loadEastsidePlaces();
  return NextResponse.json({ places, source, at: Date.now() });
}
