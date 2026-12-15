import { describe, expect, it } from "vitest";
import { PROMPTS } from "@/lib/content";
import { matchAnswer } from "@/lib/matcher";

describe("fan phrasings", () => {
  it("gives every answer at least five natural phrasings that resolve to it", () => {
    for (const prompt of PROMPTS) {
      expect(prompt.answers.length).toBeGreaterThan(0);
      for (const answer of prompt.answers) {
        const phrases = answer.keywords ?? [];
        expect(phrases.length, `${prompt.id} ${answer.names[0]}`).toBeGreaterThanOrEqual(5);
        for (const phrase of phrases) {
          const hit = matchAnswer(prompt, phrase);
          expect(hit.kind, `${prompt.id} “${phrase}”`).toBe("hit");
          if (hit.kind === "hit") {
            expect(hit.answer.names[0], `${prompt.id} “${phrase}”`).toBe(answer.names[0]);
          }
        }
      }
    }
  });
});
