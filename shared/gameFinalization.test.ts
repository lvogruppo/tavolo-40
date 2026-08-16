import { describe, expect, it } from "vitest";
import { buildGameFinalization } from "./gameFinalization";

describe("chiusura autorevole 2v2", () => {
  it("prepara gli aggiornamenti coerenti di partita, tavolo e posti", () => {
    const finalization = buildGameFinalization({ teamAScore: 190, teamBScore: 145, stateVersion: 7, state: { seatsFilled: 4 }, now: 1000 });
    expect(finalization.winningTeam).toBe("a");
    expect(finalization.game).toMatchObject({ status: "finished", winningTeam: "a", teamAScore: 190, teamBScore: 145, finishedAt: 1000, finalState: { source: "host_finalized", stateVersion: 7 } });
    expect(finalization.table).toMatchObject({ status: "finished", phase: "complete", stateVersion: 8, finishedAt: 1000, updatedAt: 1000, state: { seatsFilled: 4, completed: true, scores: { a: 190, b: 145 } } });
    expect(finalization.seats).toEqual({ status: "left", updatedAt: 1000 });
  });

  it("mantiene punteggi negativi e attribuisce il vincitore corretto", () => {
    const finalization = buildGameFinalization({ teamAScore: -20, teamBScore: -40, stateVersion: 0, state: {}, now: 1000 });
    expect(finalization.winningTeam).toBe("a");
    expect(finalization.game).toMatchObject({ teamAScore: -20, teamBScore: -40, winningTeam: "a" });
  });
});
