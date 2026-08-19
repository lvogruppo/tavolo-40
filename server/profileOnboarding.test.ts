import { beforeEach, describe, expect, it, vi } from "vitest";

const fake = vi.hoisted(() => {
  const results: unknown[][] = [];
  const updates: unknown[] = [];
  const query = {
    limit: vi.fn(async () => results.shift() ?? []),
    orderBy: vi.fn(() => query),
    then: (resolve: (value: unknown[]) => unknown) => Promise.resolve(results.shift() ?? []).then(resolve),
  };
  const where = vi.fn(() => query);
  const innerJoin = vi.fn(() => ({ where }));
  const from = vi.fn(() => ({ where, innerJoin }));
  const select = vi.fn(() => ({ from }));
  const updateWhere = vi.fn(async () => undefined);
  const set = vi.fn((value: unknown) => { updates.push(value); return { where: updateWhere }; });
  const update = vi.fn(() => ({ set }));
  return { results, updates, query, where, innerJoin, from, select, updateWhere, set, update, db: { select, update } };
});

vi.mock("drizzle-orm/mysql2", () => ({ drizzle: vi.fn(() => fake.db) }));

import { updatePlayerProfile } from "./db";

const profile = { id: 1, userId: 11, nickname: "Player-11", avatarUrl: null, avatarKey: "jade", bio: null, locale: "it", onboardingCompleted: 0, countryCode: null, createdAt: 1, updatedAt: 1 };
const stats = { id: 1, userId: 11, gamesPlayed: 0, wins: 0, losses: 0, draws: 0, totalPoints: 0, bestScore: 0, experience: 0, level: 1, currentStreak: 0, bestStreak: 0, updatedAt: 1 };

function queueOverview() {
  fake.results.push([profile], [stats], [], [], [], [], [profile], [stats], [], [], [], []);
}

describe("salvataggio onboarding", () => {
  beforeEach(() => {
    process.env.DATABASE_URL = "mysql://test";
    fake.results.length = 0;
    fake.updates.length = 0;
    vi.clearAllMocks();
  });

  it("completa l’onboarding quando conferma i valori già presenti", async () => {
    queueOverview();
    await updatePlayerProfile(11, { nickname: "Player-11", bio: null, avatarKey: "jade", locale: "it" });
    expect(fake.updates).toContainEqual(expect.objectContaining({
      nickname: "Player-11", avatarKey: "jade", bio: null, locale: "it", onboardingCompleted: 1,
    }));
    expect(fake.updateWhere).toHaveBeenCalledTimes(1);
  });
});
