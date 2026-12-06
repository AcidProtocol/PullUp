// Places are real; coordinates, lunch travel estimates, and walk times are approximate.
// Crowds, prices, tags, reports and friends are SAMPLE DATA, not confirmed by any business.

export type District = "LWSD" | "Issaquah" | "Bellevue" | "Northshore";

export const SCHOOLS = [
  // LWSD
  { id: "eastlake", name: "Eastlake High School", short: "Eastlake", district: "LWSD" as District, lat: 47.615, lng: -122.0333, lunchWindow: "~11:15–11:45 AM" },
  { id: "skyline", name: "Skyline High School (ISD)", short: "Skyline", district: "Issaquah" as District, lat: 47.5993, lng: -122.0309, lunchWindow: "~11:15–11:45 AM" },
  { id: "juanita", name: "Juanita High School", short: "Juanita", district: "LWSD" as District, lat: 47.7176, lng: -122.1977, lunchWindow: "~11:10–11:40 AM" },
  { id: "lwhs", name: "Lake Washington High School", short: "Lake Washington", district: "LWSD" as District, lat: 47.6749, lng: -122.1795, lunchWindow: "~11:15–11:45 AM" },
  { id: "redmond", name: "Redmond High School", short: "Redmond", district: "LWSD" as District, lat: 47.6938, lng: -122.1103, lunchWindow: "~11:15–11:45 AM" },
  { id: "tesla", name: "Tesla STEM High School", short: "Tesla STEM", district: "LWSD" as District, lat: 47.6484, lng: -122.0352, lunchWindow: "~11:20–11:50 AM" },
  { id: "ics", name: "International Community School (ICS)", short: "ICS", district: "LWSD" as District, lat: 47.6644, lng: -122.192, lunchWindow: "~11:15–11:45 AM" },
  { id: "emerson", name: "Emerson High School", short: "Emerson", district: "LWSD" as District, lat: 47.6557, lng: -122.1945, lunchWindow: "~11:20–11:50 AM" },
  // Issaquah
  { id: "issaquah", name: "Issaquah High School", short: "Issaquah", district: "Issaquah" as District, lat: 47.5236, lng: -122.0315, lunchWindow: "~11:15–11:45 AM" },
  { id: "liberty", name: "Liberty High School", short: "Liberty", district: "Issaquah" as District, lat: 47.4809, lng: -122.118, lunchWindow: "~11:15–11:45 AM" },
  { id: "gibsonek", name: "Gibson Ek High School", short: "Gibson Ek", district: "Issaquah" as District, lat: 47.5276, lng: -122.0338, lunchWindow: "~11:30–12:00 PM" },
  // Bellevue
  { id: "bellevue", name: "Bellevue High School", short: "Bellevue", district: "Bellevue" as District, lat: 47.6063, lng: -122.2016, lunchWindow: "~11:25–11:55 AM" },
  { id: "interlake", name: "Interlake High School", short: "Interlake", district: "Bellevue" as District, lat: 47.6309, lng: -122.1243, lunchWindow: "~11:25–11:55 AM" },
  { id: "newport", name: "Newport High School", short: "Newport", district: "Bellevue" as District, lat: 47.5681, lng: -122.1674, lunchWindow: "~11:25–11:55 AM" },
  { id: "sammamish", name: "Sammamish High School", short: "Sammamish HS", district: "Bellevue" as District, lat: 47.6091, lng: -122.1553, lunchWindow: "~11:25–11:55 AM" },
  { id: "intl", name: "International School", short: "International", district: "Bellevue" as District, lat: 47.6062, lng: -122.1699, lunchWindow: "~11:25–11:55 AM" },
  // Northshore
  { id: "inglemoor", name: "Inglemoor High School", short: "Inglemoor", district: "Northshore" as District, lat: 47.7418, lng: -122.24, lunchWindow: "~11:15–11:45 AM" },
  { id: "bothell", name: "Bothell High School", short: "Bothell", district: "Northshore" as District, lat: 47.7576, lng: -122.2179, lunchWindow: "~11:15–11:45 AM" },
] as const;

export type SchoolId = (typeof SCHOOLS)[number]["id"];
export type SchoolFilter = SchoolId | "all";
export const schoolOf = (id: SchoolId) => SCHOOLS.find((s) => s.id === id) ?? SCHOOLS[0];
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
  openingHours?: string;
  busyWindow?: string;
  vibe: string;
  soundtrack: string[];
  base: Partial<Record<SchoolId, number>>;
  peakHour: number;
};

export const EASTLAKE_HS: [number, number] = [47.615, -122.0333];
export const CENTER: [number, number] = [47.6128, -122.0356];

