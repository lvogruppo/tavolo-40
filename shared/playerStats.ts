export type PlayerStatsSnapshot = {
  gamesPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  totalPoints: number;
  bestScore: number;
  experience: number;
  level: number;
  currentStreak: number;
  bestStreak: number;
};

export type GameOutcome = "won" | "lost" | "draw";

export function calculateNextPlayerStats(
  current: PlayerStatsSnapshot,
  input: { score: number; outcome: GameOutcome; updatedAt: number },
) {
  const won = input.outcome === "won";
  const drawn = input.outcome === "draw";
  const experience = current.experience + 25 + (won ? 25 : 0);
  const currentStreak = won ? current.currentStreak + 1 : 0;

  return {
    gamesPlayed: current.gamesPlayed + 1,
    wins: current.wins + (won ? 1 : 0),
    losses: current.losses + (!won && !drawn ? 1 : 0),
    draws: current.draws + (drawn ? 1 : 0),
    totalPoints: current.totalPoints + input.score,
    bestScore: Math.max(current.bestScore, input.score),
    experience,
    level: Math.max(1, Math.floor(experience / 250) + 1),
    currentStreak,
    bestStreak: won ? Math.max(current.bestStreak, currentStreak) : current.bestStreak,
    updatedAt: input.updatedAt,
  };
}
