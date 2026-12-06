"use client";
import { useState } from "react";
import { SCHOOLS, type District, type SchoolId } from "@/lib/spots";
import type { Store } from "@/lib/supabase";

export function needsOnboarding(username: string) {
  return username === "you" || /^scout_[a-f0-9]{12}$/.test(username);
}

export function slugHandle(name: string) {
  const s = name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 20);
  if (s === "you") return "you_eastside";
  if (s.length >= 3) return s;
  if (s.length >= 1) return `${s}_hs`;
  return "";
}

const DISTRICTS: District[] = ["LWSD", "Issaquah", "Bellevue", "Northshore"];

export default function Onboarding({
  school,
  reason,
  act,
  onSkip,
}: {
  school: SchoolId;
  reason?: string | null;
  act: (fn: (s: Store) => Promise<void>, done?: string) => Promise<boolean>;
  onSkip: () => void;
}) {
  const [name, setName] = useState("");
  const [hs, setHs] = useState<SchoolId>(school);
  const [saving, setSaving] = useState(false);

  const trimmed = name.trim();
  const ready = trimmed.length >= 2 && !saving;
  const handle = ready ? slugHandle(trimmed) : "";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready || !handle) return;
    setSaving(true);
    await act((s) => s.saveProfile({ username: handle, school: hs }), "You're in.");
    setSaving(false);
  };

  return (
    <div className="scrim" role="dialog" aria-modal="true" aria-labelledby="onboard-title">
      <form className="onboard" onSubmit={submit}>
        <p className="planner-kicker">Eastside · 10 seconds</p>
        <h2 id="onboard-title" className="serif">What should we call you?</h2>
        <p className="fine">
          {reason || "RSVP \"Heading There\" from anywhere, or verify via GPS within 650 ft when you arrive for +10 pts."}
        </p>
        <label className="field">Display name
          <input
            type="text"
            value={name}
            maxLength={24}
            autoFocus
            autoComplete="nickname"
            onChange={(e) => setName(e.target.value)}
            placeholder="Maya"
          />
        </label>
        <label className="field">High school
          <select value={hs} onChange={(e) => setHs(e.target.value as SchoolId)}>
            {DISTRICTS.map((d) => (
              <optgroup key={d} label={d}>
                {SCHOOLS.filter((s) => s.district === d).map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        {ready && handle && <p className="fine">Saved as <span className="num">@{handle}</span></p>}
        <button className="primary" type="submit" disabled={!ready}>{saving ? "Saving…" : "Let's go"}</button>
        <button className="skip-btn" type="button" onClick={onSkip}>Browse Map First</button>
      </form>
    </div>
  );
}
