// Places are real; coordinates and walk times are approximate.
// Crowds, deals, prices, tags, reports and friends are SAMPLE DATA, not confirmed by any business.

export const SCHOOLS = [
  { id: "eastlake", name: "Eastlake High School", short: "Eastlake" },
  { id: "skyline", name: "Skyline High School", short: "Skyline" },
  { id: "issaquah", name: "Issaquah High School", short: "Issaquah" },
  { id: "redmond", name: "Redmond High School", short: "Redmond" },
  { id: "tesla", name: "Tesla STEM High School", short: "Tesla STEM" },
  { id: "newport", name: "Newport High School", short: "Newport" },
  { id: "bellevue", name: "Bellevue High School", short: "Bellevue" },
  { id: "interlake", name: "Interlake High School", short: "Interlake" },
] as const;

export type SchoolId = (typeof SCHOOLS)[number]["id"];
export type SchoolFilter = SchoolId | "all";
export const schoolName = (id: SchoolFilter) => SCHOOLS.find((s) => s.id === id)?.short ?? "Eastside";

export const CATEGORIES = [
  { id: "trending", label: "Trending Now" },
  { id: "postgame", label: "Post-Game" },
  { id: "boba", label: "Boba & Matcha" },
  { id: "latenight", label: "Late-Night Eats" },
  { id: "study", label: "Study & Wi-Fi" },
  { id: "under12", label: "Under $12" },
  { id: "outdoor", label: "Outdoor / Views" },
] as const;
export type CategoryId = (typeof CATEGORIES)[number]["id"];

// Route list checked against the fall 2026 service change: ST 554 and Metro 216 no longer run.
export const TRANSIT_FILTERS = [
  { id: "269", label: "Metro 269" },
  { id: "556", label: "ST 556" },
  { id: "walk", label: "Walkable from Eastlake" },
] as const;
export type TransitId = (typeof TRANSIT_FILTERS)[number]["id"];

export type Transit = { route: "269" | "556"; walkMin: number; stop: string };

export type Spot = {
  id: string;
  name: string;
  kind: string;
  where: string;
  lat: number;
  lng: number;
  price: "Free" | "$" | "$$";
  from: number; // cheapest reasonable visit, dollars
  range: string;
  categories: CategoryId[];
  transit: Transit[];
  deal?: { title: string; detail: string };
  vibe: string;
  soundtrack: string[];
  base: Partial<Record<SchoolId, number>>;
  peakHour: number;
};

export const EASTLAKE_HS: [number, number] = [47.615, -122.0333];
export const CENTER: [number, number] = [47.6128, -122.0356];

