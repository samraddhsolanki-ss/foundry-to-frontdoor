import { describe, expect, it } from "vitest";
import { gardenStage } from "@/lib/garden";

describe("gardenStage", () => {
  it("is empty with no drinks", () => expect(gardenStage(0, 2000, 0)).toMatchObject({ level: 0, plants: 0, fish: 0 }));
  it("sprouts after the first drink", () => expect(gardenStage(100, 2000, 0).level).toBe(1));
  it("becomes a lagoon at the goal", () => expect(gardenStage(2000, 2000, 0)).toMatchObject({ level: 4, plants: 6, fish: 4 }));
  it("caps streak pearls at 7", () => expect(gardenStage(0, 2000, 12).pearls).toBe(7));
});
