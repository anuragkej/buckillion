import { describe, expect, it } from "vitest";
import { PROMPTS, promptById } from "@/lib/content";
import { matchAnswer } from "@/lib/matcher";
import { judgeGuess } from "@/lib/turn";

describe("fan phrasings", () => {
  it("resolves the official name, a leading the, and i think without storing them", () => {
    for (const prompt of PROMPTS) {
      for (const answer of prompt.answers) {
        const canonical = answer.names[0];
        for (const phrase of [canonical, `the ${canonical}`, `i think ${canonical}`]) {
          const hit = matchAnswer(prompt, phrase);
          expect(hit.kind, `${prompt.id} “${phrase}”`).toBe("hit");
          if (hit.kind === "hit") expect(hit.answer.names[0], `${prompt.id} “${phrase}”`).toBe(canonical);
        }
        for (const alias of answer.aliases ?? []) {
          const hit = matchAnswer(prompt, alias);
          expect(hit.kind, `${prompt.id} “${alias}”`).toBe("hit");
          if (hit.kind === "hit") expect(hit.answer.names[0], `${prompt.id} “${alias}”`).toBe(canonical);
        }
      }
    }
  });

  it("keeps nicknames and rejects the live over-matches", () => {
    const schools = promptById("big_ten");
    const coaches = promptById("coaches");
    const heisman = promptById("heisman");

    for (const [guess, canonical] of [
      ["sparty", "Michigan State"],
      ["ttun", "Michigan"],
      ["that team up north", "Michigan"],
      ["happy valley", "Penn State"],
    ] as const) {
      const hit = matchAnswer(schools, guess);
      expect(hit.kind, guess).toBe("hit");
      if (hit.kind === "hit") expect(hit.answer.names[0]).toBe(canonical);
      expect(judgeGuess(schools, guess, null, false).type, guess).toBe("score");
    }

    const vest = matchAnswer(coaches, "sweater vest");
    expect(vest.kind).toBe("hit");
    if (vest.kind === "hit") expect(vest.answer.names[0]).toBe("Jim Tressel");

    const hop = matchAnswer(heisman, "hopalong");
    expect(hop.kind).toBe("hit");
    if (hop.kind === "hit") expect(hop.answer.names[0]).toBe("Howard Cassady");

    expect(matchAnswer(schools, "sparky").kind).toBe("none");
    expect(matchAnswer(schools, "state").kind).toBe("none");
    expect(judgeGuess(schools, "sparky", null, false).type).toBe("reject");
    expect(judgeGuess(schools, "state", null, false).type).toBe("reject");

    const abbreviated = judgeGuess(schools, "michigan st", null, false);
    expect(abbreviated.type).toBe("score");
    if (abbreviated.type === "score") {
      expect(abbreviated.answer.canonical).toBe("Michigan State");
      expect(abbreviated.answer.via).toBe("exact");
    }

    expect(matchAnswer(promptById("title_years"), "2025").kind).toBe("none");
  });
});
