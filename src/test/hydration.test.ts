import { describe, it, expect } from "vitest";
import { currentStreak, validateAmount, validateGoal, bestDay, type Drink } from "@/lib/hydration";

const at = (y: number, m: number, d: number, amount: number): Drink => ({
  id: `${y}${m}${d}${amount}`, amount, timestamp: new Date(y, m, d, 10).getTime(),
});

describe("validateAmount", () => {
  it("rejects empty, zero and negative", () => {
    expect(validateAmount("").ok).toBe(false);
    expect(validateAmount("0").ok).toBe(false);
    expect(validateAmount(-50).ok).toBe(false);
    expect(validateAmount("250")).toEqual({ ok: true, value: 250 });
  });
  it("rejects more than 5000 ml", () => {
    expect(validateAmount(5001).ok).toBe(false);
    expect(validateAmount(5000).ok).toBe(true);
  });
});

describe("validateGoal", () => {
  it("accepts 250..10000 and rejects outside", () => {
    expect(validateGoal(249).ok).toBe(false);
    expect(validateGoal(250).ok).toBe(true);
    expect(validateGoal(10000).ok).toBe(true);
    expect(validateGoal(10001).ok).toBe(false);
    expect(validateGoal("").ok).toBe(false);
  });
});

describe("streak and best day", () => {
  const now = new Date(2026, 0, 10, 12);
  it("counts consecutive goal days, allowing today to be in progress", () => {
    const drinks = [at(2026, 0, 7, 2000), at(2026, 0, 8, 2100), at(2026, 0, 9, 1000), at(2026, 0, 9, 1000), at(2026, 0, 10, 300)];
    expect(currentStreak(drinks, 2000, now)).toBe(3);
  });
  it("breaks on a missed day", () => {
    expect(currentStreak([at(2026, 0, 7, 2000), at(2026, 0, 9, 2000)], 2000, now)).toBe(1);
  });
  it("finds the best day", () => {
    expect(bestDay([at(2026, 0, 7, 900), at(2026, 0, 8, 1500)])?.total).toBe(1500);
  });
});
