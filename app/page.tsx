"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CategoryBar from "@/components/CategoryBar";
import ForYouView from "@/components/ForYouView";
import LeaderboardView from "@/components/LeaderboardView";
import SpotDrawer from "@/components/SpotDrawer";
import { Icon, Sparkline, TransitBadges } from "@/components/ui";
import type { Theme } from "@/components/PullUpMap3D";
import { count, inCategory, pulse, rank, velocity } from "@/lib/intel";
import { clock, feet, fetchRoute, guidance, metersBetween, type LngLat, type Mode, type Route } from "@/lib/route";
import { EASTLAKE_HS, SCHOOLS, SPOTS, TRANSIT_FILTERS, onTransit, walkableFromEastlake, type CategoryId, type SchoolFilter, type TransitId } from "@/lib/spots";
import { demo, getStore, type Snapshot, type Store } from "@/lib/supabase";

const PullUpMap3D = dynamic(() => import("@/components/PullUpMap3D"), { ssr: false, loading: () => <div className="map map-loading">Loading map…</div> });

type Tab = "explore" | "foryou" | "leaderboard";
const SCHOOL_START: LngLat = [EASTLAKE_HS[1], EASTLAKE_HS[0]];

export default function Home() {
  const store = useRef<Store | null>(null);
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [offline, setOffline] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [theme, setTheme] = useState<Theme>("day");
  const [tab, setTab] = useState<Tab>("explore");
  const [view, setView] = useState<"map" | "list">("map");
  const [school, setSchool] = useState<SchoolFilter>("all");
  const [category, setCategory] = useState<CategoryId>("trending");
  const [transit, setTransit] = useState<TransitId | null>(null);
  const [dealsOnly, setDealsOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [me, setMe] = useState<LngLat | null>(null);
  const [nav, setNav] = useState<{ route: Route; spotId: string; gps: boolean; step: number } | null>(null);
  const [routing, setRouting] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const lastReroute = useRef(0);
  const request = useRef(0);

  /* Data: first load, 60 s heartbeat, realtime, manual refresh */
  const refresh = useCallback(async () => {
    const s = (store.current ??= getStore());
    try { setSnap(await s.snapshot()); setOffline(null); }
    catch (e) {
      setOffline(e instanceof Error ? e.message : "Can't reach the server");
      // First load failed: fall back to sample state so the app still opens.
      if (s.mode === "live") setSnap((prev) => { if (prev) return prev; store.current = demo; demo.snapshot().then(setSnap); return prev; });
    }
  }, []);
  useEffect(() => {
    refresh();
    const beat = setInterval(refresh, 60000);
    const off = getStore().subscribe(refresh);
    const wake = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", wake);
    return () => { clearInterval(beat); off(); document.removeEventListener("visibilitychange", wake); };
  }, [refresh]);

  const act = useCallback(async (fn: (s: Store) => Promise<void>, done?: string) => {
    try { await fn(store.current ?? getStore()); await refresh(); if (done) setToast(done); }
    catch (e) { setToast(e instanceof Error ? e.message : "That didn't save. Try again."); }
  }, [refresh]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3500); return () => clearTimeout(t); }, [toast]);

  /* Theme */
  useEffect(() => { setTheme(document.documentElement.dataset.theme === "evening" ? "evening" : "day"); }, []);
  const flipTheme = () => {
    const next: Theme = theme === "day" ? "evening" : "day";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", next === "day" ? "#FAF9F6" : "#0C241B"));
    try { localStorage.setItem("pullup.theme", next); } catch {}
  };

  /* Location: only while Ghost Mode is off, or while following a GPS route the user started */
  const ghost = snap?.profile.ghost ?? true;
  const watching = (!!snap && !ghost) || !!nav?.gps;
  useEffect(() => {
    if (!watching || !navigator.geolocation) return;
    const id = navigator.geolocation.watchPosition((p) => setMe([p.coords.longitude, p.coords.latitude]), () => {}, { enableHighAccuracy: true, maximumAge: 5000 });
    return () => navigator.geolocation.clearWatch(id);
  }, [watching]);
  useEffect(() => { if (!watching) setMe(null); }, [watching]);

  /* Navigation */
  const locate = () => new Promise<LngLat | null>((res) => {
    if (!navigator.geolocation) return res(null);
    navigator.geolocation.getCurrentPosition((p) => res([p.coords.longitude, p.coords.latitude]), () => res(null), { timeout: 8000, maximumAge: 15000 });
  });
  const startRoute = async (spotId: string, mode: Mode) => {
    const s = SPOTS.find((x) => x.id === spotId)!;
    const id = ++request.current;
    setRouting(true); setRouteError(null);
    try {
      let from = await locate();
      // Far from the Eastside (or no permission): preview from Eastlake instead.
      const gps = !!from && metersBetween(from, SCHOOL_START) < 40000;
      if (!gps) from = SCHOOL_START;
      const route = await fetchRoute(mode, from!, [s.lng, s.lat], AbortSignal.timeout(10000));
      if (id !== request.current) return;
      if (gps) setMe(from);
      setNav({ route, spotId, gps, step: Math.min(1, route.steps.length - 1) });
      setSelectedId(null); setTab("explore"); setView("map");
    } catch (e) {
      if (id === request.current) setRouteError(e instanceof Error && e.name === "Error" ? e.message : "Couldn't get a route. Check your connection and try again.");
    } finally { if (id === request.current) setRouting(false); }
  };
  const endRoute = () => { request.current++; setNav(null); };
  const guide = nav?.gps && me ? guidance(nav.route, me) : null;
  useEffect(() => { // reroute when well off the line, at most every 20 s
    if (!nav || !me || !guide || guide.off < 70 || Date.now() - lastReroute.current < 20000) return;
    lastReroute.current = Date.now();
    const s = SPOTS.find((x) => x.id === nav.spotId)!, id = request.current;
    fetchRoute(nav.route.mode, me, [s.lng, s.lat]).then((route) => id === request.current && setNav((n) => n && { ...n, route })).catch(() => {});
  }, [me]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Derived */
  const visible = useMemo(() => {
    if (!snap) return [];
    const list = SPOTS.filter((s) => inCategory(s, category) && (!transit || onTransit(s, transit)) && (!dealsOnly || s.deal));
    return rank(list, snap.live, school);
  }, [snap, category, transit, dealsOnly, school]);
  const counts = useMemo(() => Object.fromEntries(SPOTS.map((s) => [s.id, snap ? count(snap.live, s.id, school) : 0])), [snap, school]);
  const friends = useMemo(() => (snap?.friends ?? []).filter((f) => school === "all" || f.school === school), [snap, school]);
  const selected = SPOTS.find((s) => s.id === selectedId) ?? null;
  const open = useCallback((id: string) => { setRouteError(null); setSelectedId(id); }, []);
  const close = useCallback(() => { request.current++; setRouting(false); setSelectedId(null); }, []);
  const filtered = category !== "trending" || !!transit || dealsOnly;
  const clear = () => { setCategory("trending"); setTransit(null); setDealsOnly(false); };
  const total = visible.reduce((n, s) => n + counts[s.id], 0);

  const stepIndex = guide ? guide.index : nav?.step ?? 0;
  const navStep = nav?.route.steps[stepIndex];
  const navPoint: LngLat | null = nav ? (nav.gps ? me : nav.step > 1 ? navStep!.at : null) : null;

  return (
    <main className="app" data-view={view} data-tab={tab} data-nav={!!nav}>
      <header className="header">
        <h1 className="wordmark serif">PullUp<span>.</span></h1>
        <div className="header-actions">
          <select className="pill" value={school} onChange={(e) => setSchool(e.target.value as SchoolFilter)} aria-label="School filter">
            <option value="all">All Eastside</option>
            {SCHOOLS.map((s) => <option key={s.id} value={s.id}>{s.short}</option>)}
          </select>
          <button className="pill icon" onClick={flipTheme} aria-label={theme === "day" ? "Switch to Evening mode" : "Switch to Day mode"}>
            <Icon d={theme === "day" ? "M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z" : "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19"} />
          </button>
          <button className="pill ghost" role="switch" aria-checked={ghost} disabled={!snap} onClick={() => act((s) => s.saveProfile({ ghost: !ghost }), ghost ? "Ghost Mode off" : "Ghost Mode on")}>
            Ghost<span className="switch" aria-hidden="true"><i /></span>
          </button>
        </div>
      </header>

      <section className="mapwrap" aria-label="Map">
        {snap && <PullUpMap3D theme={theme} spots={visible} counts={counts} selectedId={selectedId} friends={friends} squads={snap.squads}
          me={me ?? SCHOOL_START} ghost={ghost} route={nav?.route ?? null} navPoint={navPoint} onSelect={open} />}
        {nav && navStep && (
          <div className="navbanner" role="region" aria-label="Turn-by-turn navigation">
            <div className="nav-main">
              <b className="num">{guide?.arrived ? "Here" : feet(guide ? guide.toNext : nav.route.steps[Math.max(0, stepIndex - 1)].meters)}</b>
              <p aria-live="polite">{guide?.arrived ? "You've arrived" : navStep.text}</p>
            </div>
            <div className="nav-foot">
              <span>ETA <span className="num">{clock(guide ? guide.seconds : nav.route.seconds)}</span></span>
              <span className="num">{Math.max(1, Math.round((guide ? guide.seconds : nav.route.seconds) / 60))} min</span>
              <span className="num">{feet(guide ? guide.remaining : nav.route.meters)}</span>
              <button onClick={endRoute}>End Route</button>
            </div>
            {!nav.gps && (
              <div className="nav-preview"><span>Preview from Eastlake HS (no nearby location)</span>
                <button aria-label="Previous step" disabled={nav.step <= 1} onClick={() => setNav({ ...nav, step: nav.step - 1 })}>‹</button>
                <button aria-label="Next step" disabled={nav.step >= nav.route.steps.length - 1} onClick={() => setNav({ ...nav, step: nav.step + 1 })}>›</button>
              </div>
            )}
          </div>
        )}
        {filtered && !nav && <button className="pill clear-map" onClick={clear}>{visible.length} of {SPOTS.length} spots. Clear filters</button>}
      </section>

      <aside className="panel">
        {!snap ? <p className="empty">Loading the Eastside…</p> : tab === "explore" ? (
          <div className="view">
            <h2 className="serif title"><span className="num">{total}</span> pulling up</h2>
            <CategoryBar snap={snap} school={school} value={category} onChange={setCategory} />
            <div className="scroller" role="group" aria-label="Transit and deals">
              {TRANSIT_FILTERS.map((t) => <button key={t.id} className="chip transit" aria-pressed={transit === t.id} onClick={() => setTransit(transit === t.id ? null : t.id)}><Icon size={13} d="M6 17V6a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v11H6Zm0-6h12M8 20v-3M16 20v-3" />{t.label}</button>)}
              <button className="chip" aria-pressed={dealsOnly} onClick={() => setDealsOnly(!dealsOnly)}>Live Deals</button>
            </div>
            {visible.map((s) => { const v = velocity(snap.live, s.id, school); return (
              <button key={s.id} className={`card venue ${s.deal ? "foil" : ""}`} onClick={() => open(s.id)}>
                <span className="venue-top"><strong className="serif">{s.name}</strong><span className="num count-tag">{counts[s.id]}</span></span>
                <span className="meta">{s.kind}<span className="num">{s.range}</span><span><span className="num">{v > 0 ? `+${v}` : v}</span> this hour</span></span>
                <span className="meta">{pulse(s, snap.live, school).energy}{s.deal && <span className="deal-text">{s.deal.title}</span>}{snap.going === s.id && <span className="you">You&apos;re pulling up</span>}</span>
                <TransitBadges spot={s} walkable={walkableFromEastlake(s)} />
                <Sparkline spot={s} />
              </button>
            ); })}
            {visible.length === 0 && <div className="empty"><p>No spots match these filters.</p><button className="secondary" onClick={clear}>Clear filters</button></div>}
            <p className="fine">Places are real. {snap.mode === "demo" ? "Crowds, friends, deals and prices are sample data." : "Deals and prices are unconfirmed samples."}</p>
          </div>
        ) : tab === "foryou" ? (
          <ForYouView snap={snap} school={school} category={category} onCategory={setCategory} onOpen={open} />
        ) : (
          <LeaderboardView snap={snap} school={school} onOpen={open} act={act} />
        )}
      </aside>

      {snap && !nav && <LivePill snap={snap} offline={offline} onRefresh={refresh} />}

      {tab === "explore" && !nav && (
        <div className="viewtoggle" role="group" aria-label="View">
          {(["map", "list"] as const).map((v) => <button key={v} aria-pressed={view === v} onClick={() => { setView(v); close(); }}>{v === "map" ? "Map" : "List"}</button>)}
        </div>
      )}

      <nav className="dock" aria-label="Main">
        {([
          ["explore", "Explore", "M12 21s-7-5.6-7-11a7 7 0 0 1 14 0c0 5.4-7 11-7 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"],
          ["foryou", "For You", "M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3Z"],
          ["leaderboard", "Leaderboard", "M5 20v-7M12 20V4M19 20v-11"],
        ] as const).map(([id, label, d]) => <button key={id} aria-current={tab === id ? "page" : undefined} onClick={() => { setTab(id); close(); }}><Icon d={d} size={19} />{label}</button>)}
      </nav>

      {selected && snap && <SpotDrawer key={selected.id} spot={selected} snap={snap} school={school} routing={routing} routeError={routeError}
        onClose={close} onRoute={(m) => startRoute(selected.id, m)} act={act} />}
      {toast && <p className="toast" role="status">{toast}</p>}
    </main>
  );
}

function LivePill({ snap, offline, onRefresh }: { snap: Snapshot; offline: string | null; onRefresh: () => void }) {
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, []);
  const age = Math.max(0, Math.round((Date.now() - snap.at) / 1000));
  return (
    <button className="livepill" onClick={onRefresh} title={offline ?? undefined} aria-label="Refresh now">
      <i className={offline ? "off" : ""} />{offline ? "Offline" : snap.mode === "live" ? "Live" : "Demo"} • Updated <span className="num">{age}s</span> ago
      <Icon size={13} d="M20 11a8 8 0 1 0-2 6.5M20 4v7h-7" />
    </button>
  );
}
