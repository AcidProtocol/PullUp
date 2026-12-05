// One data interface, two backends: Supabase when configured, localStorage sample state otherwise.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SAMPLE_FRIENDS, SAMPLE_SCOUTS, SCHOOLS, SPOTS, type SchoolId } from "./spots";
import { emptyLive, type LiveMap, type Noise, type Report, type Wait } from "./intel";

export type Friend = { name: string; school: SchoolId; spotId: string };
export type Scout = { username: string; school: SchoolId; points: number; checkins: number; reports: number };
export type Turf = { school: SchoolId; spotId: string; visits: number };
export type Squad = { id: string; spotId: string; host: string; message: string; expiresAt: number; mine: boolean };
export type Profile = { username: string; school: SchoolId; ghost: boolean; points: number };
export type Request = { id: string; username: string };

export type Snapshot = {
  mode: "live" | "demo";
  live: LiveMap; friends: Friend[]; scouts: Scout[]; turf: Turf[]; squads: Squad[]; requests: Request[];
  profile: Profile; going: string | null; at: number;
};

export interface Store {
  mode: "live" | "demo";
  snapshot(): Promise<Snapshot>;
  checkIn(spotId: string | null): Promise<void>;
  report(spotId: string, r: Report): Promise<void>;
  saveProfile(p: Partial<Pick<Profile, "username" | "school" | "ghost">>): Promise<void>;
  dropSquad(spotId: string, message: string): Promise<void>;
  endSquad(id: string): Promise<void>;
  addFriend(username: string): Promise<void>;
  acceptFriend(id: string): Promise<void>;
  subscribe(onChange: () => void): () => void;
}

/* ---------------- Demo mode ---------------- */
type Local = { profile: Profile; going: string | null; reports: Record<string, Report & { at: number }>; squads: Squad[] };
const KEY = "pullup.v2";
const fresh = (): Local => ({ profile: { username: "you", school: "eastlake", ghost: true, points: 40 }, going: null, reports: {}, squads: [] });
let memory: Local | null = null;
function read(): Local {
  try { const v = localStorage.getItem(KEY); if (v) return { ...fresh(), ...JSON.parse(v) }; } catch {}
  return memory ?? fresh();
}
function write(patch: (l: Local) => void) {
  const l = read(); patch(l); memory = l;
  try { localStorage.setItem(KEY, JSON.stringify(l)); } catch {}
}
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967295; };

