import { describe, expect, it } from "vitest";
import { PROMPTS, SCHEDULE } from "@/lib/content";
import { contentTokens, normalize, squeeze } from "@/lib/matcher";

const ALLOWED = new Set([10, 15, 30, 60, 85, 100]);
const BLOCKED = ["dahmer", "strychnine", "john barclay", "frederick clark", "gator bowl"];

describe("content", () => {
  it("has a month of closed, sourced prompts", () => {
    expect(PROMPTS.length).toBeGreaterThanOrEqual(30);
    expect(SCHEDULE.startDate).toBe("2026-12-14");
    expect(SCHEDULE.timeZone).toBe("America/New_York");
    const scheduled = SCHEDULE.sets.flat();
    expect(new Set(scheduled)).toEqual(new Set(PROMPTS.map((prompt) => prompt.id)));
    for (const set of SCHEDULE.sets) {
      expect(set).toHaveLength(7);
      expect(new Set(set).size).toBe(7);
    }
  });

  it("gives every prompt one gem, a hint, and collision-free aliases", () => {
    for (const prompt of PROMPTS) {
      expect(prompt.hint.length).toBeGreaterThan(8);
      expect(prompt.text.toLowerCase().startsWith("name ")).toBe(true);
      expect(prompt.source.startsWith("https://")).toBe(true);
      const gems = prompt.answers.filter((answer) => answer.points === 100);
      expect(gems).toHaveLength(1);
      expect(gems[0]?.names[0]).toBe(prompt.golden);
      expect(prompt.goldenWhy.length).toBeGreaterThan(10);

      const seen = new Map<string, string>();
      let share = 0;
      for (const answer of prompt.answers) {
        expect(ALLOWED.has(answer.points)).toBe(true);
        expect(answer.names[0]?.length).toBeGreaterThan(0);
        expect(answer.sharePct).toBeGreaterThan(0);
        share += answer.sharePct;
        const local = new Set<string>();
        const nameSets = answer.names
          .map((name) => new Set(contentTokens(name)))
          .filter((tokens) => tokens.size > 0);
        for (const alias of answer.aliases ?? []) {
          const tokens = new Set(contentTokens(alias));
          const derivable = nameSets.some((name) => [...tokens].every((token) => name.has(token)));
          expect(derivable, `${prompt.id} derivable alias ${alias}`).toBe(false);
        }
        for (const name of [...answer.names, ...(answer.aliases ?? [])]) {
          const key = squeeze(normalize(name));
          if (local.has(key)) continue;
          local.add(key);
          const owner = seen.get(key);
          expect(owner, `${prompt.id} alias ${name}`).toBeUndefined();
          seen.set(key, answer.names[0]);
        }
      }
      expect(share).toBeLessThanOrEqual(100);

      const blob = JSON.stringify(prompt).toLowerCase();
      for (const word of BLOCKED) {
        expect(blob.includes(word), prompt.id).toBe(false);
      }
    }
  });
});
