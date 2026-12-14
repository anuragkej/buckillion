import { formatMeters } from "@/lib/scoring";
import { tierMeta } from "@/lib/tiers";
import type { TierId } from "@/lib/types";

export function buildShareText(input: {
  puzzleNo: number;
  score: number;
  depth: number;
  tiers: TierId[];
  url: string;
}): string {
  const marks = input.tiers.map((tier) => tierMeta(tier).emoji).join("");
  return [
    `Buckillion #${input.puzzleNo}`,
    `${input.score} pts · ${formatMeters(input.depth)}`,
    marks,
    "Go deeper into Ohio State",
    input.url,
  ].join("\n");
}