function demoSnapshot(): Snapshot {
  const l = read(), now = Date.now(), minute = Math.floor(now / 60000);
  const live: LiveMap = {};
  for (const s of SPOTS) {
    const e = emptyLive();
    for (const [school, base] of Object.entries(s.base) as [SchoolId, number][]) {
      // Smooth, deterministic drift so each heartbeat moves the numbers a little.
      const wave = (t: number) => Math.max(0, Math.round(base * (1 + 0.28 * Math.sin(t / 23 + hash(s.id + school) * 6.28))));
      e.now[school] = wave(minute); e.hourAgo[school] = wave(minute - 60);
    }
    const noise: Noise = s.categories.includes("study") ? "quiet" : s.categories.includes("postgame") ? "loud" : "buzzing";
    const wait: Wait = s.price === "Free" ? "none" : Object.values(s.base).reduce((a, b) => a + b, 0) > 20 ? "long" : "short";
    e.reports = { wait: { [wait]: 4 }, noise: { [noise]: 4 }, lingerYes: s.categories.includes("study") || s.price === "Free" ? 4 : 1, total: 4 };
    const mine = l.reports[s.id];
    if (mine && now - mine.at < 7200000) {
      e.reports.wait[mine.wait] = (e.reports.wait[mine.wait] ?? 0) + 2;
      e.reports.noise[mine.noise] = (e.reports.noise[mine.noise] ?? 0) + 2;
      e.reports.lingerYes += mine.linger ? 1 : 0; e.reports.total += 1;
    }
    if (l.going === s.id) e.now[l.profile.school] = (e.now[l.profile.school] ?? 0) + 1;
    live[s.id] = e;
  }
  const extraIds = new Set<string>([...(l.going ? [l.going] : []), ...Object.keys(l.reports)]);
  for (const id of extraIds) {
    if (live[id]) continue;
    const e = emptyLive();
    const mine = l.reports[id];
    if (mine && now - mine.at < 7200000) {
      e.reports.wait[mine.wait] = 1;
      e.reports.noise[mine.noise] = 1;
      e.reports.lingerYes = mine.linger ? 1 : 0;
      e.reports.total = 1;
    }
    if (l.going === id) e.now[l.profile.school] = 1;
    live[id] = e;
  }
  const turf: Turf[] = SPOTS.flatMap((s) => SCHOOLS.filter((k) => s.base[k.id]).map((k) => ({
    school: k.id, spotId: s.id, visits: Math.round(s.base[k.id]! * (6 + hash(k.id + s.id) * 3)) + (l.going === s.id && l.profile.school === k.id ? 1 : 0),
  })));
  const squads = l.squads.filter((q) => q.expiresAt > now);
  const scouts = [...SAMPLE_SCOUTS, { username: l.profile.username, school: l.profile.school, points: l.profile.points, checkins: l.going ? 5 : 4, reports: Object.keys(l.reports).length }];
  return { mode: "demo", live, friends: SAMPLE_FRIENDS, scouts: scouts.sort((a, b) => b.points - a.points), turf, squads, requests: [], profile: l.profile, going: l.going, at: now };
}

const demoStore: Store = {
  mode: "demo",
  snapshot: async () => demoSnapshot(),
  checkIn: async (spotId) => write((l) => { l.going = spotId; }),
  report: async (spotId, r) => write((l) => { if (!l.reports[spotId]) l.profile.points += 3; l.reports[spotId] = { ...r, at: Date.now() }; }),
  saveProfile: async (p) => write((l) => { Object.assign(l.profile, p); }),
  dropSquad: async (spotId, message) => write((l) => {
    l.squads = [{ id: String(Date.now()), spotId, host: l.profile.username, message: message.slice(0, 60), expiresAt: Date.now() + 7200000, mine: true }];
  }),
  endSquad: async (id) => write((l) => { l.squads = l.squads.filter((q) => q.id !== id); }),
  addFriend: async () => { throw new Error("Friend requests need Supabase. See README."); },
  acceptFriend: async () => {},
  subscribe: () => () => {},
};

