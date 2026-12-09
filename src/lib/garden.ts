/** Aqua Garden growth derived from today's progress and the current streak (no stored data). */
export type GardenStage = { level: number; name: string; plants: number; fish: number; pearls: number };

const names = ["Empty seabed", "First sprout", "Kelp grove", "Coral reef", "Thriving lagoon"];

export function gardenStage(todayTotal: number, goal: number, streak: number): GardenStage {
  const pct = goal > 0 ? Math.max(0, todayTotal / goal) : 0;
  const level = pct >= 1 ? 4 : pct >= 0.66 ? 3 : pct >= 0.33 ? 2 : pct > 0 ? 1 : 0;
  return {
    level,
    name: names[level] ?? "Empty seabed",
    plants: Math.min(6, Math.ceil(Math.min(pct, 1) * 6)),
    fish: level >= 4 ? 4 : level >= 3 ? 2 : level >= 2 ? 1 : 0,
    pearls: Math.min(7, Math.max(0, streak)),
  };
}
