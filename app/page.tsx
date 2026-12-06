"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CategoryBar from "@/components/CategoryBar";
import ForYouView from "@/components/ForYouView";
import LeaderboardView from "@/components/LeaderboardView";
import Onboarding, { needsOnboarding } from "@/components/Onboarding";
import SpotDrawer from "@/components/SpotDrawer";
import ThemeStudio from "@/components/ThemeStudio";
import { HoursBadge, Icon, LunchBadge, Sparkline, TransitBadges, TurfPill } from "@/components/ui";
import { count, emptyLive, inCategory, pulse, rank, topWait, velocity, type VibeReactionId } from "@/lib/intel";
import { fuzzyScore } from "@/lib/places";
import { clock, feet, fetchRoute, guidance, metersBetween, type LngLat, type Mode, type Route } from "@/lib/route";
import {
  EASTLAKE_HS,
  SCHOOLS,
  SPOTS,
  TRANSIT_FILTERS,
  lunchDash,
  onTransit,
  schoolName,
  typicalBusyLabel,
  walkableFromEastlake,
  type CategoryId,
  type District,
  type SchoolFilter,
  type Spot,
  type TransitId,
} from "@/lib/spots";
import { demo, getStore, spotOwner, type Snapshot, type Store } from "@/lib/supabase";
import {
  applyThemeTokens,
  loadSavedTheme,
  resolveThemeTokens,
  saveThemeConfig,
  type SavedThemeConfig,
} from "@/lib/theme";

const PullUpMap3D = dynamic(() => import("@/components/PullUpMap3D"), {
  ssr: false,
  loading: () => <div className="map map-loading">Loading map…</div>,
});

type Tab = "explore" | "foryou" | "leaderboard";
const SCHOOL_START: LngLat = [EASTLAKE_HS[1], EASTLAKE_HS[0]];
const DISTRICTS: District[] = ["LWSD", "Issaquah", "Bellevue", "Northshore"];

