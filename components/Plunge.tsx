import { useEffect, useRef, useState } from "react";
import { FeedbackCard } from "@/components/FeedbackCard";
import { prefersReducedMotion, SINK_LINE_POINTS, sinkDuration } from "@/lib/feel";
import type { SavedAnswer } from "@/lib/storage";
import { tierForPoints, tierMeta } from "@/lib/tiers";
import type { Prompt } from "@/lib/types";

function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2;
}

export function AnswerSequence({
  answer,
  prompt,
  sinking,
  finalRound,
  onRevealed,
  onNext,
}: {
  answer: SavedAnswer;
  prompt: Prompt;
  sinking: boolean;
  finalRound: boolean;
  onRevealed: () => void;
  onNext: () => void;
}) {
  const onRevealedRef = useRef(onRevealed);
  onRevealedRef.current = onRevealed;
  const [revealed, setRevealed] = useState(!sinking);

  useEffect(() => {
    return () => {
      document.querySelector<HTMLElement>(".scene")?.style.removeProperty("--sink-y");
    };
  }, []);

  useEffect(() => {
    if (!sinking) return;
    const motion = sinkDuration(answer.points, prefersReducedMotion());
    if (motion.ms === 0) {
      setRevealed(true);
      onRevealedRef.current();
      return;
    }
    const id = window.setTimeout(() => {
      setRevealed(true);
      onRevealedRef.current();
    }, motion.ms);
    return () => window.clearTimeout(id);
  }, [answer.points, answer.promptId, sinking]);

  if (!revealed) return <SinkTrack answer={answer} />;
  return <FeedbackCard answer={answer} prompt={prompt} finalRound={finalRound} onNext={onNext} />;
}

function SinkTrack({ answer }: { answer: SavedAnswer }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const chipRef = useRef<HTMLParagraphElement>(null);
  const label = answer.canonical || answer.guess || "Whiff";
  const motion = sinkDuration(answer.points, prefersReducedMotion());

  useEffect(() => {
    const track = trackRef.current;
    const chip = chipRef.current;
    const scene = document.querySelector<HTMLElement>(".scene");
    if (!track || !chip || motion.travel === 0) return;
    const stop = track.querySelector<HTMLElement>("[data-stop]");
    if (!stop) return;
    const origin = chip.getBoundingClientRect();
    const originMid = origin.top + origin.height / 2;
    const stopBox = stop.getBoundingClientRect();
    const distance = stopBox.top + stopBox.height / 2 - originMid;
    const marks = Array.from(track.querySelectorAll<HTMLElement>("[data-line]")).map((line) => {
      const box = line.getBoundingClientRect();
      return { line, points: Number(line.dataset.line), mid: box.top + box.height / 2 };
    });
    const started = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - started) / motion.ms);
      const y = distance * easeInOut(t);
      chip.style.transform = `translate3d(-50%, ${y}px, 0)`;
      scene?.style.setProperty("--sink-y", `${Math.round(y)}px`);
      const chipMid = originMid + y;
      for (const mark of marks) {
        const passed = mark.points < answer.points && chipMid >= mark.mid - 1;
        mark.line.classList.toggle("passed", passed);
        mark.line.classList.toggle("landed", mark.points === answer.points && t >= 0.98);
      }
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [answer.points, motion.ms, motion.travel]);

  return (
    <div ref={trackRef} className="sink-column" data-sink="1" aria-hidden="true">
      <p
        ref={chipRef}
        className={motion.travel === 0 ? "sink-chip is-whiff" : "sink-chip"}
        style={motion.travel === 0 ? { animationDuration: `${motion.ms}ms` } : undefined}
      >
        {label}
      </p>
      <ol className="sink-lines">
        {SINK_LINE_POINTS.map((points) => {
          const meta = tierMeta(tierForPoints(points));
          return (
            <li key={points} data-line={points} data-stop={points === answer.points ? "" : undefined}>
              <span>{meta.label}</span>
              <b>{points}</b>
            </li>
          );
        })}
      </ol>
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
