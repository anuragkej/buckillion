import { describe, expect, it } from "vitest";
import { sinkDuration } from "@/lib/feel";

describe("sink duration", () => {
  it("is linear in points, about 900ms at 10 and about 2400ms at 100", () => {
    expect(sinkDuration(10).ms).toBeGreaterThanOrEqual(850);
    expect(sinkDuration(10).ms).toBeLessThanOrEqual(950);
    expect(sinkDuration(100).ms).toBeGreaterThanOrEqual(2300);
    expect(sinkDuration(100).ms).toBeLessThanOrEqual(2500);
    const span = sinkDuration(100).ms - sinkDuration(10).ms;
    const step = span / 90;
    expect(sinkDuration(30).ms).toBe(Math.round(sinkDuration(10).ms + 20 * step));
    expect(sinkDuration(60).ms).toBe(Math.round(sinkDuration(10).ms + 50 * step));
    expect(sinkDuration(85).ms).toBe(Math.round(sinkDuration(10).ms + 75 * step));
  });

  it("gives a whiff no travel and reduced motion no wait", () => {
    expect(sinkDuration(0).travel).toBe(0);
    expect(sinkDuration(0).ms).toBeGreaterThan(0);
    expect(sinkDuration(10, true)).toEqual({ ms: 0, travel: 0 });
    expect(sinkDuration(100, true)).toEqual({ ms: 0, travel: 0 });
    expect(sinkDuration(0, true).travel).toBe(0);
  });

  it("stops a scored answer on its own line", () => {
    expect(sinkDuration(10).travel).toBe(1);
    expect(sinkDuration(15).travel).toBe(2);
    expect(sinkDuration(30).travel).toBe(3);
    expect(sinkDuration(60).travel).toBe(4);
    expect(sinkDuration(85).travel).toBe(5);
    expect(sinkDuration(100).travel).toBe(6);
  });
});
