import { describe, expect, it } from "vitest";
import { hydrationRhythm } from "@/lib/rhythm";
import type { Drink } from "@/lib/hydration";

const now = new Date(2026, 11, 9, 15);
const log = (day: number, hour: number, amount = 250): Drink => ({ id: `${day}-${hour}`, timestamp: new Date(2026, 11, day, hour).getTime(), amount });

describe("Hydration rhythm coach", () => {
  it("groups today's drinks by local-time window and ignores future logs", () => {
    const r = hydrationRhythm([log(9, 5), log(9, 6), log(9, 12), log(9, 18), log(8, 9)], 2000, now);
    expect(r.periods.map((p) => p.total)).toEqual([250, 250, 250, 0]);
    expect(r.today).toHaveLength(3);
  });
  it("waits for three distinct completed days before reporting a pattern", () => {
    expect(hydrationRhythm([log(7, 9), log(8, 9), log(9, 9)], 2000, now).peak).toBeNull();
    expect(hydrationRhythm([log(6, 9), log(7, 9), log(8, 9)], 2000, now).peak?.name).toBe("Morning");
  });
  it("uses the previous seven days only and chooses strongest window by volume", () => {
    const r = hydrationRhythm([log(1, 9, 5000), log(2, 14, 1000), log(7, 9), log(8, 9)], 2000, now);
    expect(r.historyDays).toBe(3);
    expect(r.peak?.name).toBe("Afternoon");
  });
  it("suggests a fresh start with no logs today", () => {
    expect(hydrationRhythm([log(8, 9)], 2000, now).state).toBe("start");
  });
  it("suggests a gentle break at two hours, not immediately after logging", () => {
    expect(hydrationRhythm([log(9, 14)], 2000, now).state).toBe("recent");
    expect(hydrationRhythm([log(9, 13)], 2000, now).state).toBe("gap");
    expect(hydrationRhythm([log(9, 13)], 2000, now).minutesSinceLast).toBe(120);
  });
  it("stops suggesting extra progress once the chosen goal is met", () => {
    expect(hydrationRhythm([log(9, 9, 2000)], 2000, now).state).toBe("complete");
  });
});