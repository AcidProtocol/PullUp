"use client";
import { useState } from "react";
import { SCHOOLS, type SchoolId } from "@/lib/spots";
import type { Store } from "@/lib/supabase";

export function needsOnboarding(username: string) {
  return username === "you" || /^scout_[a-f0-9]{12}$/.test(username);
}

export function slugHandle(name: string) {
  const s = name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 20);
  return s.length >= 3 ? s : `${s || "scout"}_${Math.random().toString(36).slice(2, 6)}`;
}

export default function Onboarding({ school, act }: { school: SchoolId; act: (fn: (s: Store) => Promise<void>, done?: string) => void }) {
  const [name, setName] = useState("");
  const [hs, setHs] = useState<SchoolId>(school);
  const handle = slugHandle(name || "you");
  const ready = name.trim().length >= 2 && handle !== "you";

  return (
    <div className="scrim" role="dialog" aria-labelledby="onboard-title">
      <form className="onboard" onSubmit={(e) => { e.preventDefault(); if (ready) act((s) => s.saveProfile({ username: handle, school: hs }), "You're in."); }}>
        <p className="planner-kicker">Eastside · 10 seconds</p>
        <h2 id="onboard-title" className="serif">What should we call you?</h2>
        <p className="fine">A display name and your high school. That&apos;s it — then you can pull up.</p>
        <label className="field">Display name
          <input value={name} maxLength={24} autoFocus autoComplete="nickname" onChange={(e) => setName(e.target.value)} placeholder="Maya" />
        </label>
        <label className="field">High school
          <select value={hs} onChange={(e) => setHs(e.target.value as SchoolId)}>
            {SCHOOLS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        {ready && <p className="fine">Saved as <span className="num">@{handle}</span></p>}
        <button className="primary" disabled={!ready}>Let&apos;s go</button>
      </form>
    </div>
  );
}
