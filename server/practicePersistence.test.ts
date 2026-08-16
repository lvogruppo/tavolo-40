import { beforeEach, describe, expect, it, vi } from "vitest";

const fake = vi.hoisted(() => {
  const results: unknown[][] = [];
  const insertValues = vi.fn(() => ({ onDuplicateKeyUpdate: vi.fn(async () => undefined), then: (resolve: () => unknown) => Promise.resolve(undefined).then(resolve) }));
  const updateSets: unknown[] = [];
  const updateWhere = vi.fn(async () => undefined);
  const set = vi.fn((value: unknown) => { updateSets.push(value); return { where: updateWhere }; });
  const query = { limit: vi.fn(async () => results.shift() ?? []), orderBy: vi.fn(() => query), then: (resolve: (value: unknown[]) => unknown) => Promise.resolve(results.shift() ?? []).then(resolve) };
  const where = vi.fn(() => query);
  const innerJoin = vi.fn(() => ({ where }));
  const from = vi.fn(() => ({ where, innerJoin }));
  return { results, insertValues, updateSets, updateWhere, query, where, innerJoin, from, db: { select: vi.fn(() => ({ from })), insert: vi.fn(() => ({ values: insertValues })), update: vi.fn(() => ({ set })) } };
});

vi.mock("drizzle-orm/mysql2", () => ({ drizzle: vi.fn(() => fake.db) }));

import { recordPracticeResult } from "./db";

describe("persistenza risultato practice", () => {
  beforeEach(() => {
    process.env.DATABASE_URL = "mysql://test";
    fake.results.length = 0;
    fake.updateSets.length = 0;
    vi.clearAllMocks();
  });

  it("scrive tavolo, posti, partita e statistiche per una vittoria", async () => {
    fake.results.push(
      [{ userId: 11, nickname: "Player-11", avatarUrl: null, avatarKey: "jade", onboardingCompleted: 1, locale: "it" }],
      [{ userId: 11, gamesPlayed: 0, wins: 0, losses: 0, draws: 0, totalPoints: 0, bestScore: 0, experience: 0, level: 1, currentStreak: 0, bestStreak: 0 }],
      [], [], [],
    );

    await expect(recordPracticeResult(11, { playerScore: 130, opponentScore: 90 })).resolves.toMatchObject({ gamesPlayed: 1, wins: 1, totalPoints: 130 });
    expect(fake.insertValues).toHaveBeenCalledWith(expect.objectContaining({ mode: "solo_ai", status: "finished", phase: "complete" }));
    expect(fake.insertValues).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({ userId: 11, position: "north", team: "a" }),
      expect.objectContaining({ isAi: 1, position: "east", team: "b" }),
    ]));
    expect(fake.insertValues).toHaveBeenCalledWith(expect.objectContaining({ status: "finished", winningTeam: "a", teamAScore: 130, teamBScore: 90 }));
    expect(fake.updateSets).toContainEqual(expect.objectContaining({ gamesPlayed: 1, wins: 1, totalPoints: 130 }));
  });
});
