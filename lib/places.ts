import { isOpenNow } from "./hours";
import { CENTER, SPOTS, miles, type CategoryId, type Spot } from "./spots";

export const SAMMAMISH: [number, number] = [47.6163, -122.0356];
export const EASTSIDE_CENTER: [number, number] = [47.64, -122.11];
const HUB_RADIUS_M = 6500;

export const SCHOOL_HUBS: { name: string; at: [number, number] }[] = [
  { name: "Sammamish Plateau", at: [47.6163, -122.0356] },
  { name: "Issaquah & May Valley", at: [47.5301, -122.0326] },
  { name: "Redmond & Overlake", at: [47.674, -122.1215] },
  { name: "Kirkland & Juanita", at: [47.705, -122.205] },
  { name: "Bellevue", at: [47.6101, -122.18] },
  { name: "Bothell & Kenmore", at: [47.7623, -122.2054] },
];

export type Place = Spot & { openNow: boolean | null; source: "curated" | "osm" };

type OsmEl = {
  type: string; id: number; lat?: number; lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

type PhotonFeature = {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    osm_id?: number;
    osm_type?: string;
    osm_key?: string;
    osm_value?: string;
    name?: string;
    housenumber?: string;
    street?: string;
    city?: string;
    state?: string;
  };
};

function buildHubQuery([lat, lng]: [number, number]) {
  return `[out:json][timeout:25];
(
  nwr["amenity"~"^(cafe|fast_food|restaurant|ice_cream|pharmacy|food_court)$"](around:${HUB_RADIUS_M},${lat},${lng});
  nwr["shop"~"^(supermarket|convenience|bakery|confectionery|tea|coffee|books|mall|department_store)$"](around:${HUB_RADIUS_M},${lat},${lng});
  nwr["cuisine"~"bubble_tea|boba"](around:${HUB_RADIUS_M},${lat},${lng});
  nwr["leisure"="park"](around:${HUB_RADIUS_M},${lat},${lng});
);
out center tags;`;
}

function kindOf(tags: Record<string, string>): { kind: string; categories: CategoryId[]; price: Spot["price"]; from: number; soundtrack: string[]; vibe: string } {
  const amenity = tags.amenity ?? "";
  const shop = tags.shop ?? "";
  const cuisine = (tags.cuisine ?? "").toLowerCase();
  const boba = /bubble_tea|boba|tea/.test(cuisine) || shop === "tea" || /\b(tea|boba|matcha)\b/i.test(tags.name ?? "");
  if (boba) return { kind: "Boba", categories: ["boba", "under12", "study"], price: "$", from: 6, soundtrack: ["Lo-fi", "K-pop"], vibe: "Boba and homework tables." };
  if (amenity === "cafe" || shop === "coffee") return { kind: "Coffee", categories: ["study", "boba", "under12"], price: "$", from: 4, soundtrack: ["Lo-fi", "Jazz"], vibe: "Coffee and a table." };
  if (shop === "supermarket") return { kind: "Grocery", categories: ["snacks", "under12"], price: "$", from: 3, soundtrack: ["Pop"], vibe: "Deli lunch, drinks, and snack runs." };
  if (shop === "convenience") return { kind: "Convenience", categories: ["snacks", "under12", "latenight"], price: "$", from: 2, soundtrack: ["Pop"], vibe: "Quick drinks and snacks." };
  if (amenity === "pharmacy") return { kind: "Pharmacy & snacks", categories: ["snacks", "under12", "latenight"], price: "$", from: 2, soundtrack: ["Pop"], vibe: "Snacks, bottled drinks, and essentials." };
  if (shop === "bakery" || shop === "confectionery") return { kind: "Bakery & sweets", categories: ["snacks", "under12", "boba"], price: "$", from: 4, soundtrack: ["Soft pop", "Lo-fi"], vibe: "Pastries, sweets, and quick bites." };
  if (amenity === "ice_cream") return { kind: "Ice cream", categories: ["under12", "snacks"], price: "$", from: 5, soundtrack: ["Pop"], vibe: "Sweet stop after school." };
  if (amenity === "fast_food") return { kind: "Fast food", categories: ["latenight", "under12", "postgame"], price: "$", from: 8, soundtrack: ["Hype"], vibe: "Quick food, late hours." };
  if (amenity === "restaurant" || amenity === "food_court") return { kind: "Restaurant", categories: ["latenight", "postgame"], price: "$$", from: 12, soundtrack: ["Indie sunset"], vibe: "A sit-down Eastside table." };
  if (shop === "books") return { kind: "Bookstore", categories: ["study", "under12"], price: "$$", from: 8, soundtrack: ["Jazz", "Lo-fi"], vibe: "Quiet stacks and a place to sit." };
  if (shop === "mall" || shop === "department_store") return { kind: "Mall", categories: ["postgame", "latenight", "snacks"], price: "$$", from: 10, soundtrack: ["Hype", "2010s throwbacks"], vibe: "Indoor hangout with food nearby." };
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
  return miles([a.lat, a.lng], [lat, lng]) <= 0.11 && (
    slugName(a.name) === slugName(name) ||
    slugName(a.name).includes(slugName(name).slice(0, 8)) ||
    slugName(name).includes(slugName(a.name).slice(0, 8))
  );
}

