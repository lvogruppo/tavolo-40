import { describe, expect, it } from "vitest";
import { buildEliminationBracket } from "../shared/tournamentBracket";

describe("buildEliminationBracket", () => {
  it("creates a ready final for two teams", () => {
    expect(buildEliminationBracket(["a", "b"])).toEqual({ size: 2, rounds: 1, slots: [{ roundNumber: 1, slotNumber: 1, participantAId: "a", participantBId: "b", status: "ready" }] });
  });

  it("pads three teams to a four-team bracket with a bye", () => {
    const bracket = buildEliminationBracket(["a", "b", "c"]);
    expect(bracket.size).toBe(4);
    expect(bracket.rounds).toBe(2);
    expect(bracket.slots).toEqual(expect.arrayContaining([
      expect.objectContaining({ roundNumber: 1, slotNumber: 1, status: "ready", participantAId: "a", participantBId: "b" }),
      expect.objectContaining({ roundNumber: 1, slotNumber: 2, status: "bye", participantAId: "c", participantBId: null }),
      expect.objectContaining({ roundNumber: 2, slotNumber: 1, status: "pending" }),
    ]));
  });

  it("rejects brackets with fewer than two teams", () => {
    expect(() => buildEliminationBracket(["a"])).toThrow("At least two teams are required");
  });
});
