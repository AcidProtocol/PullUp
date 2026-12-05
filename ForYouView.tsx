"use client";
import { useEffect, useState } from "react";
import CategoryBar from "./CategoryBar";
import { Sparkline } from "./ui";
import { ask, count, inCategory, planMove, pulse, rank, velocity } from "@/lib/intel";
import { SPOTS, schoolName, type CategoryId, type SchoolFilter } from "@/lib/spots";
import type { Snapshot } from "@/lib/supabase";

type Props = { snap: Snapshot; school: SchoolFilter; category: CategoryId; onCategory: (c: CategoryId) => void; onOpen: (id: string) => void };
type Plan = ReturnType<typeof planMove>;
type Answer = ReturnType<typeof ask>;
const PROMPTS = ["Where is chill to study right now under $10?", "Boba I can walk to", "Late food after the game"];

async function pulseApi<T>(body: object, fallback: () => T): Promise<T> {
  try {
    const r = await fetch("/api/ai-pulse", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(4000) });
    return r.ok ? await r.json() : fallback();
  } catch { return fallback(); } // offline: same rules, no weather
}

export default function ForYouView({ snap, school, category, onCategory, onOpen }: Props) {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [q, setQ] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);

  useEffect(() => {
    let on = true;
    pulseApi({ kind: "planner", school, live: snap.live }, () => planMove(snap.live, school, null)).then((p) => on && setPlan(p));
    return () => { on = false; };
  }, [snap, school]);

  const run = async (text: string) => {
    if (!text.trim()) return;
    setQ(text);
    setAnswer(await pulseApi({ kind: "ask", question: text, school, live: snap.live }, () => ask(text, snap.live, school)));
  };
  const feed = rank(SPOTS.filter((s) => inCategory(s, category)), snap.live, school);

  return (
    <div className="view">
      <h2 className="serif title">For You</h2>
      {plan ? (
        <button className="planner" onClick={() => onOpen(plan.spotId)}>
          <span className="planner-kicker">{plan.title}</span>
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
          {answer.picks.map((p) => { const s = SPOTS.find((x) => x.id === p.spotId)!; return (
            <button key={p.spotId} className="pick" onClick={() => onOpen(p.spotId)}><strong className="serif">{s.name}</strong><span className="fine">{p.why}</span></button>
          ); })}
        </div>
      )}
      <p className="fine">Answers come from PullUp&apos;s own rules over crowd data. Nothing is sent to an AI company.</p>

      <CategoryBar snap={snap} school={school} value={category} onChange={onCategory} />
      {feed.map((s) => { const v = velocity(snap.live, s.id, school); return (
        <button key={s.id} className={`card venue ${s.deal ? "foil" : ""}`} onClick={() => onOpen(s.id)}>
          <span className="venue-top"><strong className="serif">{s.name}</strong><span className="num count-tag">{count(snap.live, s.id, school)}</span></span>
          <span className="meta">{s.kind}<span className="num">{s.range}</span><span><span className="num">{v > 0 ? `+${v}` : v}</span> this hour, {schoolName(school)}</span></span>
          <span>{pulse(s, snap.live, school).summary}</span>
          <Sparkline spot={s} />
        </button>
      ); })}
    </div>
  );
}
