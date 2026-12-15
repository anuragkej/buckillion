import { describe, expect, it } from "vitest";
import { SCHEDULE } from "@/lib/content";
import { dailyForDate, dateKeyInTimeZone, isPreviewDate, promptsForPuzzle, puzzleNumberForKey } from "@/lib/daily";

describe("daily selection", () => {
  it("numbers puzzles from the New York calendar", () => {
    expect(dateKeyInTimeZone(new Date("2026-12-14T15:00:00Z"))).toBe("2026-12-14");
    expect(puzzleNumberForKey("2026-12-14")).toBe(1);
    expect(puzzleNumberForKey("2026-12-13")).toBe(1);
    expect(isPreviewDate("2026-12-13")).toBe(true);
    expect(isPreviewDate("2026-12-14")).toBe(false);
    expect(dailyForDate(new Date("2026-12-13T18:00:00Z")).dateKey).toBe("2026-12-13");
    expect(dailyForDate(new Date("2026-12-14T18:00:00Z")).dateKey).toBe("2026-12-14");
    expect(puzzleNumberForKey("2026-12-20")).toBe(7);

    const beforeMidnight = dailyForDate(new Date("2026-12-15T04:59:00Z"));
    const afterMidnight = dailyForDate(new Date("2026-12-15T05:01:00Z"));
    expect(beforeMidnight.dateKey).toBe("2026-12-14");
    expect(beforeMidnight.puzzleNo).toBe(1);
    expect(afterMidnight.dateKey).toBe("2026-12-15");
    expect(afterMidnight.puzzleNo).toBe(2);
  });

  it("handles daylight saving time", () => {
    const before = dateKeyInTimeZone(new Date("2027-07-15T03:59:00Z"));
    const after = dateKeyInTimeZone(new Date("2027-07-15T04:01:00Z"));
    expect(before).toBe("2027-07-14");
    expect(after).toBe("2027-07-15");
    expect(puzzleNumberForKey(after) - puzzleNumberForKey(before)).toBe(1);
  });

  it("serves 7 unique prompts and repeats a set every 6 days", () => {
    const first = promptsForPuzzle(1).map((prompt) => prompt.id);
    const second = promptsForPuzzle(2).map((prompt) => prompt.id);
    expect(first).toHaveLength(7);
    expect(new Set(first).size).toBe(7);
    expect(second).not.toEqual(first);
    expect(promptsForPuzzle(7).map((prompt) => prompt.id)).toEqual(first);

    const week = new Set<string>();
    for (let day = 1; day <= 6; day += 1) {
      for (const prompt of promptsForPuzzle(day)) {
        expect(week.has(prompt.id)).toBe(false);
        week.add(prompt.id);
      }
    }
    expect(week.size).toBe(SCHEDULE.sets.flat().length);
  });

  it("gives everyone the same dive on the same New York date", () => {
    const a = dailyForDate(new Date("2026-12-14T18:00:00Z"));
    const b = dailyForDate(new Date("2026-12-14T23:30:00Z"));
    expect(a.prompts.map((prompt) => prompt.id)).toEqual(b.prompts.map((prompt) => prompt.id));
  });
});
