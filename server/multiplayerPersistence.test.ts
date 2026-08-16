import { beforeEach, describe, expect, it, vi } from "vitest";

const fake = vi.hoisted(() => {
  const results: unknown[][] = [];
  const updateSets: unknown[] = [];
  const updateWhere = vi.fn(async () => undefined);
  const set = vi.fn((value: unknown) => { updateSets.push(value); return { where: updateWhere }; });
  const query = { limit: vi.fn(async () => results.shift() ?? []), orderBy: vi.fn(() => query), then: (resolve: (value: unknown[]) => unknown) => Promise.resolve(results.shift() ?? []).then(resolve) };
  const where = vi.fn(() => query);
  const innerJoin = vi.fn(() => ({ where }));
  const from = vi.fn(() => ({ where, innerJoin }));
  return { results, updateSets, updateWhere, query, where, innerJoin, from, db: { select: vi.fn(() => ({ from })), update: vi.fn(() => ({ set })) } };
});

vi.mock("drizzle-orm/mysql2", () => ({ drizzle: vi.fn(() => fake.db) }));

import { finalizeMultiplayerGame } from "./db";

describe("persistenza chiusura multiplayer", () => {
  beforeEach(() => {
    process.env.DATABASE_URL = "mysql://test";
    fake.results.length = 0;
    fake.updateSets.length = 0;
    vi.clearAllMocks();
  });

  it("chiude partita, tavolo e posti e aggiorna le statistiche del giocatore", async () => {
    fake.results.push(
      [{ id: "table-123456", status: "in_progress", hostUserId: 11, stateVersion: 2, state: { version: 2 } }],
      [{ id: "game-123456", tableId: "table-123456", status: "active" }],
      [
        { tableId: "table-123456", userId: 11, team: "a", position: "north", isAi: 0 },
        { tableId: "table-123456", userId: null, team: "b", position: "east", isAi: 1 },
        { tableId: "table-123456", userId: null, team: "a", position: "south", isAi: 1 },
        { tableId: "table-123456", userId: null, team: "b", position: "west", isAi: 1 },
      ],
      [{ userId: 11, nickname: "Player-11", avatarUrl: null, avatarKey: "jade", onboardingCompleted: 1, locale: "it" }],
      [{ userId: 11, gamesPlayed: 0, wins: 0, losses: 0, draws: 0, totalPoints: 0, bestScore: 0, experience: 0, level: 1, currentStreak: 0, bestStreak: 0 }],
      [], [], [],
    );

    await expect(finalizeMultiplayerGame(11, { tableId: "table-123456", teamAScore: 180, teamBScore: 90 })).resolves.toMatchObject({ gameId: "game-123456", winningTeam: "a" });
    expect(fake.updateSets).toContainEqual(expect.objectContaining({ status: "finished", winningTeam: "a", teamAScore: 180, teamBScore: 90 }));
    expect(fake.updateSets).toContainEqual(expect.objectContaining({ status: "finished", phase: "complete" }));
    expect(fake.updateSets).toContainEqual(expect.objectContaining({ status: "left" }));
    expect(fake.updateSets).toContainEqual(expect.objectContaining({ gamesPlayed: 1, wins: 1, totalPoints: 180 }));
    expect(fake.updateWhere).toHaveBeenCalledTimes(4);
  });
});
