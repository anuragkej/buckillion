import { promptById, SCHEDULE } from "@/lib/content";
import type { Prompt } from "@/lib/types";

export function dateKeyInTimeZone(date: Date, timeZone = SCHEDULE.timeZone): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return `${read("year")}-${read("month")}-${read("day")}`;
}

export function daysBetween(startKey: string, endKey: string): number {
  const [ys, ms, ds] = startKey.split("-").map(Number);
  const [ye, me, de] = endKey.split("-").map(Number);
  const start = Date.UTC(ys, ms - 1, ds);
  const end = Date.UTC(ye, me - 1, de);
  return Math.round((end - start) / 86_400_000);
}

export function shiftDateKey(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

export function isPreviewDate(dateKey: string): boolean {
  return dateKey < SCHEDULE.startDate;
}

export function puzzleNumberForKey(dateKey: string): number {
  const delta = daysBetween(SCHEDULE.startDate, dateKey);
  return Math.max(1, delta + 1);
}

export function promptsForPuzzle(puzzleNo: number): Prompt[] {
  const index = (Math.max(1, puzzleNo) - 1) % SCHEDULE.sets.length;
  return SCHEDULE.sets[index].map((id) => promptById(id));
}

export function dailyForDate(date: Date): { dateKey: string; puzzleNo: number; prompts: Prompt[] } {
  const dateKey = dateKeyInTimeZone(date);
  const puzzleNo = puzzleNumberForKey(dateKey);
  return { dateKey, puzzleNo, prompts: promptsForPuzzle(puzzleNo) };
}

/** Next midnight in America/New_York, DST-safe. */
export function nextReset(now: Date): Date {
  const today = dateKeyInTimeZone(now);
  let lo = now.getTime();
  let hi = lo + 36 * 60 * 60 * 1000;
  while (dateKeyInTimeZone(new Date(hi)) === today) {
    hi += 60 * 60 * 1000;
  }
  while (hi - lo > 1000) {
    const mid = Math.floor((lo + hi) / 2);
    if (dateKeyInTimeZone(new Date(mid)) === today) lo = mid;
    else hi = mid;
  }
  return new Date(hi);
}

export function formatCountdown(ms: number): string {
  const safe = Math.max(0, ms);
  const total = Math.floor(safe / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pad = (value: number) => value.toString().padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}
