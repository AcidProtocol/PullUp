// Small OSM opening_hours reader for the common Eastside tags (24/7, weekday ranges, overnight).
// Full spec is huge; unknown or seasonal strings return null so the UI can say "Hours unknown".

const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;

function pacificParts(d: Date) {
  const p = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles", weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23",
  }).formatToParts(d);
  const weekday = p.find((x) => x.type === "weekday")!.value; // Sun, Mon, ...
  const map: Record<string, (typeof DAYS)[number]> = { Sun: "Su", Mon: "Mo", Tue: "Tu", Wed: "We", Thu: "Th", Fri: "Fr", Sat: "Sa" };
  return { day: map[weekday] ?? "Mo", minutes: Number(p.find((x) => x.type === "hour")!.value) * 60 + Number(p.find((x) => x.type === "minute")!.value) };
}

function expandDays(token: string): string[] {
  const t = token.replace(/\s/g, "");
  if (!t) return [...DAYS];
  const out: string[] = [];
  for (const part of t.split(",")) {
    const [a, b] = part.split("-") as [string, string | undefined];
    if (!DAYS.includes(a as (typeof DAYS)[number])) continue;
    if (!b) { out.push(a); continue; }
    if (!DAYS.includes(b as (typeof DAYS)[number])) continue;
    let i = DAYS.indexOf(a as (typeof DAYS)[number]);
    const end = DAYS.indexOf(b as (typeof DAYS)[number]);
    out.push(DAYS[i]);
    while (i !== end) { i = (i + 1) % 7; out.push(DAYS[i]); }
  }
  return out;
}

function minutes(hhmm: string): number | null {
  const m = hhmm.trim().toLowerCase();
  if (m === "sunrise" || m === "dawn") return 6 * 60;
  if (m === "sunset" || m === "dusk") return 20 * 60;
  const k = m.match(/^(\d{1,2}):(\d{2})$/);
  if (!k) return null;
  const h = Number(k[1]), min = Number(k[2]);
  if (h > 24 || min > 59) return null;
  return Math.min(h, 24) * 60 + min;
}

function inRange(now: number, from: string, to: string): boolean {
  const a = minutes(from), b = minutes(to);
  if (a === null || b === null) return false;
  if (a === b) return true;
  if (b < a) return now >= a || now < b; // overnight
  return now >= a && now < b;
}

const TIME_TOKEN = "(?:sunrise|sunset|dawn|dusk|\\d{1,2}:\\d{2})";
const TIME_RANGE = `${TIME_TOKEN}\\s*-\\s*${TIME_TOKEN}`;
const TIMES_RE = new RegExp(`(${TIME_RANGE})(?:\\s*,\\s*(${TIME_RANGE}))*`, "i");

/** true open, false closed, null if we cannot tell. */
export function isOpenNow(spec: string | undefined | null, at = new Date()): boolean | null {
  if (!spec) return null;
  const raw = spec.trim();
  if (!raw) return null;
  if (/^24\/7$/i.test(raw)) return true;

  const { day, minutes: now } = pacificParts(at);
  let parsedAny = false;
  let applied: boolean | undefined;
  const rules = raw.replace(/,\s*(?=(?:Mo|Tu|We|Th|Fr|Sa|Su)\b)/gi, ";").split(";").map((r) => r.trim()).filter(Boolean);
  if (!rules.length) return null;

  for (const rule of rules) {
    const lower = rule.toLowerCase();
    if (/^(ph|sh|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/.test(lower)) continue;
    if (/^".*"$/.test(rule)) continue;

    const off = /\boff\b/i.test(rule);
    const dayPart = rule.match(/((?:Mo|Tu|We|Th|Fr|Sa|Su)(?:\s*[-,]\s*(?:Mo|Tu|We|Th|Fr|Sa|Su))*)/i);
    const times = off ? null : rule.match(TIMES_RE);
    if (!off && !times) continue;

    parsedAny = true;
    const days = dayPart ? expandDays(dayPart[1]) : [...DAYS];
    if (!days.includes(day)) continue;

    if (off) { applied = false; continue; }

    const ranges = times![0].split(",").map((x) => x.split("-").map((s) => s.trim()));
    applied = ranges.some(([a, b]) => a && b && inRange(now, a, b));
  }

  if (!parsedAny) return null;
  if (applied === undefined) return false;
  return applied;
}

export function hoursLabel(open: boolean | null) {
  if (open === true) return "Open Now";
  if (open === false) return "Closed";
  return "Hours unknown";
}