export const SPOTS: Spot[] = [
  { id: "town-center", name: "Sammamish Town Center", kind: "Commons & plaza", where: "801 228th Ave SE",
    lat: 47.6021, lng: -122.0356, price: "Free", from: 0, range: "Free", categories: ["postgame", "under12", "outdoor", "study"],
    transit: [{ route: "269", walkMin: 4, stop: "228th Ave" }],
    vibe: "Open lawn and benches by the library.", soundtrack: ["Indie sunset", "Low-key R&B"],
    base: { eastlake: 12, skyline: 4, redmond: 2, tesla: 3 }, peakHour: 16 },
  { id: "met-market", name: "Metropolitan Market", kind: "Grocery & deli", where: "301 228th Ave SE",
    lat: 47.607, lng: -122.0343, price: "$", from: 4, range: "$4–14", categories: ["under12", "study"],
    transit: [{ route: "269", walkMin: 3, stop: "228th Ave" }],
    deal: { title: "2 cookies for $4", detail: "After 2:30 PM with student ID" },
    vibe: "Warm cookies and the hot bar.", soundtrack: ["Soft pop"], base: { eastlake: 9, skyline: 3, tesla: 1 }, peakHour: 15 },
  { id: "pine-lake", name: "Pine Lake Park", kind: "Lake & fields", where: "228th Ave SE at Pine Lake",
    lat: 47.5879, lng: -122.0388, price: "Free", from: 0, range: "Free", categories: ["under12", "outdoor"],
    transit: [{ route: "269", walkMin: 8, stop: "Pine Lake" }],
    vibe: "Dock, fields and sunsets. Bring a hoodie.", soundtrack: ["Golden hour", "Surf rock"],
    base: { eastlake: 3, skyline: 6, issaquah: 1 }, peakHour: 17 },
  { id: "highlands", name: "Issaquah Highlands", kind: "Shops & movies", where: "NE Park Dr, Issaquah",
    lat: 47.5434, lng: -122.015, price: "$$", from: 10, range: "$10–30", categories: ["postgame", "latenight"],
    transit: [{ route: "269", walkMin: 6, stop: "Highlands Park & Ride" }, { route: "556", walkMin: 6, stop: "Highlands Park & Ride" }],
    deal: { title: "$8 student movie night", detail: "Thursdays with student ID" },
    vibe: "Walkable strip with food and a theater.", soundtrack: ["Hype", "2010s throwbacks"],
    base: { eastlake: 9, skyline: 15, issaquah: 11, newport: 2, redmond: 1 }, peakHour: 20 },
  { id: "pagliacci", name: "Pagliacci Pizza", kind: "Pizza", where: "22830 NE 8th St",
    lat: 47.6178, lng: -122.0323, price: "$", from: 5, range: "$5–16", categories: ["under12", "postgame", "latenight"],
    transit: [{ route: "269", walkMin: 3, stop: "NE 8th St" }],
    deal: { title: "Slice + drink $7", detail: "Weekdays 2–5 PM" },
    vibe: "Fast slices, quick table turnover.", soundtrack: ["Classic rock"], base: { eastlake: 8, redmond: 3, tesla: 2 }, peakHour: 18 },
  { id: "zeeks", name: "Zeeks Pizza", kind: "Pizza", where: "22610 SE 4th St",
    lat: 47.6058, lng: -122.0384, price: "$$", from: 12, range: "$12–28", categories: ["postgame", "latenight"],
    transit: [{ route: "269", walkMin: 4, stop: "SE 4th St" }],
    deal: { title: "Free breadsticks", detail: "Groups of 4+ after home games" },
    vibe: "The big-table spot after a game.", soundtrack: ["Hype", "Hip-hop"],
    base: { eastlake: 15, skyline: 4, redmond: 2, issaquah: 1 }, peakHour: 21 },
  { id: "tea-talk", name: "Tea Talk", kind: "Boba", where: "711 228th Ave NE",
    lat: 47.6166, lng: -122.0357, price: "$", from: 7, range: "$7–10", categories: ["boba", "under12", "study"],
    transit: [{ route: "269", walkMin: 2, stop: "228th Ave NE" }],
    deal: { title: "Free topping", detail: "With any large drink, 3–6 PM" },
    vibe: "Brown sugar boba and homework tables.", soundtrack: ["Lo-fi", "K-pop"],
    base: { eastlake: 11, redmond: 4, tesla: 3, bellevue: 1, interlake: 2 }, peakHour: 16 },
  { id: "mercurys", name: "Mercury's Coffee", kind: "Coffee", where: "22631 NE Inglewood Hill Rd",
    lat: 47.6188, lng: -122.0372, price: "$", from: 4, range: "$4–9", categories: ["under12", "study", "boba"],
    transit: [{ route: "269", walkMin: 3, stop: "Inglewood Hill Rd" }],
    vibe: "Quick coffee close to school.", soundtrack: ["Jazz", "Lo-fi"], base: { eastlake: 6, redmond: 2, tesla: 2 }, peakHour: 15 },
];

export const SAMPLE_FRIENDS: { name: string; school: SchoolId; spotId: string }[] = [
  { name: "Maya", school: "eastlake", spotId: "tea-talk" },
  { name: "Jordan", school: "eastlake", spotId: "zeeks" },
  { name: "Priya", school: "skyline", spotId: "highlands" },
  { name: "Leo", school: "redmond", spotId: "pagliacci" },
];

export const SAMPLE_SCOUTS: { username: string; school: SchoolId; points: number; checkins: number; reports: number }[] = [
  { username: "boba_cartographer", school: "eastlake", points: 215, checkins: 28, reports: 25 },
  { username: "ridgeline", school: "skyline", points: 190, checkins: 26, reports: 20 },
  { username: "route269", school: "tesla", points: 164, checkins: 22, reports: 18 },
  { username: "latesliceclub", school: "issaquah", points: 121, checkins: 17, reports: 12 },
  { username: "mustang_maps", school: "redmond", points: 96, checkins: 15, reports: 7 },
];

export function miles(a: [number, number], b: [number, number]) {
  const r = Math.PI / 180;
  const h = Math.sin(((b[0] - a[0]) * r) / 2) ** 2 +
    Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((b[1] - a[1]) * r) / 2) ** 2;
  return 7917.5 * Math.asin(Math.sqrt(h));
}
export const walkableFromEastlake = (s: Spot) => miles(EASTLAKE_HS, [s.lat, s.lng]) <= 0.8;
export const onTransit = (s: Spot, f: TransitId) => (f === "walk" ? walkableFromEastlake(s) : s.transit.some((t) => t.route === f));
export const transitLink = (route: string) =>
  route === "556" ? "https://www.soundtransit.org/ride-with-us/routes-schedules" : "https://kingcounty.gov/en/dept/metro/routes-and-service/schedules-and-maps";