export const SPOTS: Spot[] = [
  // Sammamish
  { id: "town-center", name: "Sammamish Town Center", kind: "Commons & plaza", where: "801 228th Ave SE, Sammamish",
    lat: 47.6021, lng: -122.0356, price: "Free", from: 0, range: "Free", categories: ["postgame", "under12", "outdoor", "study"],
    transit: [{ route: "269", walkMin: 4, stop: "228th Ave" }],
    openingHours: "Mo-Su 06:00-22:00", busyWindow: "3:15–5:00 PM",
    vibe: "Open lawn and benches by the library.", soundtrack: ["Indie sunset", "Low-key R&B"],
    base: { eastlake: 12, skyline: 5, redmond: 2, tesla: 3 }, peakHour: 16 },
  { id: "met-market", name: "Metropolitan Market", kind: "Grocery & deli", where: "301 228th Ave SE, Sammamish",
    lat: 47.607, lng: -122.0343, price: "$", from: 4, range: "$4–14", categories: ["under12", "study"],
    transit: [{ route: "269", walkMin: 3, stop: "228th Ave" }],
    openingHours: "Mo-Su 06:00-22:00", busyWindow: "11:20 AM–12:00 PM & 3:00–4:30 PM",
    vibe: "Warm cookies and the hot bar.", soundtrack: ["Soft pop"], base: { eastlake: 9, skyline: 4, tesla: 1 }, peakHour: 15 },
  { id: "pine-lake", name: "Pine Lake Park", kind: "Lake & fields", where: "2401 228th Ave SE, Sammamish",
    lat: 47.5879, lng: -122.0388, price: "Free", from: 0, range: "Free", categories: ["under12", "outdoor"],
    transit: [{ route: "269", walkMin: 8, stop: "Pine Lake" }],
    openingHours: "sunrise-sunset", busyWindow: "4:00–6:30 PM",
    vibe: "Dock, fields and sunsets. Bring a hoodie.", soundtrack: ["Golden hour", "Surf rock"],
    base: { eastlake: 3, skyline: 7, issaquah: 1 }, peakHour: 17 },
  { id: "pagliacci", name: "Pagliacci Pizza", kind: "Pizza", where: "22830 NE 8th St, Sammamish",
    lat: 47.6178, lng: -122.0323, price: "$", from: 5, range: "$5–16", categories: ["under12", "postgame", "latenight"],
    transit: [{ route: "269", walkMin: 3, stop: "NE 8th St" }],
    openingHours: "Mo-Th 11:00-21:00; Fr-Sa 11:00-22:00; Su 11:00-21:00", busyWindow: "11:20–11:55 AM & 5:30–8:00 PM",
    vibe: "Fast slices, quick table turnover.", soundtrack: ["Classic rock"], base: { eastlake: 8, redmond: 3, tesla: 2 }, peakHour: 18 },
  { id: "zeeks", name: "Zeeks Pizza", kind: "Pizza", where: "22610 SE 4th St, Sammamish",
    lat: 47.6058, lng: -122.0384, price: "$$", from: 12, range: "$12–28", categories: ["postgame", "latenight"],
    transit: [{ route: "269", walkMin: 4, stop: "SE 4th St" }],
    openingHours: "Mo-Th 11:00-21:00; Fr-Sa 11:00-22:00; Su 11:00-21:00", busyWindow: "7:30–9:45 PM",
    vibe: "The big-table spot after a game.", soundtrack: ["Hype", "Hip-hop"],
    base: { eastlake: 15, skyline: 4, redmond: 2, issaquah: 1 }, peakHour: 21 },
  { id: "tea-talk", name: "Tea Talk", kind: "Boba", where: "711 228th Ave NE, Sammamish",
    lat: 47.6166, lng: -122.0357, price: "$", from: 7, range: "$7–10", categories: ["boba", "under12", "study"],
    transit: [{ route: "269", walkMin: 2, stop: "228th Ave NE" }],
    openingHours: "Mo-Th 11:00-20:30; Fr-Su 11:00-21:00", busyWindow: "3:15–5:15 PM",
    vibe: "Brown sugar boba and homework tables.", soundtrack: ["Lo-fi", "K-pop"],
    base: { eastlake: 11, redmond: 4, tesla: 3, bellevue: 1, interlake: 2 }, peakHour: 16 },
  { id: "mercurys", name: "Mercury's Coffee", kind: "Coffee", where: "22631 NE Inglewood Hill Rd, Sammamish",
    lat: 47.6188, lng: -122.0372, price: "$", from: 4, range: "$4–9", categories: ["under12", "study", "boba"],
    transit: [{ route: "269", walkMin: 3, stop: "Inglewood Hill Rd" }],
    openingHours: "Mo-Fr 05:30-19:00; Sa-Su 06:00-19:00", busyWindow: "7:30–8:30 AM & 2:50–4:30 PM",
    vibe: "Quick coffee close to school.", soundtrack: ["Jazz", "Lo-fi"], base: { eastlake: 6, redmond: 2, tesla: 2 }, peakHour: 15 },
  { id: "sammamish-library", name: "Sammamish Library", kind: "Library & study", where: "825 228th Ave SE, Sammamish",
    lat: 47.6016, lng: -122.0347, price: "Free", from: 0, range: "Free", categories: ["study", "under12"],
    transit: [{ route: "269", walkMin: 4, stop: "228th Ave" }],
    openingHours: "Mo-Th 10:00-20:00; Fr 10:00-18:00; Sa 10:00-17:00; Su 12:00-17:00", busyWindow: "3:20–6:00 PM",
    vibe: "Quiet study rooms, fast Wi-Fi, zero spend.", soundtrack: ["Lo-fi", "Ambient"],
    base: { eastlake: 8, skyline: 6, tesla: 4 }, peakHour: 16 },
  { id: "mod-sammamish", name: "MOD Pizza Sammamish", kind: "Fast food", where: "3068 Issaquah-Pine Lake Rd SE, Sammamish",
    lat: 47.5844, lng: -122.0252, price: "$", from: 10, range: "$10–14", categories: ["under12", "postgame", "latenight"],
    transit: [{ route: "269", walkMin: 6, stop: "Issaquah-Pine Lake Rd" }],
    openingHours: "Mo-Su 10:30-22:00", busyWindow: "11:20–11:55 AM & 6:00–8:30 PM",
    vibe: "Build-your-own pies near Skyline.", soundtrack: ["Pop", "Indie"],
    base: { skyline: 11, eastlake: 4, issaquah: 3 }, peakHour: 18 },
  { id: "beaver-lake", name: "Beaver Lake Park", kind: "Park", where: "2526 244th Ave SE, Sammamish",
    lat: 47.5867, lng: -122.0117, price: "Free", from: 0, range: "Free", categories: ["outdoor", "under12"],
    transit: [], openingHours: "sunrise-sunset", busyWindow: "3:30–6:00 PM",
    vibe: "Lodge lawn, trails, and quiet lakefront.", soundtrack: ["Acoustic", "Golden hour"],
    base: { skyline: 5, eastlake: 3 }, peakHour: 17 },
  { id: "safeway-pine-lake", name: "Pine Lake Village Deli", kind: "Quick eats", where: "2904 228th Ave SE, Sammamish",
    lat: 47.5848, lng: -122.0355, price: "$", from: 4, range: "$4–11", categories: ["under12"],
    transit: [{ route: "269", walkMin: 3, stop: "SE 28th St" }],
    openingHours: "Mo-Su 06:00-23:00", busyWindow: "11:20–11:50 AM & 2:55–3:45 PM",
    vibe: "Quick lunch sandwiches and snacks by Skyline.", soundtrack: ["Pop"],
    base: { skyline: 9, eastlake: 2 }, peakHour: 15 },

  // Issaquah
  { id: "highlands", name: "Issaquah Highlands", kind: "Shops & movies", where: "NE Park Dr, Issaquah",
    lat: 47.5434, lng: -122.015, price: "$$", from: 10, range: "$10–30", categories: ["postgame", "latenight"],
    transit: [{ route: "269", walkMin: 6, stop: "Highlands Park & Ride" }, { route: "556", walkMin: 6, stop: "Highlands Park & Ride" }],
    openingHours: "Mo-Su 10:00-23:00", busyWindow: "7:00–10:30 PM",
    vibe: "Walkable strip with food and a theater.", soundtrack: ["Hype", "2010s throwbacks"],
    base: { eastlake: 9, skyline: 15, issaquah: 11, newport: 2, redmond: 1 }, peakHour: 20 },
  { id: "ladro-issaquah", name: "Caffe Ladro Issaquah", kind: "Coffee", where: "1085 NE Park Dr, Issaquah",
    lat: 47.5439, lng: -122.0168, price: "$", from: 5, range: "$5–9", categories: ["study", "boba", "under12"],
    transit: [{ route: "269", walkMin: 5, stop: "Highlands Park & Ride" }, { route: "556", walkMin: 5, stop: "Highlands Park & Ride" }],
    openingHours: "Mo-Fr 06:00-18:00; Sa-Su 06:30-18:00", busyWindow: "3:00–5:00 PM",
    vibe: "Warm tables and reliable espresso in the Highlands.", soundtrack: ["Jazz", "Lo-fi"],
    base: { skyline: 6, issaquah: 5, eastlake: 2 }, peakHour: 16 },
  { id: "zeeks-issaquah", name: "Zeeks Pizza Issaquah", kind: "Pizza", where: "2525 NE Park Dr, Issaquah",
    lat: 47.5427, lng: -122.0088, price: "$$", from: 12, range: "$12–28", categories: ["postgame", "latenight"],
    transit: [{ route: "269", walkMin: 8, stop: "Highlands Park & Ride" }],
    openingHours: "Mo-Th 11:00-21:00; Fr-Sa 11:00-22:00; Su 11:00-21:00", busyWindow: "7:00–9:30 PM",
    vibe: "Post-game Highlands hangout with big booths.", soundtrack: ["Hype", "Rock"],
    base: { skyline: 8, issaquah: 9 }, peakHour: 20 },
  { id: "ben-jerrys-highlands", name: "Ben & Jerry's Highlands", kind: "Ice cream", where: "1034 NE Park Dr, Issaquah",
    lat: 47.5432, lng: -122.0177, price: "$", from: 6, range: "$6–10", categories: ["under12", "latenight"],
    transit: [{ route: "269", walkMin: 5, stop: "Highlands Park & Ride" }],
    openingHours: "Mo-Th 12:00-21:00; Fr-Sa 12:00-22:00; Su 12:00-21:00", busyWindow: "7:30–9:30 PM",
    vibe: "Scoops before or after the movie.", soundtrack: ["Pop"],
    base: { skyline: 6, issaquah: 6, eastlake: 3 }, peakHour: 20 },
  { id: "gilman-village", name: "Gilman Village", kind: "Shops & cafes", where: "317 NW Gilman Blvd, Issaquah",
    lat: 47.5349, lng: -122.0414, price: "$", from: 5, range: "$5–20", categories: ["study", "under12", "outdoor"],
    transit: [{ route: "556", walkMin: 4, stop: "Gilman Blvd" }],
    openingHours: "Mo-Sa 10:00-19:00; Su 11:00-18:00", busyWindow: "3:00–5:30 PM",
    vibe: "Boardwalk shops, bakeries, and shaded benches.", soundtrack: ["Indie", "Acoustic"],
    base: { issaquah: 8, gibsonek: 6, liberty: 3 }, peakHour: 16 },
  { id: "issaquah-coffee", name: "Issaquah Coffee Company", kind: "Coffee", where: "317 NW Gilman Blvd, Issaquah",
    lat: 47.5351, lng: -122.0411, price: "$", from: 4, range: "$4–9", categories: ["study", "boba", "under12"],
    transit: [{ route: "556", walkMin: 4, stop: "Gilman Blvd" }],
    openingHours: "Mo-Fr 06:30-17:00; Sa-Su 07:00-17:00", busyWindow: "2:45–4:30 PM",
    vibe: "Cozy local roaster right in Gilman Village.", soundtrack: ["Lo-fi", "Acoustic"],
    base: { issaquah: 7, gibsonek: 5, liberty: 2 }, peakHour: 15 },
  { id: "sharetea-issaquah", name: "Sharetea Issaquah", kind: "Boba", where: "1460 NW Gilman Blvd, Issaquah",
    lat: 47.5416, lng: -122.0584, price: "$", from: 6, range: "$6–9", categories: ["boba", "under12", "study"],
    transit: [{ route: "556", walkMin: 5, stop: "NW Gilman Blvd" }],
    openingHours: "Mo-Su 11:30-21:30", busyWindow: "3:15–5:30 PM",
    vibe: "Classic milk teas near Issaquah Commons.", soundtrack: ["K-pop", "Lo-fi"],
    base: { issaquah: 9, liberty: 4, gibsonek: 3, skyline: 3 }, peakHour: 16 },
  { id: "lake-sammamish-park", name: "Lake Sammamish State Park", kind: "Park", where: "2000 NW Sammamish Rd, Issaquah",
    lat: 47.5594, lng: -122.0631, price: "Free", from: 0, range: "Free", categories: ["outdoor", "under12"],
    transit: [], openingHours: "sunrise-sunset", busyWindow: "4:00–7:00 PM",
    vibe: "Sunset beach, volleyball courts, and lake views.", soundtrack: ["Golden hour", "Surf rock"],
    base: { issaquah: 7, skyline: 5, eastlake: 5, gibsonek: 3 }, peakHour: 18 },
  { id: "issaquah-library", name: "Issaquah Library", kind: "Library & study", where: "10 W Sunset Way, Issaquah",
    lat: 47.5303, lng: -122.0355, price: "Free", from: 0, range: "Free", categories: ["study", "under12"],
    transit: [{ route: "556", walkMin: 5, stop: "Sunset Way" }],
    openingHours: "Mo-Th 10:00-20:00; Fr 10:00-18:00; Sa 10:00-17:00; Su 12:00-17:00", busyWindow: "3:10–5:30 PM",
    vibe: "Walkable from IHS & Gibson Ek for after-school study.", soundtrack: ["Lo-fi"],
    base: { issaquah: 8, gibsonek: 6 }, peakHour: 16 },
  { id: "yum-e-yogurt", name: "Yum-E Yogurt", kind: "Ice cream", where: "1490 NW Gilman Blvd, Issaquah",
    lat: 47.5419, lng: -122.0591, price: "$", from: 5, range: "$5–10", categories: ["under12", "postgame"],
    transit: [{ route: "556", walkMin: 5, stop: "NW Gilman Blvd" }],
    openingHours: "Mo-Su 12:00-21:30", busyWindow: "3:30–5:30 PM & 8:00–9:15 PM",
    vibe: "Self-serve froyo after practice or games.", soundtrack: ["Pop"],
    base: { issaquah: 6, liberty: 3, skyline: 2 }, peakHour: 19 },

  // Redmond
  { id: "redmond-town-center", name: "Redmond Town Center", kind: "Mall", where: "7525 166th Ave NE, Redmond",
    lat: 47.6716, lng: -122.1186, price: "$$", from: 8, range: "$8–28", categories: ["postgame", "latenight", "outdoor"],
    transit: [{ route: "269", walkMin: 4, stop: "Bear Creek Pkwy" }],
    openingHours: "Mo-Sa 10:00-21:00; Su 11:00-19:00", busyWindow: "3:30–6:30 PM",
    vibe: "Open-air plaza with bookstores, boba, and food.", soundtrack: ["Indie", "Pop"],
    base: { redmond: 14, tesla: 5, eastlake: 3, interlake: 3 }, peakHour: 17 },
  { id: "molly-moons-redmond", name: "Molly Moon's Redmond", kind: "Ice cream", where: "7525 166th Ave NE, Redmond",
    lat: 47.6711, lng: -122.1191, price: "$", from: 6, range: "$6–10", categories: ["under12", "postgame", "latenight"],
    transit: [{ route: "269", walkMin: 4, stop: "Bear Creek Pkwy" }],
    openingHours: "Mo-Su 12:00-22:00", busyWindow: "7:30–9:30 PM",
    vibe: "Waffle cones on the Redmond Town Center plaza.", soundtrack: ["Indie sunset", "Pop"],
    base: { redmond: 10, tesla: 4, lwhs: 3 }, peakHour: 20 },
  { id: "soulfood-coffee", name: "SoulFood CoffeeHouse", kind: "Coffee", where: "15748 Redmond Way, Redmond",
    lat: 47.6754, lng: -122.1301, price: "$", from: 5, range: "$5–10", categories: ["study", "boba", "under12"],
    transit: [], openingHours: "Mo-Su 07:00-19:00", busyWindow: "3:00–5:30 PM",
    vibe: "Cozy indie tables, local art, and solid Wi-Fi.", soundtrack: ["Acoustic", "Jazz"],
    base: { redmond: 8, lwhs: 4, tesla: 3 }, peakHour: 16 },
  { id: "victors-coffee", name: "Victor's Celtic Coffee", kind: "Coffee", where: "7993 Gilman St, Redmond",
    lat: 47.6744, lng: -122.1268, price: "$", from: 4, range: "$4–9", categories: ["study", "boba", "under12"],
    transit: [], openingHours: "Mo-Fr 06:30-17:00; Sa-Su 07:30-17:00", busyWindow: "2:45–4:30 PM",
    vibe: "Quiet downtown Redmond spot for homework.", soundtrack: ["Lo-fi", "Folk"],
    base: { redmond: 6, tesla: 3, ics: 2 }, peakHour: 15 },
  { id: "tipsy-cow-redmond", name: "Tipsy Cow Burger Bar", kind: "Restaurant", where: "16345 Cleveland St, Redmond",
    lat: 47.6733, lng: -122.1219, price: "$$", from: 12, range: "$12–22", categories: ["postgame", "latenight"],
    transit: [{ route: "269", walkMin: 5, stop: "Redmond Way" }],
    openingHours: "Mo-Su 11:30-21:00", busyWindow: "6:00–8:30 PM",
    vibe: "Burgers and shakes after games on Cleveland St.", soundtrack: ["Rock", "Hype"],
    base: { redmond: 7, lwhs: 3, tesla: 2 }, peakHour: 19 },
  { id: "sharetea-redmond", name: "Sharetea Redmond", kind: "Boba", where: "16580 Cleveland St, Redmond",
    lat: 47.6732, lng: -122.1191, price: "$", from: 6, range: "$6–9", categories: ["boba", "under12", "study"],
    transit: [{ route: "269", walkMin: 4, stop: "Redmond Way" }],
    openingHours: "Mo-Su 11:30-21:30", busyWindow: "3:15–5:30 PM",
    vibe: "Quick boba stop right off Redmond Town Center.", soundtrack: ["K-pop", "Lo-fi"],
    base: { redmond: 11, tesla: 6, lwhs: 3 }, peakHour: 16 },
  { id: "marymoor-park", name: "Marymoor Park", kind: "Park", where: "6046 W Lake Sammamish Pkwy NE, Redmond",
    lat: 47.6626, lng: -122.1167, price: "Free", from: 0, range: "Free", categories: ["outdoor", "under12", "postgame"],
    transit: [{ route: "269", walkMin: 7, stop: "Marymoor" }],
    openingHours: "sunrise-sunset", busyWindow: "4:00–7:00 PM",
    vibe: "Fields, climbing rock, and wide open sunset lawns.", soundtrack: ["Golden hour", "Indie"],
    base: { redmond: 9, tesla: 4, eastlake: 3, interlake: 3 }, peakHour: 17 },
  { id: "idylwood-park", name: "Idylwood Beach Park", kind: "Park", where: "3650 W Lake Sammamish Pkwy NE, Redmond",
    lat: 47.6438, lng: -122.1003, price: "Free", from: 0, range: "Free", categories: ["outdoor", "under12"],
    transit: [], openingHours: "sunrise-sunset", busyWindow: "4:30–7:00 PM",
    vibe: "Lake Sammamish dock and grassy lawn.", soundtrack: ["Surf rock", "Golden hour"],
    base: { redmond: 5, tesla: 4, interlake: 3 }, peakHour: 18 },
  { id: "redmond-library", name: "Redmond Library", kind: "Library & study", where: "15990 NE 85th St, Redmond",
    lat: 47.6788, lng: -122.1266, price: "Free", from: 0, range: "Free", categories: ["study", "under12"],
    transit: [], openingHours: "Mo-Th 10:00-20:00; Fr 10:00-18:00; Sa 10:00-17:00; Su 12:00-17:00", busyWindow: "3:15–6:00 PM",
    vibe: "Quiet study floors and group rooms near RHS.", soundtrack: ["Lo-fi"],
    base: { redmond: 9, tesla: 3, ics: 2 }, peakHour: 16 },
  { id: "brick-and-mortar", name: "Brick & Mortar Books", kind: "Bookstore", where: "7430 164th Ave NE, Redmond",
    lat: 47.6708, lng: -122.1211, price: "$$", from: 8, range: "$8–24", categories: ["study", "under12"],
    transit: [{ route: "269", walkMin: 4, stop: "Bear Creek Pkwy" }],
    openingHours: "Mo-Sa 10:00-20:00; Su 11:00-18:00", busyWindow: "3:30–5:30 PM",
    vibe: "Independent Eastside bookstore right at RTC.", soundtrack: ["Jazz", "Ambient"],
    base: { redmond: 5, tesla: 3 }, peakHour: 16 },

  // Kirkland
  { id: "marina-park", name: "Marina Park", kind: "Park", where: "25 Lakeshore Plaza, Kirkland",
    lat: 47.6754, lng: -122.2088, price: "Free", from: 0, range: "Free", categories: ["outdoor", "under12", "postgame"],
    transit: [], openingHours: "sunrise-sunset", busyWindow: "4:30–7:30 PM",
    vibe: "Lake Washington dock, pavilion, and golden hour views.", soundtrack: ["Golden hour", "Indie sunset"],
    base: { lwhs: 12, juanita: 6, ics: 5, emerson: 4 }, peakHour: 18 },
  { id: "juanita-beach", name: "Juanita Beach Park", kind: "Park", where: "9703 NE Juanita Dr, Kirkland",
    lat: 47.7042, lng: -122.2121, price: "Free", from: 0, range: "Free", categories: ["outdoor", "under12"],
    transit: [], openingHours: "sunrise-sunset", busyWindow: "3:30–6:30 PM",
    vibe: "Pier, boardwalk, and beach lawns near Juanita High.", soundtrack: ["Surf rock", "Golden hour"],
    base: { juanita: 13, lwhs: 4, inglemoor: 3, bothell: 2 }, peakHour: 17 },
  { id: "ladro-kirkland", name: "Caffe Ladro Kirkland", kind: "Coffee", where: "108 Lake St S, Kirkland",
    lat: 47.675, lng: -122.2059, price: "$", from: 5, range: "$5–9", categories: ["study", "boba", "under12"],
    transit: [], openingHours: "Mo-Fr 06:00-18:00; Sa-Su 06:30-18:00", busyWindow: "3:00–5:00 PM",
    vibe: "Steps from Marina Park with great study seating.", soundtrack: ["Jazz", "Lo-fi"],
    base: { lwhs: 7, ics: 5, juanita: 3 }, peakHour: 16 },
  { id: "urban-coffee-kirkland", name: "Urban Coffee Lounge", kind: "Coffee", where: "11805 NE 116th St, Kirkland",
    lat: 47.7037, lng: -122.1823, price: "$", from: 5, range: "$5–10", categories: ["study", "boba", "under12"],
    transit: [], openingHours: "Mo-Fr 06:30-17:00; Sa-Su 07:00-17:00", busyWindow: "11:15–11:45 AM & 2:50–4:30 PM",
    vibe: "Walkable hangout near Juanita and Totem Lake.", soundtrack: ["Lo-fi", "Indie"],
    base: { juanita: 9, lwhs: 3 }, peakHour: 15 },
  { id: "sirena-gelato", name: "Sirena Gelato", kind: "Ice cream", where: "114 Kirkland Ave, Kirkland",
    lat: 47.6761, lng: -122.2063, price: "$", from: 6, range: "$6–10", categories: ["under12", "latenight", "postgame"],
    transit: [], openingHours: "Mo-Su 12:00-22:00", busyWindow: "7:00–9:30 PM",
    vibe: "Gelato cones before walking out to the Marina pier.", soundtrack: ["Pop", "Indie"],
    base: { lwhs: 8, juanita: 4, ics: 3 }, peakHour: 20 },
  { id: "kirkland-urban", name: "Kirkland Urban", kind: "Mall", where: "400 Urban Plaza, Kirkland",
    lat: 47.6776, lng: -122.2016, price: "$$", from: 8, range: "$8–24", categories: ["postgame", "study", "under12"],
    transit: [], openingHours: "Mo-Su 08:00-22:00", busyWindow: "3:15–6:00 PM",
    vibe: "Outdoor steps, QFC deli, coffee, and boba right by LWHS.", soundtrack: ["Pop", "Lo-fi"],
    base: { lwhs: 11, ics: 4, emerson: 4 }, peakHour: 16 },
  { id: "zoka-kirkland", name: "Zoka Coffee Kirkland", kind: "Coffee", where: "129 Central Way, Kirkland",
    lat: 47.6769, lng: -122.2055, price: "$", from: 5, range: "$5–10", categories: ["study", "boba", "under12"],
    transit: [], openingHours: "Mo-Su 06:30-18:00", busyWindow: "3:00–5:00 PM",
    vibe: "Big wood tables and reliable outlets for group study.", soundtrack: ["Lo-fi", "Jazz"],
    base: { lwhs: 8, ics: 4, juanita: 3 }, peakHour: 16 },
  { id: "kirkland-library", name: "Kirkland Library", kind: "Library & study", where: "308 Kirkland Ave, Kirkland",
    lat: 47.6762, lng: -122.2025, price: "Free", from: 0, range: "Free", categories: ["study", "under12"],
    transit: [], openingHours: "Mo-Th 10:00-20:00; Fr 10:00-18:00; Sa 10:00-17:00; Su 12:00-17:00", busyWindow: "3:15–5:45 PM",
    vibe: "Quiet study space downtown near Kirkland Urban.", soundtrack: ["Lo-fi"],
    base: { lwhs: 7, ics: 4, emerson: 3 }, peakHour: 16 },
  { id: "pagliacci-kirkland", name: "Pagliacci Pizza Totem Lake", kind: "Pizza", where: "11400 NE 124th St, Kirkland",
    lat: 47.7107, lng: -122.1883, price: "$", from: 5, range: "$5–16", categories: ["under12", "postgame", "latenight"],
    transit: [], openingHours: "Mo-Th 11:00-21:00; Fr-Sa 11:00-22:00; Su 11:00-21:00", busyWindow: "5:30–8:30 PM",
    vibe: "Slices right up the road from Juanita High.", soundtrack: ["Classic rock"],
    base: { juanita: 9, bothell: 4, inglemoor: 3 }, peakHour: 19 },
  { id: "crossroads-bellevue", name: "Crossroads Bellevue", kind: "Mall", where: "15600 NE 8th St, Bellevue",
    lat: 47.6177, lng: -122.1325, price: "$", from: 6, range: "$6–18", categories: ["study", "under12", "postgame", "latenight"],
    transit: [], openingHours: "Mo-Sa 10:00-21:00; Su 11:00-19:00", busyWindow: "3:30–7:00 PM",
    vibe: "Global food court, giant chess, and study tables.", soundtrack: ["Hype", "Lo-fi"],
    base: { interlake: 13, sammamish: 9, bellevue: 6, newport: 5, intl: 5 }, peakHour: 17 },
];

