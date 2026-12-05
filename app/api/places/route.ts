import { NextResponse } from "next/server";
import { loadEastsidePlaces } from "@/lib/places";

export async function GET() {
  const { places, source } = await loadEastsidePlaces();
  return NextResponse.json({ places, source, at: Date.now() });
}
