import { matchAnswer, normalize } from "@/lib/matcher";
import { tierForPoints } from "@/lib/tiers";
import type { SavedAnswer } from "@/lib/storage";
import type { Prompt } from "@/lib/types";

export type PendingCorrection = {
  canonical: string;
  typed: string;
};

export type TurnResult =
  | { type: "need-text" }
  | { type: "reject"; message: string }
  | { type: "confirm"; pending: PendingCorrection; message: string }
  | { type: "score"; answer: SavedAnswer };

function scored(
  prompt: Prompt,
  guess: string,
  canonical: string | null,
  points: number,
  via: SavedAnswer["via"],
): TurnResult {
  return {
    type: "score",
    answer: {
      promptId: prompt.id,
      guess,
      canonical,
      tier: tierForPoints(points),
      points,
      via,
    },
  };
}

export function judgeGuess(
  prompt: Prompt,
  raw: string,
  pending: PendingCorrection | null,
  fromTimeout: boolean,
): TurnResult {
  const guess = raw.trim();
  if (!guess) {
    if (!fromTimeout) return { type: "need-text" };
    return scored(prompt, "", null, 0, "empty");
  }

  const result = matchAnswer(prompt, guess);
  if (result.kind === "decoy") {
    if (fromTimeout) return scored(prompt, guess, null, 0, "timeout");
    return { type: "reject", message: result.why };
  }
  if (result.kind === "none") {
    if (fromTimeout) return scored(prompt, guess, null, 0, "timeout");
    return { type: "reject", message: "Not on the list. Try again." };
  }

  const canonical = result.answer.names[0];
  if (result.via === "fuzzy" && !fromTimeout) {
    const confirmed =
      pending !== null &&
      pending.canonical === canonical &&
      normalize(pending.typed) === normalize(guess);
    if (!confirmed) {
      return {
        type: "confirm",
        pending: { canonical, typed: guess },
        message: `${guess} → corrects to ${canonical}, submit again to confirm · or edit`,
      };
    }
  }

  return scored(prompt, guess, canonical, result.answer.points, result.via === "fuzzy" ? "fuzzy" : "exact");
}
