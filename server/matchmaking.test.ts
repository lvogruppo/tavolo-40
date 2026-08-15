import { describe, expect, it } from "vitest";
import { buildMatchSeatAssignments, queuePosition } from "../shared/matchmaking";

describe("matchmaking assignments", () => {
  it("preserves FIFO player order and 2v2 seating", () => {
    expect(buildMatchSeatAssignments([11, 12, 13, 14])).toEqual([
      { userId: 11, position: "north", team: "a" },
      { userId: 12, position: "east", team: "b" },
      { userId: 13, position: "south", team: "a" },
      { userId: 14, position: "west", team: "b" },
    ]);
  });

  it("reports queue positions and rejects invalid tables", () => {
    expect(queuePosition([11, 12, 13], 11)).toBe(1);
    expect(queuePosition([11, 12, 13], 12)).toBe(2);
    expect(queuePosition([11, 12, 13], 99)).toBeNull();
    expect(queuePosition([], 11)).toBeNull();
    expect(() => buildMatchSeatAssignments([11, 12, 13])).toThrow("exactly four");
    expect(() => buildMatchSeatAssignments([11, 12, 13, 14, 15])).toThrow("exactly four");
    expect(() => buildMatchSeatAssignments([11, 12, 12, 13])).toThrow("more than one seat");
  });
});
