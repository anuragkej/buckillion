import { describe, expect, it } from "vitest";
import { bearingForScore, depthForPoints, zoneForDepth } from "@/lib/scoring";
import { buildShareText } from "@/lib/share";
import { parseSave, statsFor } from "@/lib/storage";
import { judgeGuess } from "@/lib/turn";
import { promptById } from "@/lib/content";

describe("scoring", () => {
  it("turns points into meters and zones", () => {
    expect(depthForPoints(60)).toBe(600);
    expect(depthForPoints(700)).toBe(7000);
    expect(zoneForDepth(0).name).toBe("C-Deck");
    expect(zoneForDepth(1000).name).toBe("The Oval");
    expect(zoneForDepth(2500).name).toBe("Thompson Stacks");
    expect(zoneForDepth(4000).name).toBe("Orton Chimes");
    expect(zoneForDepth(6900).name).toBe("Steam Tunnels");
    expect(bearingForScore(150).name).toBe("C-Deck Tourist");
    expect(bearingForScore(151).name).toBe("Oval Regular");
    expect(bearingForScore(450).name).toBe("One in a Buckillion");
  });
});

describe("share text", () => {
  it("is spoiler-free and keeps one mark per prompt", () => {
    const text = buildShareText({
      puzzleNo: 1,
      score: 70,
      depth: 700,
      tiers: ["squirrel", "buckillion", "miss", "buckeye", "goldPants", "chime", "tooClever"],
      url: "https://buckillion.example",
    });
    expect(text).toContain("Buckillion #1");
    expect(text).toContain("70 pts");
    expect(text).toContain("700 m");
    expect(text).toContain("🐿️💎⬛🌰🏅🔔🤓");
    expect(text).toContain("https://buckillion.example");
    expect(text.toLowerCase()).not.toContain("archie");
    expect(text.toLowerCase()).not.toContain("parker");
  });
});

describe("judgeGuess", () => {
  const prompt = promptById("heisman");

  it("asks for a confirm on a typo and accepts the second submit", () => {
    const first = judgeGuess(prompt, "archie grifin", null, false);
    expect(first.type).toBe("confirm");
    if (first.type !== "confirm") return;
    expect(first.message).toContain("corrects to Archie Griffin");
    const second = judgeGuess(prompt, "archie grifin", first.pending, false);
    expect(second.type).toBe("score");
    if (second.type === "score") expect(second.answer.canonical).toBe("Archie Griffin");
  });

  it("rejects an unknown answer without consuming it", () => {
    const rejected = judgeGuess(prompt, "orlando pace", null, false);
    expect(rejected.type).toBe("reject");
    const unknown = judgeGuess(prompt, "not a player", null, false);
    expect(unknown.type).toBe("reject");
    if (unknown.type === "reject") expect(unknown.message).toContain("Not on the list");
  });

  it("auto-submits whatever is typed at zero", () => {
    const empty = judgeGuess(prompt, "   ", null, true);
    expect(empty.type).toBe("score");
    if (empty.type === "score") expect(empty.answer.points).toBe(0);

    const typo = judgeGuess(prompt, "horvatt", null, true);
    expect(typo.type).toBe("score");
    if (typo.type === "score") {
      expect(typo.answer.canonical).toBe("Les Horvath");
      expect(typo.answer.points).toBe(100);
    }
  });
});

describe("storage", () => {
  it("ignores corrupt JSON and counts a streak through yesterday", () => {
    const fresh = parseSave("{");
    expect(fresh.runs).toEqual({});
    const save = parseSave(
      JSON.stringify({
        playerId: "p",
        settings: { sound: false, reduceMotion: false },
        runs: {
          "2026-12-12": { puzzleNo: 1, dateKey: "2026-12-12", phase: "done", answers: [{ promptId: "heisman", guess: "a", canonical: "a", points: 10, via: "exact" }], promptStartedAt: null, finishedAt: "x", rating: null },
          "2026-12-13": { puzzleNo: 2, dateKey: "2026-12-13", phase: "done", answers: [{ promptId: "heisman", guess: "a", canonical: "a", points: 30, via: "exact" }], promptStartedAt: null, finishedAt: "x", rating: null },
        },
      }),
    );
    const stats = statsFor(save, "2026-12-14");
    expect(stats.streak).toBe(2);
    expect(stats.played).toBe(2);
    expect(stats.best).toBe(30);
  });
});
