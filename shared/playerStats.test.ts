import { describe, expect, it } from "vitest";
import { calculateNextPlayerStats } from "./playerStats";

const baseStats = {
  gamesPlayed: 4,
  wins: 2,
  losses: 1,
  draws: 1,
  totalPoints: 640,
  bestScore: 180,
  experience: 225,
  level: 1,
  currentStreak: 2,
  bestStreak: 2,
};

describe("statistiche di fine partita", () => {
  it("aggiorna vittoria, punteggio, serie e livello", () => {
    expect(calculateNextPlayerStats(baseStats, { score: 220, outcome: "won", updatedAt: 1000 })).toMatchObject({
      gamesPlayed: 5, wins: 3, losses: 1, draws: 1, totalPoints: 860, bestScore: 220,
      experience: 275, level: 2, currentStreak: 3, bestStreak: 3, updatedAt: 1000,
    });
  });

  it("aggiorna una sconfitta e azzera soltanto la serie corrente", () => {
    expect(calculateNextPlayerStats(baseStats, { score: 120, outcome: "lost", updatedAt: 1000 })).toMatchObject({
      gamesPlayed: 5, wins: 2, losses: 2, draws: 1, totalPoints: 760, bestScore: 180,
      experience: 250, level: 2, currentStreak: 0, bestStreak: 2,
    });
  });

  it("registra un pareggio senza attribuire vittorie o sconfitte", () => {
    expect(calculateNextPlayerStats(baseStats, { score: 160, outcome: "draw", updatedAt: 1000 })).toMatchObject({
      gamesPlayed: 5, wins: 2, losses: 1, draws: 2, totalPoints: 800,
      currentStreak: 0, bestStreak: 2,
    });
  });
});
