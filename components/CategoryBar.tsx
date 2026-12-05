"use client";
import { rankCategories } from "@/lib/intel";
import type { CategoryId, SchoolFilter, Spot } from "@/lib/spots";
import type { Snapshot } from "@/lib/supabase";

export default function CategoryBar({ snap, school, spots, value, onChange }: { snap: Snapshot; school: SchoolFilter; spots: Spot[]; value: CategoryId; onChange: (c: CategoryId) => void }) {
  return (
    <div className="scroller" role="group" aria-label="Categories, ranked by last-hour crowd jump">
      {rankCategories(snap.live, school, spots).map((c) => (
        <button key={c.id} className="chip" aria-pressed={value === c.id} onClick={() => onChange(c.id)}>
          {c.label}{c.id !== "trending" && c.jump > 0 && <span className="num jump">+{c.jump}</span>}
        </button>
      ))}
    </div>
  );
}
