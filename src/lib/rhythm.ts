import { dayKey, type Drink } from "./hydration";

export const rhythmPeriods = [
  { name: "Night", start: 0, end: 6, caption: "12–6 am" },
  { name: "Morning", start: 6, end: 12, caption: "6 am–12 pm" },
  { name: "Afternoon", start: 12, end: 18, caption: "12–6 pm" },
  { name: "Evening", start: 18, end: 24, caption: "6 pm–12 am" },
] as const;

/** Local-time patterns, using only past logs; the comparison excludes today's partial day. */
export function hydrationRhythm(drinks: Drink[], goal: number, now = new Date()) {
  const valid = drinks.filter((d) => Number.isFinite(d.timestamp) && d.timestamp <= now.getTime() && Number.isFinite(d.amount) && d.amount > 0);
  const today = valid.filter((d) => dayKey(d.timestamp) === dayKey(now)).sort((a, b) => a.timestamp - b.timestamp);
  const total = today.reduce((sum, d) => sum + d.amount, 0);
  const last = today.at(-1);
  const minutesSinceLast = last ? Math.floor((now.getTime() - last.timestamp) / 60000) : null;
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7).getTime();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const history = valid.filter((d) => d.timestamp >= start && d.timestamp < end);
  const historyDays = new Set(history.map((d) => dayKey(d.timestamp))).size;
  const periods = rhythmPeriods.map((period) => {
    const inPeriod = (d: Drink) => { const hour = new Date(d.timestamp).getHours(); return hour >= period.start && hour < period.end; };
    const logs = today.filter(inPeriod);
    return { ...period, logs, total: logs.reduce((sum, d) => sum + d.amount, 0), historicalTotal: history.filter(inPeriod).reduce((sum, d) => sum + d.amount, 0) };
  });
  const peak = historyDays >= 3 ? [...periods].sort((a, b) => b.historicalTotal - a.historicalTotal)[0] ?? null : null;
  const state: "complete" | "start" | "gap" | "recent" = total >= goal && goal > 0 ? "complete" : !last ? "start" : minutesSinceLast !== null && minutesSinceLast >= 120 ? "gap" : "recent";
  return { today, total, minutesSinceLast, periods, peak, historyDays, state };
}