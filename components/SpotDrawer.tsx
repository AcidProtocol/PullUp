"use client";
import { useEffect, useRef, useState } from "react";
import { Icon, Sparkline, TransitBadges } from "./ui";
import { count, localTime, pulse, velocity, type LiveMap, type Noise, type Wait } from "@/lib/intel";
import { schoolName, transitLink, walkableFromEastlake, type SchoolFilter, type Spot } from "@/lib/spots";
import type { Snapshot, Store } from "@/lib/supabase";
import type { Mode } from "@/lib/route";

type Props = {
  spot: Spot; snap: Snapshot; school: SchoolFilter; routing: boolean; routeError: string | null;
  onClose: () => void; onRoute: (mode: Mode) => void; act: (fn: (s: Store) => Promise<void>, done?: string) => void;
};

export default function SpotDrawer({ spot, snap, school, routing, routeError, onClose, onRoute, act }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const start = useRef<number | null>(null);
  const [drag, setDrag] = useState(0);
  const [mode, setMode] = useState<Mode>("walk");
  const [wait, setWait] = useState<Wait>("none");
  const [noise, setNoise] = useState<Noise>("buzzing");
  const [linger, setLinger] = useState(true);
  const [message, setMessage] = useState("");
  const live: LiveMap = snap.live;
  const n = count(live, spot.id, school), v = velocity(live, spot.id, school), p = pulse(spot, live, school);
  const going = snap.going === spot.id;
  const squads = snap.squads.filter((q) => q.spotId === spot.id);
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
        <div><h3 className="serif">{spot.name}</h3><p className="meta">{spot.kind}<span className="num">{spot.range}</span></p></div>
        <button className="round" onClick={onClose} aria-label="Close"><Icon d="M6 6l12 12M18 6 6 18" /></button>
      </div>

      <div className="live-row">
        <b className="big num" key={n}>{n}</b>
        <p><strong>{schoolName(school)} students here</strong>
          <span className="meta"><span className="num">{v > 0 ? `+${v}` : v}</span> in the last hour</span></p>
        <Sparkline spot={spot} />
      </div>

      <section className="card">
        <h4>Vibe &amp; crowd pulse</h4>
        <p>{p.summary} {p.linger}.</p>
        <p className="fine">{p.basis}{snap.mode === "demo" ? " (sample)" : ""}</p>
      </section>

      {spot.deal && (
        <section className="card deal"><p className="deal-top">Live Deal<small>Sample, unconfirmed</small></p><strong>{spot.deal.title}</strong><p className="fine">{spot.deal.detail}</p></section>
      )}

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
          <h4>How is it right now?</h4>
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
          <button className="secondary" onClick={() => { act((s) => s.dropSquad(spot.id, message), "Beacon up for 2 hours"); setMessage(""); }}>Drop</button>
        </div>
        <p className="fine">A 2-hour beacon only your friends can see.</p>
      </section>

      <p className="vibe">{spot.vibe}</p>
      <p className="aux"><Icon d="M9 18V6l10-2v12M9 18a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0Zm10-2a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0Z" />Spot soundtrack: {spot.soundtrack.join(", ")}</p>
      <p className="fine">{spot.where}</p>

      <div className="cta">
        <button className={`primary ${going ? "going" : ""}`} aria-pressed={going} onClick={() => act((s) => s.checkIn(going ? null : spot.id))}>
          {going ? "You're pulling up. Tap to cancel" : "Pull Up Here"}
        </button>
        <p className="fine">{snap.profile.ghost ? "Ghost Mode: you're counted, but friends don't see you." : "Friends can see you here for 2 hours."}</p>
      </div>
    </div>
  );
}
