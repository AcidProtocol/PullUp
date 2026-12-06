"use client";
import { useState } from "react";
import { SCHOOLS, schoolName, type District, type SchoolFilter, type SchoolId, type Spot } from "@/lib/spots";
import type { Snapshot, Store } from "@/lib/supabase";
import { THEME_PRESETS, type SavedThemeConfig } from "@/lib/theme";

type Props = {
  snap: Snapshot;
  school: SchoolFilter;
  spots: Spot[];
  themeConfig: SavedThemeConfig;
  onOpenThemeStudio: () => void;
  onOpen: (id: string) => void;
  act: (fn: (s: Store) => Promise<void>, done?: string) => Promise<boolean>;
};
const DISTRICTS: District[] = ["LWSD", "Issaquah", "Bellevue", "Northshore"];

export default function LeaderboardView({
  snap,
  school,
  spots,
  themeConfig,
  onOpenThemeStudio,
  onOpen,
  act,
}: Props) {
  const [board, setBoard] = useState<"turf" | "scouts">("turf");
  const [handle, setHandle] = useState(snap.profile.username);
  const [friend, setFriend] = useState("");
  const standings = SCHOOLS.map((s) => ({
    ...s,
    visits: snap.turf.filter((t) => t.school === s.id).reduce((n, t) => n + t.visits, 0),
    owns: spots.filter((p) => {
      const rows = snap.turf.filter((t) => t.spotId === p.id).sort((a, b) => b.visits - a.visits);
      return rows[0]?.school === s.id && rows[0].visits > (rows[1]?.visits ?? 0); // ties own nothing
    }),
  })).sort((a, b) => b.visits - a.visits);
  const max = Math.max(1, standings[0].visits);

  const activeThemeName =
    themeConfig.kind === "preset"
      ? THEME_PRESETS[themeConfig.presetId]?.name ?? "Evergreen Day"
      : "Custom Studio Palette";

  return (
    <div className="view pb-28">
      <h2 className="serif title">Leaderboard</h2>
      <div className="seg" role="group" aria-label="Board">
        <button aria-pressed={board === "turf"} onClick={() => setBoard("turf")}>
          School Turf Wars
        </button>
        <button aria-pressed={board === "scouts"} onClick={() => setBoard("scouts")}>
          Top Scouts
        </button>
      </div>

      {board === "turf" ? (
        <>
          <p className="fine">
            GPS-verified visits since Monday. One per person, per spot, per day.
            {snap.mode === "demo" && " Sample standings."}
          </p>
          <ol className="board">
            {standings.map((s, i) => (
              <li key={s.id} className={s.id === school ? "mine" : ""}>
                <span className={`rank num ${i === 0 && s.visits ? "gold" : ""}`}>{i + 1}</span>
                <div className="grow">
                  <p className="venue-top">
                    <strong>{s.short}</strong>
                    <span className="num">{s.visits}</span>
                  </p>
                  <div className="bar">
                    <i style={{ width: `${(s.visits / max) * 100}%` }} />
                  </div>
                  {s.owns.length > 0 && (
                    <p className="owns">
                      Owns{" "}
                      {s.owns.map((p) => (
                        <button key={p.id} className="chip tiny" onClick={() => onOpen(p.id)}>
                          {p.name}
                        </button>
                      ))}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <>
          <p className="fine">
            10 points for a GPS-verified check-in (within 650 ft, once per spot per 12h), 3 for a crowd report.
          </p>
          <ol className="board">
            {snap.scouts.length === 0 && <li>No scouts yet. Pull up somewhere to start the board.</li>}
            {snap.scouts.map((s, i) => (
              <li key={s.username} className={s.username === snap.profile.username ? "mine" : ""}>
                <span className={`rank num ${i < 3 ? "gold" : ""}`}>{i + 1}</span>
                <div className="grow">
                  <p className="venue-top">
                    <strong>{s.username}</strong>
                    <span className="num">{s.points} pts</span>
                  </p>
                  <p className="fine">
                    {schoolName(s.school)}. {s.checkins} check-ins, {s.reports} reports.
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </>
      )}

      <section className="card">
        <div className="venue-top">
          <div>
            <h4>Appearance &amp; Theme Studio</h4>
            <p className="fine">Active: {activeThemeName}</p>
          </div>
          <button type="button" className="secondary" onClick={onOpenThemeStudio}>
            Customize
          </button>
        </div>
      </section>

      <section className="card">
        <h4>Your profile</h4>
        <div className="inline">
          <input
            value={handle}
            maxLength={20}
            onChange={(e) => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
            aria-label="Your handle"
          />
          <button
            className="secondary"
            disabled={handle.length < 3}
            onClick={() => act((s) => s.saveProfile({ username: handle }), "Handle saved")}
          >
            Save
          </button>
        </div>
        <p className="fine">Use a nickname, not your full name.</p>
        <label className="field">
          Your school
          <select
            value={snap.profile.school}
            onChange={(e) => act((s) => s.saveProfile({ school: e.target.value as SchoolId }))}
          >
            {DISTRICTS.map((d) => (
              <optgroup key={d} label={d}>
                {SCHOOLS.filter((s) => s.district === d).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <div className="inline">
          <input
            value={friend}
            maxLength={20}
            onChange={(e) => setFriend(e.target.value)}
            placeholder="Friend's handle"
            aria-label="Friend's handle"
          />
          <button
            className="secondary"
            disabled={!friend}
            onClick={() => {
              act((s) => s.addFriend(friend), "Request sent");
              setFriend("");
            }}
          >
            Add
          </button>
        </div>
        {snap.requests.map((r) => (
          <p key={r.id} className="squad">
            <span>
              <strong>{r.username}</strong> wants to be friends
            </span>
            <button className="link" onClick={() => act((s) => s.acceptFriend(r.id), "Friend added")}>
              Accept
            </button>
          </p>
        ))}
      </section>
    </div>
  );
}