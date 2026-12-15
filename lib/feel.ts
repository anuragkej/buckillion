import { MAX_METERS } from "@/lib/scoring";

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