/* ---------------- Supabase mode ---------------- */
function liveStore(db: SupabaseClient): Store {
  let session: Promise<string> | null = null;
  const uid = () => (session ??= (async () => {
    const { data } = await db.auth.getSession();
    if (data.session) return data.session.user.id;
    const res = await db.auth.signInAnonymously();
    if (res.error) throw res.error;
    return res.data.user!.id;
  })().catch((e) => { session = null; throw e; }));
  const ok = <T,>(r: { data: T; error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message); return r.data; };

  return {
    mode: "live",
    async snapshot() {
      const me = await uid();
      const [pulseRows, reportRows, friendRows, scoutRows, turfRows, squadRows, reqRows, profile, mine] = await Promise.all([
        db.rpc("spot_pulse").then(ok), db.rpc("spot_reports").then(ok), db.rpc("friends_out").then(ok),
        db.rpc("top_scouts").then(ok), db.rpc("school_turf").then(ok), db.rpc("squad_feed").then(ok),
        db.rpc("friend_requests").then(ok),
        db.from("profiles").select("username,school,ghost_mode,scout_points").eq("id", me).single().then(ok),
        db.from("checkins").select("spot_id").eq("user_id", me).gt("expires_at", new Date().toISOString()).limit(1).then(ok),
      ]);
      const live: LiveMap = Object.fromEntries(SPOTS.map((s) => [s.id, emptyLive()]));
      for (const r of pulseRows as any[]) {
        if (!live[r.spot_id]) live[r.spot_id] = emptyLive();
        live[r.spot_id].now[r.school as SchoolId] = r.now_count;
        live[r.spot_id].hourAgo[r.school as SchoolId] = r.hour_ago_count;
      }
      for (const r of reportRows as any[]) {
        if (!live[r.spot_id]) live[r.spot_id] = emptyLive();
        live[r.spot_id].reports = {
          wait: { none: r.wait_none, short: r.wait_short, long: r.wait_long },
          noise: { quiet: r.quiet, buzzing: r.buzzing, loud: r.loud }, lingerYes: r.linger_yes, total: r.total,
        };
      }
      const p = profile as any;
      return {
        mode: "live", live, at: Date.now(),
        friends: (friendRows as any[]).map((f) => ({ name: f.username, school: f.school, spotId: f.spot_id })),
        scouts: scoutRows as Scout[],
        turf: (turfRows as any[]).map((t) => ({ school: t.school, spotId: t.spot_id, visits: t.visits })),
        squads: (squadRows as any[]).map((q) => ({ id: q.id, spotId: q.spot_id, host: q.host, message: q.message, expiresAt: Date.parse(q.expires_at), mine: q.mine })),
        requests: (reqRows as any[]).map((r) => ({ id: r.id, username: r.username })),
        profile: { username: p.username, school: p.school, ghost: p.ghost_mode, points: p.scout_points },
        going: (mine as any[])[0]?.spot_id ?? null,
      };
    },
    async checkIn(spotId) {
      await uid();
      if (spotId) ok(await db.from("checkins").insert({ spot_id: spotId }));
      else ok(await db.rpc("end_checkin"));
    },
    async report(spotId, r) { await uid(); ok(await db.rpc("file_report", { p_spot: spotId, p_wait: r.wait, p_noise: r.noise, p_linger: r.linger })); },
    async saveProfile(p) {
      const me = await uid();
      const row: Record<string, unknown> = {};
      if (p.username) row.username = p.username;
      if (p.school) row.school = p.school;
      if (p.ghost !== undefined) row.ghost_mode = p.ghost;
      const res = await db.from("profiles").update(row).eq("id", me);
      if (res.error) {
        if (/duplicate|unique|23505/i.test(res.error.message)) throw new Error("That handle is already taken — try adding a number.");
        throw new Error(res.error.message);
      }
    },
    async dropSquad(spotId, message) { await uid(); ok(await db.from("squad_drops").insert({ spot_id: spotId, message: message.slice(0, 60) })); },
    async endSquad(id) { ok(await db.from("squad_drops").delete().eq("id", id)); },
    async addFriend(username) { await uid(); ok(await db.rpc("send_friend_request", { p_username: username })); },
    async acceptFriend(id) { ok(await db.from("friendships").update({ status: "accepted" }).eq("requester", id).eq("addressee", await uid())); },
    subscribe(onChange) {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const bump = () => { clearTimeout(timer); timer = setTimeout(onChange, 1500); }; // coalesce bursts
      let ch: ReturnType<SupabaseClient["channel"]> | undefined, stopped = false;
      // Join only after sign-in: row level security hides ticks from signed-out sockets.
      uid().then(() => {
        if (!stopped) ch = db.channel("pulse").on("postgres_changes", { event: "*", schema: "public", table: "spot_ticks" }, bump).subscribe();
      }).catch(() => {}); // the 60 s heartbeat still covers us
      return () => { stopped = true; clearTimeout(timer); if (ch) db.removeChannel(ch); };
    },
  };
}

let cached: Store | null = null;
export function getStore(): Store {
  if (cached) return cached;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  try { cached = url && key ? liveStore(createClient(url, key)) : demoStore; }
  catch { cached = demoStore; } // malformed URL: stay usable
  return cached;
}
export const demo = demoStore;