export const SAMPLE_FRIENDS: { name: string; school: SchoolId; spotId: string }[] = [
  { name: "Maya", school: "eastlake", spotId: "tea-talk" },
  { name: "Jordan", school: "eastlake", spotId: "zeeks" },
  { name: "Priya", school: "skyline", spotId: "highlands" },
  { name: "Leo", school: "redmond", spotId: "redmond-town-center" },
];

export const SAMPLE_SCOUTS: { username: string; school: SchoolId; points: number; checkins: number; reports: number }[] = [
  { username: "boba_cartographer", school: "eastlake", points: 220, checkins: 18, reports: 13 },
  { username: "ridgeline", school: "skyline", points: 190, checkins: 15, reports: 13 },
  { username: "route269", school: "tesla", points: 164, checkins: 13, reports: 11 },
  { username: "latesliceclub", school: "issaquah", points: 121, checkins: 10, reports: 7 },
  { username: "mustang_maps", school: "redmond", points: 96, checkins: 8, reports: 5 },
];

export function miles(a: [number, number], b: [number, number]) {
  const r = Math.PI / 180;
  const h = Math.sin(((b[0] - a[0]) * r) / 2) ** 2 +
    Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((b[1] - a[1]) * r) / 2) ** 2;
  return 7917.5 * Math.asin(Math.sqrt(h));
}