function inEastsideHubs(lat: number, lng: number) {
  const maxMi = HUB_RADIUS_M / 1609.34 + 0.3;
  return SCHOOL_HUBS.some((h) => miles(h.at, [lat, lng]) <= maxMi);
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
  if (!inEastsideHubs(lat, lng)) return null;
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
  const seenOsm = new Set<string>();
  const seenGrid = new Set<string>();

  for (const el of osm) {
    const osmId = `${el.type}-${el.id}`;
    if (seenOsm.has(osmId)) continue;
    seenOsm.add(osmId);

    const spot = osmToSpot(el);
    if (!spot) continue;
    const gridKey = slugName(spot.name) + Math.round(spot.lat * 400) + ":" + Math.round(spot.lng * 400);
    if (seenGrid.has(gridKey)) continue;
    seenGrid.add(gridKey);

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

async function fetchHub(hub: { name: string; at: [number, number] }): Promise<OsmEl[]> {
  const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(buildHubQuery(hub.at))}`;
  const r = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "PullUp/1.0 (Eastside student hangout map)" },
    cache: "force-cache",
    next: { revalidate: 86400 },
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok) throw new Error(`Overpass ${hub.name} ${r.status}`);
  const json = await r.json() as { elements?: OsmEl[] };
  return Array.isArray(json.elements) ? json.elements : [];
}

export async function loadEastsidePlaces(): Promise<{ places: Place[]; source: "overpass" | "fallback" }> {
  const results = await Promise.allSettled(SCHOOL_HUBS.map(fetchHub));
  const elements: OsmEl[] = [];
  let hits = 0;
  for (const res of results) {
    if (res.status === "fulfilled" && res.value.length > 0) {
      hits += 1;
      elements.push(...res.value);
    }
  }
  if (hits === 0) return { places: curatedPlaces(), source: "fallback" };
  const places = mergePlaces(elements);
  return { places: places.length ? places : curatedPlaces(), source: "overpass" };
}

/** Substring + token + ordered-subsequence fuzzy score (0 = no match). */
export function fuzzyScore(spot: Pick<Spot, "name" | "kind" | "where">, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;
  const name = spot.name.toLowerCase();
  const hay = `${name} ${spot.kind.toLowerCase()} ${spot.where.toLowerCase()}`;
  if (name === q) return 100;
  if (name.startsWith(q)) return 90;
  if (name.includes(q)) return 80;
  if (hay.includes(q)) return 65;

  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length > 1 && tokens.every((t) => hay.includes(t))) return 55;

  // Ordered subsequence match for typos / abbreviations like "tjs" -> "Trader Joe's"
  if (q.length >= 3) {
    let qi = 0;
    for (let i = 0; i < name.length && qi < q.length; i++) {
      if (name[i] === q[qi]) qi++;
    }
    if (qi === q.length) return 35;
  }
  return 0;
}

const PHOTON_TYPE: Record<string, string> = { N: "node", W: "way", R: "relation" };

function photonToSpot(f: PhotonFeature): Spot | null {
  const coords = f.geometry?.coordinates;
  const p = f.properties;
  if (!coords || coords.length < 2 || !p?.name) return null;
  const [lng, lat] = coords;
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  if (miles(EASTSIDE_CENTER, [lat, lng]) > 18) return null;

  const tags: Record<string, string> = {
    name: p.name,
    "addr:housenumber": p.housenumber ?? "",
    "addr:street": p.street ?? "",
    "addr:city": p.city ?? "",
  };
  if (p.osm_key && p.osm_value) tags[p.osm_key] = p.osm_value;
  const meta = kindOf(tags);
  const osmType = PHOTON_TYPE[p.osm_type ?? ""] ?? "node";
  const id = p.osm_id ? `osm-${osmType}-${p.osm_id}` : `osm-photon-${slugName(p.name).replace(/\s+/g, "-")}-${Math.round(lat * 1000)}`;
  return {
    id,
    name: p.name.trim(),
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
    openingHours: meta.kind === "Park" ? "sunrise-sunset" : undefined,
  };
}

export async function searchPhoton(query: string, at = new Date()): Promise<Place[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=47.62&lon=-122.10&limit=15`;
    const r = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "PullUp/1.0 (Eastside student hangout map)" },
      cache: "no-store",
      signal: AbortSignal.timeout(4500),
    });
    if (!r.ok) return [];
    const json = await r.json() as { features?: PhotonFeature[] };
    const features = Array.isArray(json.features) ? json.features : [];
    const out: Place[] = [];
    for (const f of features) {
      const s = photonToSpot(f);
      if (s) out.push(withOpenNow(s, at));
    }
    return out;
  } catch {
    return [];
  }
}

export async function searchEastsidePlaces(query: string): Promise<{ places: Place[]; source: "overpass" | "fallback"; photonHits: number }> {
  const q = query.trim();
  const [{ places: base, source }, photon] = await Promise.all([
    loadEastsidePlaces(),
    q.length >= 3 ? searchPhoton(q) : Promise.resolve([]),
  ]);

  if (!q) return { places: base, source, photonHits: 0 };

  const matchedBase = base
    .map((p) => ({ p, score: fuzzyScore(p, q) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.p);

  const merged = [...matchedBase];
  const ids = new Set(merged.map((p) => p.id));
  for (const hit of photon) {
    if (ids.has(hit.id)) continue;
    if (merged.some((m) => near(m, hit.lat, hit.lng, hit.name))) continue;
    ids.add(hit.id);
    merged.push(hit);
  }
  return { places: merged, source, photonHits: photon.length };
}
