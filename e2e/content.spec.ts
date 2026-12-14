import fs from "fs";
import path from "path";
import { expect, test } from "@playwright/test";

type Answer = { names: string[]; points: number; sharePct: number };
type Prompt = {
  id: string;
  text: string;
  hint: string;
  source: string;
  golden: string;
  goldenWhy: string;
  answers: Answer[];
};
type Schedule = { startDate: string; timeZone: string; sets: string[][] };

const POINTS = new Set([10, 15, 30, 60, 85, 100]);

function keyOf(raw: string): string {
  return raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/^the\s+/, "")
    .replace(/ /g, "");
}

test("every prompt has one gem, clean aliases, and legal points", () => {
  const root = process.cwd();
  const prompts = JSON.parse(fs.readFileSync(path.join(root, "data/prompts.json"), "utf8")) as Prompt[];
  const schedule = JSON.parse(fs.readFileSync(path.join(root, "data/schedule.json"), "utf8")) as Schedule;

  expect(prompts.length).toBeGreaterThanOrEqual(30);
  expect(schedule.timeZone).toBe("America/New_York");
  expect(schedule.startDate).toBe("2026-12-14");

  const scheduled = schedule.sets.flat();
  expect(new Set(scheduled)).toEqual(new Set(prompts.map((prompt) => prompt.id)));
  for (const day of schedule.sets) {
    expect(day).toHaveLength(7);
    expect(new Set(day).size).toBe(7);
  }

  for (const prompt of prompts) {
    expect(prompt.hint.length).toBeGreaterThan(8);
    expect(prompt.source.startsWith("https://")).toBe(true);
    const gems = prompt.answers.filter((answer) => answer.points === 100);
    expect(gems, prompt.id).toHaveLength(1);
    expect(gems[0]?.names[0]).toBe(prompt.golden);
    expect(prompt.goldenWhy.length).toBeGreaterThan(10);

    const seen = new Map<string, string>();
    let share = 0;
    for (const answer of prompt.answers) {
      expect(POINTS.has(answer.points), `${prompt.id} ${answer.names[0]}`).toBe(true);
      share += answer.sharePct;
      const local = new Set<string>();
      for (const name of answer.names) {
        const key = keyOf(name);
        if (!key || local.has(key)) continue;
        local.add(key);
        expect(seen.has(key), `${prompt.id} alias collision on ${name}`).toBe(false);
        seen.set(key, answer.names[0]);
      }
    }
    expect(share).toBeLessThanOrEqual(100);
  }
});