export const metersApart = (a: [number, number], b: [number, number]) => miles(a, b) * 1609.344;

export const walkableFromEastlake = (s: Spot) => miles(EASTLAKE_HS, [s.lat, s.lng]) <= 0.8;
export const onTransit = (s: Spot, f: TransitId) => (f === "walk" ? walkableFromEastlake(s) : s.transit.some((t) => t.route === f));
export const transitLink = (route: string) =>
  route === "556" ? "https://www.soundtransit.org/ride-with-us/routes-schedules" : "https://kingcounty.gov/en/dept/metro/routes-and-service/schedules-and-maps";

export function peakHourLabel(peakHour: number) {
  if (peakHour === 0 || peakHour === 24) return "12:00 AM";
  if (peakHour === 12) return "12:00 PM";
  return peakHour > 12 ? `${peakHour - 12}:00 PM` : `${peakHour}:00 AM`;
}

export function typicalBusyLabel(s: Spot) {
  return s.busyWindow ?? `around ${peakHourLabel(s.peakHour)}`;
}

export type LunchTier = "fits" | "tight" | "after";
export type LunchEstimate = {
  tier: LunchTier;
  totalMin: number;
  travelMin: number;
  prepMin: number;
  mode: "walk" | "drive";
  label: string;
  detail: string;
};

