import { describe, expect, it } from "vitest";
import { getHandCardEntry, getMeldCardEntry, PRACTICE_MOTION_DURATION_MS } from "./practiceMotion";

describe("practice motion variants", () => {
  it("assigns a different arrival direction to each card source", () => {
    expect(getHandCardEntry("draw", 0)).toMatchObject({ x: 0, y: -26, rotate: -3 });
    expect(getHandCardEntry("collect", 0)).toMatchObject({ x: -64, y: 18, rotate: -5 });
    expect(getHandCardEntry("reserve", 0)).toMatchObject({ x: 66, y: 30, rotate: 5 });
  });

  it("caps stagger delays and keeps meld cards entering from the table", () => {
    expect(getHandCardEntry("deal", 99).delay).toBe(0.22);
    expect(getMeldCardEntry(1)).toMatchObject({ x: 0, y: 20, rotate: 2 });
  });

  it("keeps action-cue timing short enough for repeated turns", () => {
    expect(PRACTICE_MOTION_DURATION_MS).toBe(640);
  });
});
