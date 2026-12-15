import type { SavedAnswer } from "@/lib/storage";
import { tierMeta } from "@/lib/tiers";

const LADDER = [100, 85, 60, 30, 15, 10] as const;

const BUBBLES = [8, 18, 28, 40, 52, 63, 74, 86, 22, 48, 70, 34, 58, 12, 80, 44];

export function Plunge({ answer }: { answer: SavedAnswer }) {
  const hit = answer.points > 0;
  const great = answer.points >= 85;
  const label = answer.canonical || answer.guess || "Whiff";
  const meta = tierMeta(answer.tier);
  return (
    <div className={`plunge ${hit ? "is-hit" : "is-miss"} ${great ? "is-great" : ""}`} data-plunge="1" aria-hidden="true">
      <div className="plunge-flash" />
      <p className="plunge-chip">{label}</p>
      <p className="plunge-points">+{answer.points}</p>
      <ol className="tier-ladder">
        {LADDER.map((points, index) => (
          <li key={points} className={answer.points >= points && answer.points > 0 ? "lit" : ""} style={{ animationDelay: `${index * 45}ms` }}>
            {points}
          </li>
        ))}
      </ol>
      {hit &&
        BUBBLES.slice(0, great ? 16 : 8).map((x, index) => (
          <i
            key={`${x}-${index}`}
            className="bubble"
            style={{
              left: `${x}%`,
              animationDelay: `${80 + index * 35}ms`,
              ["--dx" as string]: `${(index % 2 === 0 ? -1 : 1) * (8 + (index % 5) * 6)}px`,
            }}
          />
        ))}
      <p className="plunge-tier" style={{ color: meta.color }}>
        {meta.emoji} {meta.label}
      </p>
    </div>
  );
}

export function FinishBurst() {
  return (
    <div className="finish-burst" data-finish="1" aria-hidden="true">
      {Array.from({ length: 18 }, (_, index) => (
        <i
          key={index}
          className={index % 2 === 0 ? "scarlet" : "gray"}
          style={{
            left: `${6 + ((index * 17) % 88)}%`,
            animationDelay: `${index * 28}ms`,
          }}
        />
      ))}
    </div>
  );
}
