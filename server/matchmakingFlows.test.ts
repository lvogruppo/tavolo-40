import { beforeEach, describe, expect, it, vi } from "vitest";

const fake = vi.hoisted(() => {
  const selectResults: unknown[][] = [];
  const limit = vi.fn(async () => selectResults.shift() ?? []);
  const orderBy = vi.fn(() => ({ limit }));
  const where = vi.fn(() => ({ limit, orderBy, then: (resolve: (value: unknown[]) => unknown) => Promise.resolve(selectResults.shift() ?? []).then(resolve) }));
  const innerJoin = vi.fn(() => ({ where, orderBy, limit }));
  const from = vi.fn(() => ({ where, orderBy, limit, innerJoin }));
  const select = vi.fn(() => ({ from }));
  const values = vi.fn(async () => undefined);
  const insert = vi.fn(() => ({ values }));
  const deleteWhere = vi.fn(async () => undefined);
  const remove = vi.fn(() => ({ where: deleteWhere }));
  return { selectResults, limit, orderBy, where, innerJoin, from, select, values, insert, deleteWhere, remove, db: { select, insert, delete: remove } };
});

vi.mock("drizzle-orm/mysql2", () => ({ drizzle: vi.fn(() => fake.db) }));

import { leaveMatchmakingQueue, listPublicLobbyTables, quickMatch } from "./db";

describe("flussi backend del matchmaking", () => {
  beforeEach(() => {
    process.env.DATABASE_URL = "mysql://test";
    fake.selectResults.length = 0;
    vi.clearAllMocks();
  });

  it("restituisce il tavolo già assegnato al giocatore", async () => {
    fake.selectResults.push([{ tableId: "table-12345678", status: "waiting", mode: "public_2v2" }]);
    await expect(quickMatch(11)).resolves.toEqual({ tableId: "table-12345678", status: "waiting", alreadySeated: true, queued: false, position: undefined });
  });

  it("inserisce il giocatore in una coda FIFO quando non esistono tavoli disponibili", async () => {
    fake.selectResults.push([], [], [], [{ userId: 11 }]);
    await expect(quickMatch(11)).resolves.toEqual({ tableId: null, status: "queued", position: 1, queued: true });
    expect(fake.insert).toHaveBeenCalledTimes(1);
  });

  it("esclude i tavoli privati dall’elenco pubblico e dalla selezione rapida", async () => {
    fake.selectResults.push(
      [{ id: "public-123456", mode: "public_2v2", hostUserId: 1, createdAt: 1, updatedAt: 1 }, { id: "private-12345", mode: "private_2v2", hostUserId: 2, createdAt: 1, updatedAt: 1 }],
      [{ position: "north" }],
    );
    await expect(listPublicLobbyTables()).resolves.toEqual([expect.objectContaining({ id: "public-123456", mode: "public_2v2", seatCount: 1 })]);

    fake.selectResults.push([], [], [{ id: "private-12345", mode: "private_2v2" }], [{ userId: 11 }]);
    await expect(quickMatch(11)).resolves.toMatchObject({ tableId: null, status: "queued", queued: true });
  });

  it("non riapre un tavolo privato quando l’utente cerca un match pubblico", async () => {
    fake.selectResults.push([{ tableId: "private-12345", status: "waiting", mode: "private_2v2" }], [], [], [{ userId: 11 }]);
    await expect(quickMatch(11)).resolves.toMatchObject({ tableId: null, status: "queued", queued: true });
  });

  it("crea il tavolo pubblico e assegna i quattro posti quando la coda è completa", async () => {
    const players = [11, 12, 13, 14];
    fake.selectResults.push([], [], [], players.map(userId => ({ userId })));
    fake.selectResults.push(
      ...players.map(userId => [{ userId, nickname: `Player-${userId}` }]),
      ...players.map(userId => [{ userId, gamesPlayed: 0, wins: 0, losses: 0, draws: 0, totalPoints: 0, bestScore: 0, experience: 0, level: 1, currentStreak: 0, bestStreak: 0 }]),
      ...players.map(() => []),
      ...players.map(() => []),
    );

    await expect(quickMatch(11)).resolves.toMatchObject({ status: "in_progress", queued: false, matched: true });
    expect(fake.values).toHaveBeenCalledWith(expect.objectContaining({ mode: "public_2v2", status: "in_progress" }));
    expect(fake.values).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({ userId: 11, position: "north", team: "a" }),
      expect.objectContaining({ userId: 12, position: "east", team: "b" }),
      expect.objectContaining({ userId: 13, position: "south", team: "a" }),
      expect.objectContaining({ userId: 14, position: "west", team: "b" }),
    ]));
    expect(fake.deleteWhere).toHaveBeenCalledTimes(4);
  });

  it("rimuove esplicitamente il giocatore dalla coda", async () => {
    await expect(leaveMatchmakingQueue(11)).resolves.toEqual({ success: true });
    expect(fake.remove).toHaveBeenCalledTimes(1);
    expect(fake.deleteWhere).toHaveBeenCalledTimes(1);
  });
});
