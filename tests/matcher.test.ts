import { describe, expect, it } from "vitest";
import { promptById } from "@/lib/content";
import { contentTokens, damerauLevenshtein, matchAnswer, maxFuzzyDistance, normalize } from "@/lib/matcher";
import { judgeGuess } from "@/lib/turn";
import type { Prompt } from "@/lib/types";

const sample: Prompt = {
  id: "sample",
  text: "Name a building",
  hint: "A hall.",
  source: "https://example.com",
  tags: [],
  golden: "Bolz Hall",
  goldenWhy: "Because.",
  decoys: [{ names: ["Main Stacks"], why: "Try the building name." }],
  answers: [
    { names: ["Thompson Library", "Thompson"], points: 10, sharePct: 20, note: "" },
    { names: ["Caldwell Lab", "Caldwell"], points: 30, sharePct: 5, note: "" },
    { names: ["Caldwelx"], points: 60, sharePct: 1, note: "" },
    { names: ["Bolz Hall"], points: 100, sharePct: 0.2, note: "" },
  ],
};

describe("normalize", () => {
  it("folds case, punctuation, and a leading the", () => {
    expect(normalize("  The St. John Arena! ")).toBe("st john arena");
    expect(normalize("O-H-I-O")).toBe("o h i o");
    expect(normalize("Café")).toBe("cafe");
  });
});

describe("damerauLevenshtein", () => {
  it("counts a transposition as one", () => {
    expect(damerauLevenshtein("thompsno", "thompson")).toBe(1);
    expect(damerauLevenshtein("thompson", "thompson")).toBe(0);
  });
});

describe("maxFuzzyDistance", () => {
  it("allows no edits under length 5", () => {
    expect(maxFuzzyDistance(4)).toBe(0);
    expect(maxFuzzyDistance(5)).toBe(1);
    expect(maxFuzzyDistance(9)).toBe(1);
    expect(maxFuzzyDistance(10)).toBe(2);
  });
});

describe("matchAnswer", () => {
  it("hits exact names and aliases", () => {
    expect(matchAnswer(sample, "Thompson Library").kind).toBe("hit");
    const alias = matchAnswer(sample, "thompson");
    expect(alias.kind).toBe("hit");
    if (alias.kind === "hit") expect(alias.answer.names[0]).toBe("Thompson Library");
  });

  it("ignores punctuation and a leading the", () => {
    const hit = matchAnswer(sample, "The Thompson-Library");
    expect(hit.kind).toBe("hit");
    if (hit.kind === "hit") expect(hit.via).toBe("exact");
  });

  it("suggests a unique typo and refuses an ambiguous one", () => {
    const typo = matchAnswer(sample, "thompsno library");
    expect(typo.kind).toBe("hit");
    if (typo.kind === "hit") expect(typo.via).toBe("fuzzy");

    const ambiguous = matchAnswer(sample, "caldwel");
    expect(ambiguous.kind).toBe("none");
  });

  it("does not fuzzy-match strings shorter than 5", () => {
    expect(matchAnswer(sample, "bolz").kind).toBe("none");
    expect(matchAnswer(sample, "Bolz Hall").kind).toBe("hit");
  });

  it("flags decoys", () => {
    const decoy = matchAnswer(sample, "Main Stacks");
    expect(decoy).toEqual({ kind: "decoy", why: "Try the building name." });
  });

  it("stems filler words so natural michigan-week phrasings hit", () => {
    expect(contentTokens("cross out ms")).toEqual(["cross", "m"]);
    expect(contentTokens("Crossing out the M")).toEqual(["cross", "m"]);
    const week = promptById("michigan_week");
    for (const phrase of ["cross out ms", "crossing out the m's", "x out the m", "letter m", "cross out the ms"]) {
      const hit = matchAnswer(week, phrase);
      expect(hit.kind, phrase).toBe("hit");
      if (hit.kind === "hit") expect(hit.answer.names[0]).toBe("Crossing out the M");
      if (hit.kind === "hit") expect(hit.via).toBe("exact");
    }
    const traditions = promptById("football_traditions");
    const taped = matchAnswer(traditions, "tape over the m");
    expect(taped.kind).toBe("hit");
    if (taped.kind === "hit") expect(taped.answer.names[0]).toBe("Crossing out the M");
  });

  it("accepts rivalry slang without stealing a more specific school", () => {
    const schools = promptById("big_ten");
    const ttun = matchAnswer(schools, "that team up north");
    expect(ttun.kind).toBe("hit");
    if (ttun.kind === "hit") expect(ttun.answer.names[0]).toBe("Michigan");
    const week = matchAnswer(schools, "beat michigan week");
    expect(week.kind).toBe("hit");
    if (week.kind === "hit") expect(week.answer.names[0]).toBe("Michigan");
    const penn = matchAnswer(schools, "happy valley");
    expect(penn.kind).toBe("hit");
    if (penn.kind === "hit") expect(penn.answer.names[0]).toBe("Penn State");
    const state = matchAnswer(schools, "sparty");
    expect(state.kind).toBe("hit");
    if (state.kind === "hit") expect(state.answer.names[0]).toBe("Michigan State");
  });

  it("does not fuzzy-match a nickname, and sends st to the longer school", () => {
    const schools = promptById("big_ten");
    expect(matchAnswer(schools, "sparky").kind).toBe("none");
    expect(matchAnswer(schools, "state").kind).toBe("none");
    const abbreviated = matchAnswer(schools, "michigan st");
    expect(abbreviated.kind).toBe("hit");
    if (abbreviated.kind === "hit") {
      expect(abbreviated.answer.names[0]).toBe("Michigan State");
      expect(abbreviated.via).toBe("exact");
    }
    expect(matchAnswer(promptById("title_years"), "2025").kind).toBe("none");

    const typo = judgeGuess(schools, "michign", null, false);
    expect(typo.type).toBe("confirm");
    if (typo.type === "confirm") expect(typo.pending.canonical).toBe("Michigan");
    const again = judgeGuess(schools, "michign", typo.type === "confirm" ? typo.pending : null, false);
    expect(again.type).toBe("score");
  });

  it("accepts real Heisman answers and rejects a close miss", () => {
    const heisman = promptById("heisman");
    const archie = matchAnswer(heisman, "archie griffin");
    expect(archie.kind).toBe("hit");
    const jeremiah = matchAnswer(heisman, "Jeremiah Smith");
    expect(jeremiah.kind).toBe("hit");
    if (jeremiah.kind === "hit") expect(jeremiah.answer.names[0]).toBe("Jeremiah Smith");
    const first = matchAnswer(heisman, "Jeremiah");
    expect(first.kind).toBe("hit");
    expect(matchAnswer(heisman, "Smith").kind).toBe("none");
    const pace = matchAnswer(heisman, "Orlando Pace");
    expect(pace.kind).toBe("decoy");
    expect(matchAnswer(heisman, "zz").kind).toBe("none");
  });
});
