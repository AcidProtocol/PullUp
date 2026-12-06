"use client";
import { hoursLabel, isOpenNow } from "@/lib/hours";
import { forecast, localTime, topWait, type LiveMap } from "@/lib/intel";
import { lunchDash, schoolName, type SchoolId, type Spot } from "@/lib/spots";

export function HoursBadge({ spot }: { spot: Spot }) {
  const open = isOpenNow(spot.openingHours);
  return <span className={`hours ${open === true ? "open" : open === false ? "shut" : "unk"}`}>{hoursLabel(open)}</span>;
}

export function LunchBadge({ spot, schoolId, live, detailed = false }: { spot: Spot; schoolId: SchoolId; live: LiveMap; detailed?: boolean }) {
  const dash = lunchDash(spot, schoolId, topWait(live, spot.id));
  return (
    <span className={`lunch ${dash.tier}`} title={dash.detail}>
      {dash.label}{detailed && dash.tier !== "after" ? ` · ${dash.detail}` : ""}
    </span>
  );
}

export function TurfPill({ owner }: { owner: SchoolId | null }) {
  if (!owner) return null;
  return <span className="turf-pill">{schoolName(owner)} Turf</span>;
}

export function Icon({ d, size = 16 }: { d: string; size?: number }) {
  return (<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>);
}

/** Peak Hour Forecast: typical shape of the day, with the current hour marked. */
export function Sparkline({ spot }: { spot: Spot }) {
  const v = forecast(spot), hour = localTime().hour, i = hour - 11;
  const x = (n: number) => 2 + n * 8, y = (n: number) => 22 - n * 19;
  const peak = spot.peakHour > 12 ? `${spot.peakHour - 12} PM` : `${spot.peakHour} AM`;
  return (
    <span className="spark" role="img" aria-label={`Usually peaks around ${peak}`}>
      <svg width="92" height="24" viewBox="0 0 92 24">
        <polyline points={v.map((n, k) => `${x(k)},${y(n)}`).join(" ")} />
        {i >= 0 && i < v.length && <circle cx={x(i)} cy={y(v[i])} r="2.5" />}
      </svg>
      <small>Peaks <span className="num">{spot.busyWindow ?? peak}</span></small>
    </span>
  );
}

export function TransitBadges({ spot, walkable }: { spot: Spot; walkable: boolean }) {
  return (
    <span className="badges">
      {spot.transit.map((t) => <span key={t.route} className="badge"><b className="num">{t.route}</b><span className="num">{t.walkMin} min</span> walk to stop</span>)}
      {walkable && <span className="badge">Walkable from Eastlake</span>}
    </span>
  );
}