/** Estimate round-trip travel + prep/wait from the student's school for a 30-minute lunch break. */
export function lunchDash(
  s: Spot,
  schoolId: SchoolId,
  waitHint?: "none" | "short" | "long" | null,
): LunchEstimate {
  const hs = schoolOf(schoolId);
  const straightMiles = miles([hs.lat, hs.lng], [s.lat, s.lng]);
  const roadMiles = straightMiles * 1.28;
  const prepMin = waitHint === "long" ? 14 : waitHint === "short" ? 8 : waitHint === "none" ? 4
    : s.price === "Free" || s.kind.includes("Park") || s.kind.includes("Library") ? 2
    : s.kind === "Restaurant" ? 15
    : s.kind === "Pizza" || s.kind === "Mall" ? 8
    : 6;
  const walkTravel = Math.round(roadMiles * 40); // ~3 mph round-trip (20 min/mi each way)
  const driveTravel = Math.round(roadMiles * 6 + 3); // ~20 mph suburban round-trip + 3m parking/exit
  const walkTotal = walkTravel + prepMin;
  const driveTotal = driveTravel + prepMin;
  const useWalk = straightMiles <= 0.45 || walkTotal <= 24;
  const mode: "walk" | "drive" = useWalk ? "walk" : "drive";
  const travelMin = useWalk ? walkTravel : driveTravel;
  const totalMin = useWalk ? walkTotal : driveTotal;

  if (totalMin <= 25) {
    return { tier: "fits", totalMin, travelMin, prepMin, mode, label: `Fits 30m Lunch (~${totalMin}m total)`, detail: `${travelMin}m ${mode} round-trip + ~${prepMin}m prep` };
  }
  if (totalMin <= 30) {
    return { tier: "tight", totalMin, travelMin, prepMin, mode, label: `Tight for Lunch (~${totalMin}m)`, detail: `${travelMin}m ${mode} round-trip + ~${prepMin}m prep` };
  }
  return { tier: "after", totalMin, travelMin, prepMin, mode, label: "After-School Only", detail: `~${totalMin}m round-trip + prep exceeds 30m lunch` };
}
