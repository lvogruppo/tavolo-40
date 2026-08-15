export type TeamSide = "a" | "b";

export function determineWinningTeam(teamAScore: number, teamBScore: number): TeamSide | null {
  if (teamAScore === teamBScore) return null;
  return teamAScore > teamBScore ? "a" : "b";
}
