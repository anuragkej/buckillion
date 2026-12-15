import { describe, expect, it } from "vitest";
import { factsAreValid, parseHeisman, parseSeason, FALLBACK_FACTS } from "@/lib/liveFacts";

const SAMPLE = `
{{sortname|Les|Horvath}}  | | style="text-align:center;"| [[1944 college football season|1944]] oops
{{sortname|Les|Horvath}}  | | style="text-align:center;"| [[1944 Ohio State Buckeyes football team|Ohio State]]
{{sortname|Chic|Harley}} [[1917 Ohio State Buckeyes football team|Ohio State]]
[[2026 NCAA Division I FBS football season|2026]] | | style="text-align:center;"| {{sortname|Jeremiah|Smith|dab=American football}} | | style="text-align:center;"| [[2026 Ohio State Buckeyes football team|Ohio State]] (8)
`;

describe("live facts", () => {
  it("keeps Ohio State Heisman winners and skips nearby non-winners", () => {
    const winners = parseHeisman(SAMPLE);
    expect(winners.map((winner) => winner.name)).toContain("Les Horvath");
    expect(winners.map((winner) => winner.name)).toContain("Jeremiah Smith");
    expect(winners.map((winner) => winner.name)).not.toContain("Chic Harley");
  });

  it("reads the season line and accepts the bundled fallback", () => {
    expect(parseSeason("| head_coach = [[Ryan Day]]\n| record = 8–4\n", 2026)).toEqual({
      headCoach: "Ryan Day",
      record: "8-4",
    });
    expect(factsAreValid(FALLBACK_FACTS)).toBe(true);
  });
});