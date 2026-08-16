import { beforeEach, describe, expect, it, vi } from "vitest";

const fake = vi.hoisted(() => {
  const selectResults: unknown[][] = [];
  const limit = vi.fn(async () => selectResults.shift() ?? []);
  const orderBy = vi.fn(() => ({ limit }));
  const where = vi.fn(() => ({ limit, orderBy }));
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

import { leaveMatchmakingQueue, quickMatch } from "./db";

describe("flussi backend del matchmaking", () => {
  beforeEach(() => {
    process.env.DATABASE_URL = "mysql://test";
    fake.selectResults.length = 0;
    vi.clearAllMocks();
  });

  it("restituisce il tavolo già assegnato al giocatore", async () => {
    fake.selectResults.push([{ tableId: "table-12345678", status: "waiting" }]);
    await expect(quickMatch(11)).resolves.toEqual({ tableId: "table-12345678", status: "waiting", alreadySeated: true, queued: false, position: undefined });
  });

  it("inserisce il giocatore in una coda FIFO quando non esistono tavoli disponibili", async () => {
    fake.selectResults.push([], [], [], [{ userId: 11 }]);
    await expect(quickMatch(11)).resolves.toEqual({ tableId: null, status: "queued", position: 1, queued: true });
    expect(fake.insert).toHaveBeenCalledTimes(1);
  });

  it("rimuove esplicitamente il giocatore dalla coda", async () => {
    await expect(leaveMatchmakingQueue(11)).resolves.toEqual({ success: true });
    expect(fake.remove).toHaveBeenCalledTimes(1);
    expect(fake.deleteWhere).toHaveBeenCalledTimes(1);
  });
});
