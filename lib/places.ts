import { isOpenNow } from "./hours";
import { CENTER, SPOTS, miles, type CategoryId, type Spot } from "./spots";

export const SAMMAMISH: [number, number] = [47.6163, -122.0356];
const RADIUS_M = 12000;

export type Place = Spot & { openNow: boolean | null; source: "curated" | "osm" };

type OsmEl = {
  type: string; id: number; lat?: number; lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

const QUERY = `[out:json][timeout:25];
(
  nwr["amenity"~"^(cafe|restaurant|fast_food|ice_cream|food_court)$"](around:${RADIUS_M},${SAMMAMISH[0]},${SAMMAMISH[1]});
  nwr["shop"~"^(tea|coffee|books|mall|department_store)$"](around:${RADIUS_M},${SAMMAMISH[0]},${SAMMAMISH[1]});
  nwr["cuisine"~"bubble_tea|boba"](around:${RADIUS_M},${SAMMAMISH[0]},${SAMMAMISH[1]});
  nwr["leisure"="park"](around:${RADIUS_M},${SAMMAMISH[0]},${SAMMAMISH[1]});
);
out center tags;`;

function kindOf(tags: Record<string, string>): { kind: string; categories: CategoryId[]; price: Spot["price"]; from: number; soundtrack: string[]; vibe: string } {
  const amenity = tags.amenity ?? "";
  const shop = tags.shop ?? "";
  const cuisine = (tags.cuisine ?? "").toLowerCase();
  const boba = /bubble_tea|boba|tea/.test(cuisine) || shop === "tea" || /\b(tea|boba|matcha)\b/i.test(tags.name ?? "");
  if (boba) return { kind: "Boba", categories: ["boba", "under12", "study"], price: "$", from: 6, soundtrack: ["Lo-fi", "K-pop"], vibe: "Boba and homework tables." };
  if (amenity === "cafe" || shop === "coffee") return { kind: "Coffee", categories: ["study", "boba", "under12"], price: "$", from: 4, soundtrack: ["Lo-fi", "Jazz"], vibe: "Coffee and a table." };
  if (amenity === "ice_cream") return { kind: "Ice cream", categories: ["under12"], price: "$", from: 5, soundtrack: ["Pop"], vibe: "Sweet stop after school." };
  if (amenity === "fast_food") return { kind: "Fast food", categories: ["latenight", "under12", "postgame"], price: "$", from: 8, soundtrack: ["Hype"], vibe: "Quick food, late hours." };
  if (amenity === "restaurant" || amenity === "food_court") return { kind: "Restaurant", categories: ["latenight", "postgame"], price: "$$", from: 12, soundtrack: ["Indie sunset"], vibe: "A sit-down Eastside table." };
  if (shop === "books") return { kind: "Bookstore", categories: ["study", "under12"], price: "$$", from: 8, soundtrack: ["Jazz", "Lo-fi"], vibe: "Quiet stacks and a place to sit." };
  if (shop === "mall" || shop === "department_store") return { kind: "Mall", categories: ["postgame", "latenight"], price: "$$", from: 10, soundtrack: ["Hype", "2010s throwbacks"], vibe: "Indoor hangout with food nearby." };
  if (amenity === "park" || tags.leisure === "park") return { kind: "Park", categories: ["outdoor", "under12"], price: "Free", from: 0, soundtrack: ["Golden hour"], vibe: "Grass, paths, and a view if you're lucky." };
  return { kind: tags.amenity || tags.shop || "Spot", categories: ["under12"], price: "$", from: 6, soundtrack: ["Indie sunset"], vibe: "An Eastside hangout." };
}

function address(tags: Record<string, string>) {
  const num = tags["addr:housenumber"], street = tags["addr:street"], city = tags["addr:city"];
  const line = [num, street].filter(Boolean).join(" ");
  return [line, city].filter(Boolean).join(", ") || "Eastside";
}

function slugName(name: string) {
  return name.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();
}

function near(a: Spot, lat: number, lng: number, name: string) {
  return miles([a.lat, a.lng], [lat, lng]) <= 0.09 && (slugName(a.name) === slugName(name) || slugName(a.name).includes(slugName(name).slice(0, 8)) || slugName(name).includes(slugName(a.name).slice(0, 8)));
}

export function withOpenNow(s: Spot, at = new Date()): Place {
  return { ...s, openNow: isOpenNow(s.openingHours, at), source: s.id.startsWith("osm-") ? "osm" : "curated" };
}

export function curatedPlaces(at = new Date()): Place[] {
  return SPOTS.map((s) => withOpenNow(s, at));
}

function osmToSpot(el: OsmEl): Spot | null {
  const tags = el.tags ?? {};
  const name = tags.name?.trim();
  if (!name) return null;
  const lat = el.lat ?? el.center?.lat, lng = el.lon ?? el.center?.lon;
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  if (miles(SAMMAMISH, [lat, lng]) > RADIUS_M / 1609.34 + 0.2) return null;
  const meta = kindOf(tags);
  const hours = tags.opening_hours || (meta.kind === "Park" ? "sunrise-sunset" : undefined);
  return {
    id: `osm-${el.type}-${el.id}`,
    name,
    kind: meta.kind,
    where: address(tags),
    lat, lng,
    price: meta.price,
    from: meta.from,
    range: meta.price === "Free" ? "Free" : meta.price === "$" ? "$4–12" : "$10–30",
    categories: meta.categories,
    transit: [],
    vibe: meta.vibe,
    soundtrack: meta.soundtrack,
    base: {},
    peakHour: meta.categories.includes("latenight") ? 21 : meta.categories.includes("study") ? 16 : 17,
    openingHours: hours,
  };
}

export function mergePlaces(osm: OsmEl[], at = new Date()): Place[] {
  const curated = SPOTS.map((s) => ({ ...s }));
  const extra: Spot[] = [];
  const seen = new Set<string>();
  for (const el of osm) {
    const spot = osmToSpot(el);
    if (!spot) continue;
    const key = slugName(spot.name) + Math.round(spot.lat * 400) + ":" + Math.round(spot.lng * 400);
    if (seen.has(key)) continue;
    seen.add(key);
    const match = curated.find((c) => near(c, spot.lat, spot.lng, spot.name));
    if (match) {
      if (spot.openingHours && !match.openingHours) match.openingHours = spot.openingHours;
      continue;
    }
    extra.push(spot);
  }
  extra.sort((a, b) => miles(CENTER, [a.lat, a.lng]) - miles(CENTER, [b.lat, b.lng]));
  return [...curated, ...extra].map((s) => withOpenNow(s, at));
}

export async function loadEastsidePlaces(): Promise<{ places: Place[]; source: "overpass" | "fallback" }> {
  try {
    const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(QUERY)}`;
    const r = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "PullUp/1.0 (Eastside student hangout map)" },
      cache: "force-cache",
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(12000),
    });
    if (!r.ok) return { places: curatedPlaces(), source: "fallback" };
    const json = await r.json() as { elements?: OsmEl[] };
    const places = mergePlaces(json.elements ?? []);
    return { places: places.length ? places : curatedPlaces(), source: "overpass" };
  } catch {
    return { places: curatedPlaces(), source: "fallback" };
  }
}
