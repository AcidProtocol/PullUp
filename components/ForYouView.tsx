"use client";
import { useEffect, useState } from "react";
import CategoryBar from "./CategoryBar";
import { HoursBadge, LunchBadge, Sparkline, TurfPill } from "./ui";
import { ask, count, inCategory, planMove, pulse, rankSmart, velocity, type Weather } from "@/lib/intel";
import { schoolName, typicalBusyLabel, type CategoryId, type SchoolFilter, type Spot } from "@/lib/spots";
import { spotOwner, type Snapshot } from "@/lib/supabase";

type Props = { snap: Snapshot; school: SchoolFilter; category: CategoryId; spots: Spot[]; onCategory: (c: CategoryId) => void; onOpen: (id: string) => void };
type Plan = ReturnType<typeof planMove>;
type Answer = ReturnType<typeof ask>;
const PROMPTS = ["Where is chill to study right now under $10?", "Boba I can walk to", "Late food after the game"];

function compactLive(live: Snapshot["live"]) {
  return Object.fromEntries(Object.entries(live).filter(([, v]) => Object.values(v.now).some((n) => n) || v.reports.total > 0));
}

async function pulseApi<T>(body: object, fallback: () => T): Promise<T> {
  try {
    const r = await fetch("/api/ai-pulse", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000) });
    return r.ok ? await r.json() : fallback();
  } catch { return fallback(); }
}

export default function ForYouView({ snap, school, category, spots, onCategory, onOpen }: Props) {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [q, setQ] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [sky, setSky] = useState<Weather>(null);

  useEffect(() => {
    let on = true;
    const live = compactLive(snap.live);
    pulseApi({ kind: "planner", school, live }, () => planMove(snap.live, school, null, spots)).then((p) => {
      if (!on) return;
      setPlan(p);
      if (p.weather) setSky(p.weather);
    });
    return () => { on = false; };
  }, [snap, school, spots]);

  const run = async (text: string) => {
    if (!text.trim()) return;
    setQ(text);
    setAnswer(await pulseApi({ kind: "ask", question: text, school, live: compactLive(snap.live) }, () => ask(text, snap.live, school, spots)));
  };
  const order = new Map((plan?.feed ?? []).map((id, i) => [id, i]));
  const matching = spots.filter((s) => inCategory(s, category));
  const feed = order.size
    ? [...matching].sort((a, b) => (order.get(a.id) ?? Infinity) - (order.get(b.id) ?? Infinity) || a.name.localeCompare(b.name))
    : rankSmart(matching, snap.live, school, sky);

  const activeSchool = school === "all" ? snap.profile.school : school;

  return (
    <div className="view">
      <h2 className="serif title">For You</h2>
      {plan ? (
        <button className="planner" onClick={() => onOpen(plan.spotId)}>
          <span className="planner-kicker">{plan.title}{sky ? ` · ${Math.round(sky.tempF)}°F${sky.sky ? ` ${sky.sky}` : ""}` : ""}</span>
          <strong className="serif">{plan.headline}</strong>
          {plan.reasons.map((r) => <span key={r}>{r}</span>)}
          {plan.lastBus && <span className="planner-warn">{plan.lastBus}</span>}
        </button>
      ) : <div className="planner" aria-busy="true">Reading the room…</div>}

      <form className="askbar" onSubmit={(e) => { e.preventDefault(); run(q); }}>
        <input value={q} maxLength={200} onChange={(e) => setQ(e.target.value)} placeholder="Ask PullUp" aria-label="Ask PullUp" />
        <button className="primary small">Ask</button>
      </form>
      <div className="scroller">{PROMPTS.map((p) => <button key={p} className="chip" onClick={() => run(p)}>{p}</button>)}</div>
      {answer && (
        <div className="card" aria-live="polite">
          <p>{answer.answer}</p>
          {answer.picks.map((p) => { const s = spots.find((x) => x.id === p.spotId); if (!s) return null; return (
            <button key={p.spotId} className="pick" onClick={() => onOpen(p.spotId)}><strong className="serif">{s.name}</strong><span className="fine">{p.why}</span></button>
          ); })}
        </div>
      )}
      <p className="fine">Answers come from PullUp&apos;s own rules over crowd data, school hours, and live Sammamish weather. Nothing is sent to an AI company.</p>

      <CategoryBar snap={snap} school={school} spots={spots} value={category} onChange={onCategory} />
      {feed.map((s) => {
        const v = velocity(snap.live, s.id, school), n = count(snap.live, s.id, school);
        const owner = spotOwner(snap.turf, s.id);
        return (
          <button key={s.id} className="card venue" onClick={() => onOpen(s.id)}>
            <span className="venue-top"><strong className="serif">{s.name}</strong><span className="num count-tag">{n}</span></span>
            <span className="meta">
              <span>{s.kind}</span>
              <span className="num">{s.range}</span>
              <HoursBadge spot={s} />
              <LunchBadge spot={s} schoolId={activeSchool} live={snap.live} />
              <TurfPill owner={owner} />
            </span>
            <span className="meta">
              {v !== 0
                ? <span><span className="num">{v > 0 ? `+${v}` : v}</span> this hour, {schoolName(school)}</span>
                : <span>{pulse(s, snap.live, school).energy} · Picks up {typicalBusyLabel(s)}</span>}
            </span>
            <Sparkline spot={s} />
          </button>
        );
      })}
    </div>
  );
}