export default function Home() {
  const store = useRef<Store | null>(null);
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [catalog, setCatalog] = useState<Spot[]>(SPOTS);
  const [remoteHits, setRemoteHits] = useState<Spot[]>([]);
  const [offline, setOffline] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [themeConfig, setThemeConfig] = useState<SavedThemeConfig>({ kind: "preset", presetId: "evergreen" });
  const [themeStudioOpen, setThemeStudioOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("explore");
  const [view, setView] = useState<"map" | "list">("map");
  const [school, setSchool] = useState<SchoolFilter>("all");
  const [category, setCategory] = useState<CategoryId>("trending");
  const [transit, setTransit] = useState<TransitId | null>(null);
  const [lunchOnly, setLunchOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [me, setMe] = useState<LngLat | null>(null);
  const [nav, setNav] = useState<{ route: Route; spotId: string; gps: boolean; step: number } | null>(null);
  const [routing, setRouting] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyFeedback, setVerifyFeedback] = useState<string | null>(null);
  const [skipOnboard, setSkipOnboard] = useState(false);
  const [onboardReason, setOnboardReason] = useState<string | null>(null);
  const lastReroute = useRef(0);
  const request = useRef(0);
  const deep = useRef<string | null>(null);

  /* Data: first load, 60 s heartbeat, realtime, manual refresh */
  const refresh = useCallback(async () => {
    const s = (store.current ??= getStore());
    try {
      setSnap(await s.snapshot());
      setOffline(null);
    } catch (e) {
      setOffline(e instanceof Error ? e.message : "Can't reach the server");
      if (s.mode === "live")
        setSnap((prev) => {
          if (prev) return prev;
          store.current = demo;
          demo.snapshot().then(setSnap);
          return prev;
        });
    }
  }, []);
  useEffect(() => {
    refresh();
    const beat = setInterval(refresh, 60000);
    const off = getStore().subscribe(refresh);
    const wake = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", wake);
    return () => {
      clearInterval(beat);
      off();
      document.removeEventListener("visibilitychange", wake);
    };
  }, [refresh]);

  useEffect(() => {
    deep.current = new URLSearchParams(window.location.search).get("spot");
    fetch("/api/places", { signal: AbortSignal.timeout(20000) })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.places) && d.places.length) setCatalog(d.places);
      })
      .catch(() => { });
  }, []);
  useEffect(() => {
    const id = deep.current;
    if (!id || !catalog.some((s) => s.id === id)) return;
    setSelectedId(id);
    setTab("explore");
    setView("map");
    deep.current = null;
  }, [catalog]);

  useEffect(() => {
    const q = search.trim();
    if (q.length < 3) {
      setRemoteHits([]);
      return;
    }
    const ac = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/places?q=${encodeURIComponent(q)}`, { signal: ac.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (Array.isArray(d?.places)) setRemoteHits(d.places);
        })
        .catch(() => { });
    }, 220);
    return () => {
      clearTimeout(t);
      ac.abort();
    };
  }, [search]);

  const act = useCallback(
    async (fn: (s: Store) => Promise<void>, done?: string): Promise<boolean> => {
      try {
        await fn(store.current ?? getStore());
        await refresh();
        if (done) setToast(done);
        return true;
      } catch (e) {
        setToast(e instanceof Error ? e.message : "That didn't save. Try again.");
        return false;
      }
    },
    [refresh]
  );
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  /* Theme & Studio */
  useEffect(() => {
    const loaded = loadSavedTheme();
    setThemeConfig(loaded);
    applyThemeTokens(loaded);
  }, []);

  const updateTheme = useCallback((next: SavedThemeConfig) => {
    setThemeConfig(next);
    applyThemeTokens(next);
    saveThemeConfig(next);
  }, []);

  const themeTokens = useMemo(() => resolveThemeTokens(themeConfig), [themeConfig]);

  /* Location: only while Ghost Mode is off, or while following a GPS route the user started */
  const ghost = snap?.profile.ghost ?? true;
  const watching = (!!snap && !ghost) || !!nav?.gps;
  useEffect(() => {
    if (!watching || !navigator.geolocation) return;
    const id = navigator.geolocation.watchPosition(
      (p) => setMe([p.coords.longitude, p.coords.latitude]),
      () => { },
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [watching]);
  useEffect(() => {
    if (!watching) setMe(null);
  }, [watching]);

  /* Navigation */
  const locate = () =>
    new Promise<LngLat | null>((res) => {
      if (!navigator.geolocation) return res(null);
      navigator.geolocation.getCurrentPosition(
        (p) => res([p.coords.longitude, p.coords.latitude]),
        () => res(null),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
      );
    });
  const startRoute = async (spotId: string, mode: Mode) => {
    const s = allSpots.find((x) => x.id === spotId)!;
    const id = ++request.current;
    setRouting(true);
    setRouteError(null);
    try {
      let from = await locate();
      const gps = !!from && metersBetween(from, SCHOOL_START) < 40000;
      if (!gps) from = SCHOOL_START;
      const route = await fetchRoute(mode, from!, [s.lng, s.lat], AbortSignal.timeout(10000));
      if (id !== request.current) return;
      if (gps) setMe(from);
      setNav({ route, spotId, gps, step: Math.min(1, route.steps.length - 1) });
      setSelectedId(null);
      setTab("explore");
      setView("map");
    } catch (e) {
      if (id === request.current)
        setRouteError(
          e instanceof Error && e.name === "Error"
            ? e.message
            : "Couldn't get a route. Check your connection and try again."
        );
    } finally {
      if (id === request.current) setRouting(false);
    }
  };
  const endRoute = () => {
    request.current++;
    setNav(null);
  };
  const guide = nav?.gps && me ? guidance(nav.route, me) : null;
  useEffect(() => {
    if (!nav || !me || !guide || guide.off < 70 || Date.now() - lastReroute.current < 20000) return;
    lastReroute.current = Date.now();
    const s = allSpots.find((x) => x.id === nav.spotId)!,
      id = request.current;
    if (!s) return;
    fetchRoute(nav.route.mode, me, [s.lng, s.lat])
      .then((route) => id === request.current && setNav((n) => n && { ...n, route }))
      .catch(() => { });
  }, [me]); // eslint-disable-line react-hooks/exhaustive-deps

  const allSpots = useMemo(() => {
    if (!remoteHits.length) return catalog;
    const seen = new Set(catalog.map((s) => s.id));
    return [...catalog, ...remoteHits.filter((r) => !seen.has(r.id))];
  }, [catalog, remoteHits]);

  const liveSnap = useMemo(() => {
    if (!snap) return null;
    const live = { ...snap.live };
    for (const s of allSpots) if (!live[s.id]) live[s.id] = emptyLive();
    return { ...snap, live };
  }, [snap, allSpots]);

  const activeSchool = school === "all" ? (liveSnap?.profile.school ?? "eastlake") : school;

  const visible = useMemo(() => {
    if (!liveSnap) return [];
    const q = search.trim();
    const list = allSpots.filter(
      (s) =>
        (q.length >= 3 || inCategory(s, category)) &&
        (!transit || onTransit(s, transit)) &&
        (!lunchOnly || lunchDash(s, activeSchool, topWait(liveSnap.live, s.id)).tier !== "after") &&
        (!q || fuzzyScore(s, q) > 0)
    );
    if (q) {
      return [...list].sort(
        (a, b) => fuzzyScore(b, q) - fuzzyScore(a, q) || count(liveSnap.live, b.id, school) - count(liveSnap.live, a.id, school)
      );
    }
    return rank(list, liveSnap.live, school);
  }, [liveSnap, allSpots, category, transit, lunchOnly, activeSchool, search, school]);

  const counts = useMemo(
    () => Object.fromEntries(allSpots.map((s) => [s.id, liveSnap ? count(liveSnap.live, s.id, school) : 0])),
    [liveSnap, allSpots, school]
  );
  const owners = useMemo(
    () => Object.fromEntries(allSpots.map((s) => [s.id, liveSnap ? spotOwner(liveSnap.turf, s.id) : null])),
    [liveSnap, allSpots]
  );
  const friends = useMemo(
    () => (liveSnap?.friends ?? []).filter((f) => school === "all" || f.school === school),
    [liveSnap, school]
  );
  const selected = allSpots.find((s) => s.id === selectedId) ?? null;
  const mapSpots = useMemo(() => {
    if (!selected || visible.some((s) => s.id === selected.id)) return visible;
    return [...visible, selected];
  }, [visible, selected]);

  const open = useCallback(
    (id: string) => {
      setRouteError(null);
      setVerifyFeedback(null);
      setSelectedId(id);
      if (search.trim()) setView("map");
    },
    [search]
  );
  const close = useCallback(() => {
    request.current++;
    setRouting(false);
    setVerifying(false);
    setVerifyFeedback(null);
    setSelectedId(null);
  }, []);
  const filtered = category !== "trending" || !!transit || lunchOnly || !!search.trim();
  const clear = () => {
    setCategory("trending");
    setTransit(null);
    setLunchOnly(false);
    setSearch("");
  };
  const total = visible.reduce((n, s) => n + counts[s.id], 0);

  const requireProfile = (reason: string) => {
    if (liveSnap && needsOnboarding(liveSnap.profile.username)) {
      setOnboardReason(reason);
      setSkipOnboard(false);
      return false;
    }
    return true;
  };

  const handleHeadingThere = async (spotId: string) => {
    if (!requireProfile("Set your name & school to RSVP or Pull Up.")) return;
    const leaving = liveSnap?.going === spotId;
    await act((s) => s.checkIn(leaving ? null : spotId), leaving ? "Move ended" : "Marked as Heading There (no points)");
  };

  const handleVerifyHere = async (spot: Spot) => {
    if (!requireProfile("Set your name & school to verify & earn +10 pts.")) return;
    setVerifying(true);
    setVerifyFeedback(null);
    try {
      const pos = await locate();
      if (!pos) {
        const msg = "Turn on location access so we can verify you're within 650 ft of this spot.";
        setVerifyFeedback(msg);
        setToast(msg);
        return;
      }
      setMe(pos);
      await (store.current ?? getStore()).verifyCheckIn(spot, [pos[1], pos[0]]);
      await refresh();
      setToast("GPS Verified! +10 pts & Turf Wars");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not verify location.";
      setVerifyFeedback(msg);
      setToast(msg);
    } finally {
      setVerifying(false);
    }
  };

  const handleReactVibe = async (spotId: string, reaction: VibeReactionId) => {
    if (!requireProfile("Set your name & school to post a vibe reaction.")) return;
    await act((s) => s.reactVibe(spotId, reaction), "Vibe updated");
  };

  const handleDropSquad = async (spotId: string, msg: string): Promise<boolean> => {
    if (!requireProfile("Set your name & school to drop a Squad beacon.")) return false;
    return act((s) => s.dropSquad(spotId, msg), "Beacon up for 2 hours");
  };

  const shareMove = async (spot: Spot) => {
    const url = `${window.location.origin}/?spot=${encodeURIComponent(spot.id)}`;
    const note = `Pull up at ${spot.name} — ${spot.kind}. ${spot.where}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "PullUp", text: note, url });
        setToast("Move shared");
        return;
      }
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(`${note}\n${url}`);
      setToast("Invite copied");
    } catch {
      setToast("Couldn't copy — share the link from the address bar.");
    }
  };

  const stepIndex = guide ? guide.index : nav?.step ?? 0;
  const navStep = nav?.route.steps[stepIndex];
  const navPoint: LngLat | null = nav ? (nav.gps ? me : nav.step > 1 ? navStep!.at : null) : null;
  const showOnboarding = !!liveSnap && needsOnboarding(liveSnap.profile.username) && !skipOnboard;

  return (
    <main className="app" data-view={view} data-tab={tab} data-nav={!!nav}>
      <header className="header">
        <h1 className="wordmark serif">
          PullUp<span>.</span>
        </h1>
        <div className="header-actions">
          <select
            className="pill"
            value={school}
            onChange={(e) => setSchool(e.target.value as SchoolFilter)}
            aria-label="School filter"
          >
            <option value="all">All Eastside</option>
            {DISTRICTS.map((d) => (
              <optgroup key={d} label={d}>
                {SCHOOLS.filter((s) => s.district === d).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.short}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <button
            className="pill icon"
            onClick={() => setThemeStudioOpen(true)}
            aria-label="Open Theme & Customization Studio"
            title="Theme Studio"
          >
            <Icon d="M12 3a9 9 0 0 0 0 18c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c2.76 0 5-2.24 5-5 0-4.42-4.03-8-9-8Zm-5.5 9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm3-4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm3 4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z" />
          </button>
          <button
            className="pill ghost"
            role="switch"
            aria-checked={ghost}
            disabled={!liveSnap}
            onClick={() => act((s) => s.saveProfile({ ghost: !ghost }), ghost ? "Ghost Mode off" : "Ghost Mode on")}
          >
            Ghost
            <span className="switch" aria-hidden="true">
              <i />
            </span>
          </button>
        </div>
      </header>

      <section className="mapwrap" aria-label="Map">
        {liveSnap && (
          <PullUpMap3D
            tokens={themeTokens}
            spots={mapSpots}
            counts={counts}
            owners={owners}
            selectedId={selectedId}
            friends={friends}
            squads={liveSnap.squads}
            me={me ?? SCHOOL_START}
            ghost={ghost}
            route={nav?.route ?? null}
            navPoint={navPoint}
            onSelect={open}
          />
        )}
        {nav && navStep && (
          <div className="navbanner" role="region" aria-label="Turn-by-turn navigation">
            <div className="nav-main">
              <b className="num">
                {guide?.arrived
                  ? "Here"
                  : feet(guide ? guide.toNext : nav.route.steps[Math.max(0, stepIndex - 1)].meters)}
              </b>
              <p aria-live="polite">{guide?.arrived ? "You've arrived" : navStep.text}</p>
            </div>
            <div className="nav-foot">
              <span>
                ETA <span className="num">{clock(guide ? guide.seconds : nav.route.seconds)}</span>
              </span>
              <span className="num">{Math.max(1, Math.round((guide ? guide.seconds : nav.route.seconds) / 60))} min</span>
              <span className="num">{feet(guide ? guide.remaining : nav.route.meters)}</span>
              <button onClick={endRoute}>End Route</button>
            </div>
            {!nav.gps && (
              <div className="nav-preview">
                <span>Preview from Eastlake HS (no nearby location)</span>
                <button
                  aria-label="Previous step"
                  disabled={nav.step <= 1}
                  onClick={() => setNav({ ...nav, step: nav.step - 1 })}
                >
                  ‹
                </button>
                <button
                  aria-label="Next step"
                  disabled={nav.step >= nav.route.steps.length - 1}
                  onClick={() => setNav({ ...nav, step: nav.step + 1 })}
                >
                  ›
                </button>
              </div>
            )}
          </div>
        )}
        {filtered && !nav && (
          <button className="pill clear-map" onClick={clear}>
            {visible.length} of {allSpots.length} spots. Clear filters
          </button>
        )}
      </section>

      <aside className="panel">
        {!liveSnap ? (
          <p className="empty">Loading the Eastside…</p>
        ) : tab === "explore" ? (
          <div className="view">
            <h2 className="serif title">
              <span className="num">{total}</span> pulling up
            </h2>
            <form className="searchbar" onSubmit={(e) => e.preventDefault()}>
              <Icon d="M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16Zm10-1-4.35-4.35" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search any Eastside store, cafe, grocery…"
                aria-label="Search Eastside spots"
              />
              {search && (
                <button type="button" className="link" onClick={() => setSearch("")} aria-label="Clear search">
                  Clear
                </button>
              )}
            </form>
            <CategoryBar snap={liveSnap} school={school} spots={allSpots} value={category} onChange={setCategory} />
            <div className="scroller" role="group" aria-label="Lunch and transit filters">
              <button className="chip lunch-chip" aria-pressed={lunchOnly} onClick={() => setLunchOnly(!lunchOnly)}>
                30m Lunch ({schoolName(activeSchool)})
              </button>
              {TRANSIT_FILTERS.map((t) => (
                <button
                  key={t.id}
                  className="chip transit"
                  aria-pressed={transit === t.id}
                  onClick={() => setTransit(transit === t.id ? null : t.id)}
                >
                  <Icon
                    size={13}
                    d="M6 17V6a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v11H6Zm0-6h12M8 20v-3M16 20v-3"
                  />
                  {t.label}
                </button>
              ))}
            </div>
            {visible.map((s) => {
              const v = velocity(liveSnap.live, s.id, school),
                n = count(liveSnap.live, s.id, school);
              const owner = owners[s.id];
              return (
                <button key={s.id} className="card venue" onClick={() => open(s.id)}>
                  <span className="venue-top">
                    <strong className="serif">{s.name}</strong>
                    <span className="num count-tag">{n}</span>
                  </span>
                  <span className="meta">
                    <span>{s.kind}</span>
                    <span className="num">{s.range}</span>
                    <HoursBadge spot={s} />
                    <LunchBadge spot={s} schoolId={activeSchool} live={liveSnap.live} />
                    <TurfPill owner={owner} />
                  </span>
                  <span className="meta">
                    {v !== 0 ? (
                      <span>
                        <span className="num">{v > 0 ? `+${v}` : v}</span> this hour
                      </span>
                    ) : (
                      <span>
                        {pulse(s, liveSnap.live, school).energy} · Picks up {typicalBusyLabel(s)}
                      </span>
                    )}
                    {liveSnap.going === s.id && (
                      <span className="you">{liveSnap.goingVerified ? "GPS Verified ✓" : "Heading There"}</span>
                    )}
                  </span>
                  <TransitBadges spot={s} walkable={walkableFromEastlake(s)} />
                  <Sparkline spot={s} />
                </button>
              );
            })}
            {visible.length === 0 && (
              <div className="empty">
                <p>No spots match these filters.</p>
                <button className="secondary" onClick={clear}>
                  Clear filters
                </button>
              </div>
            )}
            <p className="fine">
              Places come from OpenStreetMap plus our curated Eastside list.{" "}
              {liveSnap.mode === "demo"
                ? "Crowds, friends and prices are sample data."
                : "Prices are unconfirmed samples."}
            </p>
          </div>
        ) : tab === "foryou" ? (
          <ForYouView
            snap={liveSnap}
            school={school}
            category={category}
            spots={allSpots}
            onCategory={setCategory}
            onOpen={open}
          />
        ) : (
          <LeaderboardView
            snap={liveSnap}
            school={school}
            spots={allSpots}
            themeConfig={themeConfig}
            onOpenThemeStudio={() => setThemeStudioOpen(true)}
            onOpen={open}
            act={act}
          />
        )}
      </aside>

      {liveSnap && !nav && <LivePill snap={liveSnap} offline={offline} onRefresh={refresh} />}

      {tab === "explore" && !nav && (
        <div className="viewtoggle" role="group" aria-label="View">
          {(["map", "list"] as const).map((v) => (
            <button
              key={v}
              aria-pressed={view === v}
              onClick={() => {
                setView(v);
                close();
              }}
            >
              {v === "map" ? "Map" : "List"}
            </button>
          ))}
        </div>
      )}

      <nav className="dock" aria-label="Main">
        {(
          [
            [
              "explore",
              "Explore",
              "M12 21s-7-5.6-7-11a7 7 0 0 1 14 0c0 5.4-7 11-7 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
            ],
            [
              "foryou",
              "For You",
              "M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3Z",
            ],
            ["leaderboard", "Leaderboard", "M5 20v-7M12 20V4M19 20v-11"],
          ] as const
        ).map(([id, label, d]) => (
          <button
            key={id}
            aria-current={tab === id ? "page" : undefined}
            onClick={() => {
              setTab(id);
              close();
            }}
          >
            <Icon d={d} size={19} />
            {label}
          </button>
        ))}
      </nav>

      {selected && liveSnap && (
        <SpotDrawer
          key={selected.id}
          spot={selected}
          snap={liveSnap}
          school={school}
          routing={routing}
          routeError={routeError}
          verifying={verifying}
          verifyFeedback={verifyFeedback}
          onClose={close}
          onRoute={(m) => startRoute(selected.id, m)}
          onHeadingThere={() => handleHeadingThere(selected.id)}
          onVerify={() => handleVerifyHere(selected)}
          onReact={(rx) => handleReactVibe(selected.id, rx)}
          onDropSquad={(msg) => handleDropSquad(selected.id, msg)}
          act={act}
          onShare={() => shareMove(selected)}
        />
      )}
      <ThemeStudio
        open={themeStudioOpen}
        config={themeConfig}
        onChange={updateTheme}
        onClose={() => setThemeStudioOpen(false)}
      />
      {showOnboarding && (
        <Onboarding
          school={liveSnap.profile.school}
          reason={onboardReason}
          act={act}
          onSkip={() => {
            setSkipOnboard(true);
            setOnboardReason(null);
          }}
        />
      )}
      {toast && (
        <p className="toast" role="status">
          {toast}
        </p>
      )}
    </main>
  );
}

function LivePill({ snap, offline, onRefresh }: { snap: Snapshot; offline: string | null; onRefresh: () => void }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const age = Math.max(0, Math.round((Date.now() - snap.at) / 1000));
  return (
    <button className="livepill" onClick={onRefresh} title={offline ?? undefined} aria-label="Refresh now">
      <i className={offline ? "off" : ""} />
      {offline ? "Offline" : snap.mode === "live" ? "Live" : "Demo"} • Updated <span className="num">{age}s</span> ago
      <Icon size={13} d="M20 11a8 8 0 1 0-2 6.5M20 4v7h-7" />
    </button>
  );
}