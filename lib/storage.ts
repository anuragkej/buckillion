import { shiftDateKey } from "@/lib/daily";
import { tierForPoints } from "@/lib/tiers";
import type { TierId } from "@/lib/types";

export const SAVE_KEY = "buck:v1";

export type SavedAnswer = {
  promptId: string;
  guess: string;
  canonical: string | null;
  tier: TierId;
  points: number;
  via: "exact" | "fuzzy" | "timeout" | "empty";
};

export type RunPhase = "countdown" | "prompt" | "feedback" | "done";

export type SavedRun = {
  puzzleNo: number;
  dateKey: string;
  answers: SavedAnswer[];
  phase: RunPhase;
  promptStartedAt: number | null;
  finishedAt: string | null;
  rating: number | null;
};

export type Settings = {
  sound: boolean;
  reduceMotion: boolean;
};

export type SaveFile = {
  playerId: string;
  runs: Record<string, SavedRun>;
  settings: Settings;
};

export type Stats = {
  streak: number;
  played: number;
  average: number;
  best: number;
  bestDepth: number;
};

export function emptySave(): SaveFile {
  return {
    playerId: crypto.randomUUID(),
    runs: {},
    settings: { sound: false, reduceMotion: false },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function parseSave(raw: string | null): SaveFile {
  if (!raw) return emptySave();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || !isRecord(parsed.runs)) return emptySave();
    const settings = isRecord(parsed.settings) ? parsed.settings : {};
    const runs: Record<string, SavedRun> = {};
    for (const [key, value] of Object.entries(parsed.runs)) {
      if (!isRecord(value) || !Array.isArray(value.answers)) continue;
      const answers: SavedAnswer[] = [];
      for (const entry of value.answers) {
        if (!isRecord(entry) || typeof entry.promptId !== "string") continue;
        const points = typeof entry.points === "number" ? entry.points : 0;
        answers.push({
          promptId: entry.promptId,
          guess: typeof entry.guess === "string" ? entry.guess : "",
          canonical: typeof entry.canonical === "string" ? entry.canonical : null,
          tier: tierForPoints(points),
          points,
          via: entry.via === "fuzzy" || entry.via === "timeout" || entry.via === "empty" ? entry.via : "exact",
        });
      }
      const phase = value.phase;
      runs[key] = {
        puzzleNo: typeof value.puzzleNo === "number" ? value.puzzleNo : 1,
        dateKey: typeof value.dateKey === "string" ? value.dateKey : key,
        answers,
        phase: phase === "countdown" || phase === "prompt" || phase === "feedback" || phase === "done" ? phase : "done",
        promptStartedAt: typeof value.promptStartedAt === "number" ? value.promptStartedAt : null,
        finishedAt: typeof value.finishedAt === "string" ? value.finishedAt : null,
        rating: typeof value.rating === "number" ? value.rating : null,
      };
    }
    return {
      playerId: typeof parsed.playerId === "string" ? parsed.playerId : crypto.randomUUID(),
      runs,
      settings: {
        sound: settings.sound === true,
        reduceMotion: settings.reduceMotion === true,
      },
    };
  } catch {
    return emptySave();
  }
}

export function loadSave(): SaveFile {
  if (typeof window === "undefined") return emptySave();
  return parseSave(window.localStorage.getItem(SAVE_KEY));
}

export function writeSave(save: SaveFile): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
}

export function finishedRuns(save: SaveFile): SavedRun[] {
  return Object.values(save.runs).filter((run) => run.phase === "done");
}

export function statsFor(save: SaveFile, todayKey: string): Stats {
  const done = finishedRuns(save);
  const played = done.length;
  const scores = done.map((run) => run.answers.reduce((sum, answer) => sum + answer.points, 0));
  const best = scores.length ? Math.max(...scores) : 0;
  const average = scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : 0;
  const bestDepth = best * 10;
  const keys = new Set(done.map((run) => run.dateKey));
  let cursor = keys.has(todayKey) ? todayKey : shiftDateKey(todayKey, -1);
  let streak = 0;
  while (keys.has(cursor)) {
    streak += 1;
    cursor = shiftDateKey(cursor, -1);
  }
  return { streak, played, average, best, bestDepth };
}

export function scoreOf(run: SavedRun): number {
  return run.answers.reduce((sum, answer) => sum + answer.points, 0);
}
