import { MAX_METERS } from "@/lib/scoring";

/** Shallow to deep. The chip stops on its own line and passes the ones above it. */
export const SINK_LINE_POINTS = [10, 15, 30, 60, 85, 100] as const;

/** A miss shakes in place. It does not travel down the column. */
export const WHIFF_SHAKE_MS = 480;

export type SinkTiming = {
  /** Milliseconds before the tier card mounts. 0 skips the sink. */
  ms: number;
  /** How many tier lines the chip travels to. 0 means it stays put. */
  travel: number;
};

/**
 * Duration is linear in points: 900ms at 10, 2400ms at 100.
 * A whiff does not travel. Reduced motion is instant.
 */
export function sinkDuration(points: number, reducedMotion = false): SinkTiming {
  if (reducedMotion) return { ms: 0, travel: 0 };
  if (points <= 0) return { ms: WHIFF_SHAKE_MS, travel: 0 };
  const index = SINK_LINE_POINTS.findIndex((line) => line === points);
  if (index < 0) return { ms: WHIFF_SHAKE_MS, travel: 0 };
  const ms = Math.round(900 + ((points - 10) * 50) / 3);
  return { ms, travel: index + 1 };
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  if (document.documentElement.classList.contains("reduce-motion")) return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Early meters travel farther, so a 10-point answer is a visible drop. */
export function tokenDrop(depth: number): number {
  const t = Math.min(Math.max(depth, 0), MAX_METERS) / MAX_METERS;
  const eased = Math.pow(t, 0.42);
  return 16 + eased * 62;
}

export function haptic(kind: "tap" | "hit" | "great" | "miss" | "finish"): void {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  const pattern =
    kind === "tap"
      ? 12
      : kind === "hit"
        ? 18
        : kind === "great"
          ? [14, 36, 18, 36, 28]
          : kind === "miss"
            ? [10, 40, 10]
            : [16, 48, 16, 48, 36];
  try {
    navigator.vibrate(pattern);
  } catch {
    /* some browsers expose vibrate and then throw */
  }
}
