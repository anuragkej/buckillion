import { depthForPoints, formatMeters, zoneForDepth } from "@/lib/scoring";
import type { SavedAnswer } from "@/lib/storage";
import { tierMeta } from "@/lib/tiers";
import type { Prompt } from "@/lib/types";

function keepFieldFocused(event: { preventDefault: () => void }) {
  event.preventDefault();
}

export function FeedbackCard({
  answer,
  prompt,
  finalRound,
  onNext,
}: {
  answer: SavedAnswer;
  prompt: Prompt;
  finalRound: boolean;
  onNext: () => void;
}) {
  const meta = tierMeta(answer.tier);
  const sunk = depthForPoints(answer.points);
  return (
    <section className={`feedback card-swap ${answer.points > 0 ? "hit" : "miss"}`} aria-live="polite">
      <p className="tier-name" style={{ color: meta.color }}>{meta.emoji} {meta.label}</p>
      <p className="quote">{answer.canonical ? `“${answer.canonical}”` : answer.guess ? `“${answer.guess}”` : "No answer"}</p>
      <p className="sink">+{answer.points} pts · sink {formatMeters(sunk)}</p>
      <p className="flavor">{meta.flavor}</p>
      {answer.tier === "buckillion" && <p className="why">{prompt.goldenWhy}</p>}
      <p className="fine">{zoneForDepth(sunk).name}</p>
      <button className="btn" type="button" onPointerDown={keepFieldFocused} onClick={onNext}>
        ▼ {finalRound ? "Surface" : "Descend"} ▼
      </button>
    </section>
  );
}
