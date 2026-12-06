"use client";
import { useEffect, useRef, useState } from "react";
import { HoursBadge, Icon, LunchBadge, Sparkline, TransitBadges, TurfPill } from "./ui";
import { count, localTime, pulse, VIBE_REACTIONS, velocity, type LiveMap, type Noise, type VibeReactionId, type Wait } from "@/lib/intel";
import { schoolName, transitLink, typicalBusyLabel, walkableFromEastlake, type SchoolFilter, type Spot } from "@/lib/spots";
import { spotOwner, type Snapshot, type Store } from "@/lib/supabase";
import type { Mode } from "@/lib/route";

type Props = {
  spot: Spot;
  snap: Snapshot;
  school: SchoolFilter;
  routing: boolean;
  routeError: string | null;
  verifying: boolean;
  verifyFeedback: string | null;
  onClose: () => void;
  onRoute: (mode: Mode) => void;
  onHeadingThere: () => void;
  onVerify: () => void;
  onReact: (reaction: VibeReactionId) => void;
  onDropSquad: (message: string) => Promise<boolean>;
  act: (fn: (s: Store) => Promise<void>, done?: string) => Promise<boolean>;
  onShare: () => void;
};

export default function SpotDrawer({
  spot, snap, school, routing, routeError, verifying, verifyFeedback,
  onClose, onRoute, onHeadingThere, onVerify, onReact, onDropSquad, act, onShare,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const start = useRef<number | null>(null);
  const [drag, setDrag] = useState(0);
  const [mode, setMode] = useState<Mode>("walk");
  const [wait, setWait] = useState<Wait>("none");
  const [noise, setNoise] = useState<Noise>("buzzing");
  const [linger, setLinger] = useState(true);
  const [message, setMessage] = useState("");
  const live: LiveMap = snap.live;
  const activeSchool = school === "all" ? snap.profile.school : school;
  const n = count(live, spot.id, school), v = velocity(live, spot.id, school), p = pulse(spot, live, school);
  const going = snap.going === spot.id;
  const verified = going && snap.goingVerified;
  const squads = snap.squads.filter((q) => q.spotId === spot.id);
  const owner = spotOwner(snap.turf, spot.id);
  const reactions = live[spot.id]?.reports.reactions ?? {};
  const late = localTime().hour >= 21 || localTime().hour < 4;

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus({ preventScroll: true });
    return () => prev?.focus?.({ preventScroll: true });
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  const end = () => { if (drag > 90) onClose(); setDrag(0); start.current = null; };

  return (
    <div ref={ref} className="drawer" role="dialog" aria-label={spot.name} tabIndex={-1} style={drag ? { transform: `translateY(${drag}px)`, transition: "none" } : undefined}>
      <div className="grab" onPointerDown={(e) => { start.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => start.current !== null && setDrag(Math.max(0, e.clientY - start.current))} onPointerUp={end} onPointerCancel={end}><i /></div>
      <div className="drawer-head">
        <div>
          <h3 className="serif">{spot.name}</h3>
          <p className="meta">
            <span>{spot.kind}</span>
            <span className="num">{spot.range}</span>
            <HoursBadge spot={spot} />
            <TurfPill owner={owner} />
          </p>
        </div>
        <button className="round" onClick={onClose} aria-label="Close"><Icon d="M6 6l12 12M18 6 6 18" /></button>
      </div>

      {/* Primary Pull Up / Verify Here action bar right under the header */}
      <div className="drawer-actions">
        <div className="cta-row">
          {verified ? (
            <button className="primary going" aria-pressed="true" onClick={onHeadingThere}>
              GPS Verified ✓ (+10 pts) · Leave
            </button>
          ) : (
            <>
              <button className={`secondary rsvp ${going ? "active" : ""}`} aria-pressed={going} onClick={onHeadingThere}>
                {going ? "Heading There ✓" : "Heading There"}
              </button>
              <button className="primary verify-btn" disabled={verifying} onClick={onVerify}>
                {verifying ? "Checking GPS…" : "Verify I'm Here (+10 pts)"}
              </button>
            </>
          )}
          <button className="secondary share" type="button" onClick={onShare} aria-label="Share Move">Share</button>
        </div>
        {verifyFeedback && <p className="warn" role="alert">{verifyFeedback}</p>}
        <p className="fine">
          {snap.profile.ghost ? "Ghost Mode: counted in totals, hidden from friends. " : "Friends can see your move for 2h. "}
          Heading There is a free RSVP; GPS Verify (within 650 ft) earns +10 pts &amp; Turf Wars.
        </p>
      </div>

      <div className="live-row">
        <b className="big num" key={n}>{n}</b>
        <p>
          <strong>{n > 0 ? `${schoolName(school)} students here` : `Be the first from ${schoolName(activeSchool)} to verify here`}</strong>
          <span className="meta">
            {v !== 0
              ? <><span className="num">{v > 0 ? `+${v}` : v}</span> in the last hour</>
              : <>Quiet right now · Picks up {typicalBusyLabel(spot)}</>}
          </span>
        </p>
        <Sparkline spot={spot} />
      </div>

      <LunchBadge spot={spot} schoolId={activeSchool} live={live} detailed />

      <section className="card">
        <h4>Vibe &amp; crowd pulse</h4>
        <p>{p.summary} {p.linger}.</p>
        <div className="vibe-row" role="group" aria-label="Quick vibe reactions">
          {VIBE_REACTIONS.map((rx) => {
            const c = reactions[rx.id] ?? 0;
            return (
              <button key={rx.id} type="button" className="chip tiny vibe-chip" onClick={() => onReact(rx.id)}>
                <span>{rx.emoji} {rx.label}</span>
                {c > 0 && <b className="num">{c}</b>}
              </button>
            );
          })}
        </div>
        <p className="fine">{p.basis}{snap.mode === "demo" ? " (sample)" : ""}</p>
      </section>

      <section>
        <h4>Getting there</h4>
        <TransitBadges spot={spot} walkable={walkableFromEastlake(spot)} />
        {spot.transit.length > 0 && (
          <p className={late ? "warn" : "fine"}>{late ? "Late night: check the last bus before you go. " : "Walk times are estimates. "}
            <a href={transitLink(spot.transit[0].route)} target="_blank" rel="noreferrer">Official schedule</a></p>
        )}
        <div className="seg" role="group" aria-label="Travel mode">
          {(["walk", "bike", "drive"] as const).map((m) => <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{m[0].toUpperCase() + m.slice(1)}</button>)}
        </div>
        <button className="secondary" disabled={routing} onClick={() => onRoute(mode)}>{routing ? "Finding route…" : "Directions / Route Here"}</button>
        {routeError && <p className="warn" role="alert">{routeError}</p>}
      </section>

      {going && (
        <section className="card">
          <h4>Detailed crowd report (+3 pts)</h4>
          <div className="seg" role="group" aria-label="Wait">{(["none", "short", "long"] as const).map((x) => <button key={x} aria-pressed={wait === x} onClick={() => setWait(x)}>{{ none: "No wait", short: "Short wait", long: "Long wait" }[x]}</button>)}</div>
          <div className="seg" role="group" aria-label="Noise">{(["quiet", "buzzing", "loud"] as const).map((x) => <button key={x} aria-pressed={noise === x} onClick={() => setNoise(x)}>{x[0].toUpperCase() + x.slice(1)}</button>)}</div>
          <label className="check"><input type="checkbox" checked={linger} onChange={(e) => setLinger(e.target.checked)} /> Fine to linger</label>
          <button className="secondary" onClick={() => act((s) => s.report(spot.id, { wait, noise, linger }), "Report added")}>Send report</button>
        </section>
      )}

      <section className="card">
        <h4>Squad Drop</h4>
        {squads.map((q) => (
          <p key={q.id} className="squad"><span><strong>{q.host}</strong> {q.message || "is gathering here"} <span className="meta num">{Math.max(1, Math.round((q.expiresAt - Date.now()) / 60000))} min left</span></span>
            {q.mine && <button className="link" onClick={() => act((s) => s.endSquad(q.id))}>End</button>}</p>
        ))}
        <div className="inline">
          <input value={message} maxLength={60} onChange={(e) => setMessage(e.target.value)} placeholder="Booth in the back" aria-label="Squad message" />
          <button className="secondary" onClick={async () => { if (await onDropSquad(message)) setMessage(""); }}>Drop</button>
        </div>
        <p className="fine">A 2-hour beacon only your friends can see.</p>
      </section>

      <p className="vibe">{spot.vibe}</p>
      <p className="aux"><Icon d="M9 18V6l10-2v12M9 18a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0Zm10-2a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0Z" />Spot soundtrack: {spot.soundtrack.join(", ")}</p>
      <p className="fine pb-safe">{spot.where}</p>
    </div>
  );
}
