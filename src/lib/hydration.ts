export type Drink = { id: string; amount: number; timestamp: number; note?: string };
export type ReminderSettings = {
  enabled: boolean;
  times: string[];
  message: string;
  frequency: "daily" | "custom";
  days: number[];
};
export type Profile = { name: string; email: string; avatar: string };
export type Prefs = { theme: "dark" | "light"; notifications: boolean };

export const GOAL_MIN = 250;
export const GOAL_MAX = 10000;
export const DRINK_MAX = 5000;

export function dayKey(ts: number | Date): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

type Valid = { ok: true; value: number } | { ok: false; error: string };

/** A single drink: positive amount in ml, at most 5000 (rounded to a whole ml). */
export function validateAmount(raw: string | number): Valid {
  const n = typeof raw === "number" ? raw : Number(String(raw).trim());
  if (String(raw).trim() === "" || Number.isNaN(n)) return { ok: false, error: "Enter a water amount in ml." };
  if (n <= 0) return { ok: false, error: "Amount must be greater than 0 ml." };
  if (n > DRINK_MAX) return { ok: false, error: "That's more than 5000 ml in one drink — please check the amount." };
  return { ok: true, value: Math.round(n) };
}

/** A daily goal chosen by the user: between 250 and 10000 ml. */
export function validateGoal(raw: string | number): Valid {
  const n = typeof raw === "number" ? raw : Number(String(raw).trim());
  if (String(raw).trim() === "" || Number.isNaN(n)) return { ok: false, error: "Enter a goal in ml." };
  const v = Math.round(n);
  if (v < GOAL_MIN || v > GOAL_MAX) return { ok: false, error: `Goal must be between ${GOAL_MIN} and ${GOAL_MAX} ml.` };
  return { ok: true, value: v };
}

export function totalsByDay(drinks: Drink[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const d of drinks) {
    const k = dayKey(d.timestamp);
    m.set(k, (m.get(k) ?? 0) + d.amount);
  }
  return m;
}

/** Consecutive days meeting the goal, ending today (or yesterday if today isn't met yet). */
export function currentStreak(drinks: Drink[], goal: number, now = new Date()): number {
  const totals = totalsByDay(drinks);
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if ((totals.get(dayKey(cursor)) ?? 0) < goal) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while ((totals.get(dayKey(cursor)) ?? 0) >= goal) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function bestDay(drinks: Drink[]): { day: string; total: number } | null {
  let best: { day: string; total: number } | null = null;
  for (const [day, total] of totalsByDay(drinks)) if (!best || total > best.total) best = { day, total };
  return best;
}

export function lastNDays(drinks: Drink[], n: number, now = new Date()) {
  const totals = totalsByDay(drinks);
  const out: { key: string; label: string; total: number }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = dayKey(d);
    out.push({
      key,
      label: n <= 7 ? d.toLocaleDateString(undefined, { weekday: "short" }) : `${d.getDate()}/${d.getMonth() + 1}`,
      total: totals.get(key) ?? 0,
    });
  }
  return out;
}

/** Clearly-labelled demo series, deterministic so it never changes between renders. */
export function demoSeries(n: number, goal: number, now = new Date()) {
  const base = lastNDays([], n, now);
  return base.map((b, i) => ({ ...b, total: Math.round(goal * (0.55 + ((i * 37) % 50) / 100)) }));
}
