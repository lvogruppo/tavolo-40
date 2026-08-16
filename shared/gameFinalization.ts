import { determineWinningTeam } from "./gameResult";

export function buildGameFinalization(input: {
  teamAScore: number;
  teamBScore: number;
  stateVersion: number;
  state: Record<string, unknown>;
  now: number;
}) {
  const winningTeam = determineWinningTeam(input.teamAScore, input.teamBScore);
  return {
    winningTeam,
    game: {
      status: "finished" as const,
      winningTeam,
      teamAScore: input.teamAScore,
      teamBScore: input.teamBScore,
      finishedAt: input.now,
      finalState: { source: "host_finalized", stateVersion: input.stateVersion },
    },
    table: {
      status: "finished" as const,
      phase: "complete" as const,
      finishedAt: input.now,
      updatedAt: input.now,
      stateVersion: input.stateVersion + 1,
      state: { ...input.state, completed: true, scores: { a: input.teamAScore, b: input.teamBScore } },
    },
    seats: { status: "left" as const, updatedAt: input.now },
  };
}
