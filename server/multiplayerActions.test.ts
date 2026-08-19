import { beforeEach, describe, expect, it, vi } from "vitest";

const fake = vi.hoisted(() => {
  const results: unknown[][] = [];
  const query = () => {
    const result = results.shift() ?? [];
    return { limit: vi.fn(async () => result), then: (resolve: (value: unknown[]) => unknown) => Promise.resolve(result).then(resolve), orderBy: vi.fn(() => ({ limit: vi.fn(async () => result) })) };
  };
  const where = vi.fn(query);
  const from = vi.fn(() => ({ where, orderBy: vi.fn(() => ({ limit: vi.fn(async () => results.shift() ?? []) })) }));
  const select = vi.fn(() => ({ from }));
  const updateWhere = vi.fn(async () => undefined);
  const set = vi.fn(() => ({ where: updateWhere }));
  const update = vi.fn(() => ({ set }));
  const values = vi.fn(async () => undefined);
  const insert = vi.fn(() => ({ values }));
  return { results, select, from, where, update, set, updateWhere, insert, values, db: { select, update, insert } };
});

vi.mock("drizzle-orm/mysql2", () => ({ drizzle: vi.fn(() => fake.db) }));

import { executeMultiplayerAction } from "./db";
import { createPersistedClassicPairsState } from "../shared/game/multiplayerContracts";

const table = { id: "table-12345678", status: "in_progress" as const };
const game = { id: "game-12345678", tableId: table.id, status: "active" as const, startedAt: 1 };
const seats = [
  { tableId: table.id, userId: 11, position: "north" as const, team: "a" as const },
  { tableId: table.id, userId: 12, position: "east" as const, team: "b" as const },
  { tableId: table.id, userId: 13, position: "south" as const, team: "a" as const },
  { tableId: table.id, userId: 14, position: "west" as const, team: "b" as const },
];

describe("azioni multiplayer autorevoli", () => {
  beforeEach(() => { process.env.DATABASE_URL = "mysql://test"; fake.results.length = 0; vi.clearAllMocks(); });

  it("applica una pescata del giocatore attivo, incrementa la versione e restituisce solo la mano del richiedente", async () => {
    const state = createPersistedClassicPairsState(game.id, table.id, Date.now(), () => .42);
    fake.results.push([table], [game], seats, [{ gameId: game.id, tableId: table.id, stateVersion: 0, state }], []);
    const result = await executeMultiplayerAction(11, table.id, { type: "draw_deck", actionId: "action-12345678", expectedStateVersion: 0 });
    expect(result.idempotent).toBe(false);
    expect(result.snapshot.phase).toBe("play");
    expect(result.snapshot.hand).toHaveLength(12);
    expect(JSON.stringify(result.snapshot)).not.toContain(state.hands.east[0].id);
    expect(fake.set).toHaveBeenCalledWith(expect.objectContaining({ stateVersion: 1 }));
    expect(fake.values).toHaveBeenCalledWith(expect.objectContaining({ actionId: "action-12345678", stateVersion: 1 }));
  });

  it("restituisce in modo idempotente la ricevuta di un actionId già registrato", async () => {
    const state = createPersistedClassicPairsState(game.id, table.id, Date.now(), () => .42);
    fake.results.push([table], [game], seats, [{ gameId: game.id, tableId: table.id, stateVersion: 1, state }], [{ actionId: "action-12345678", stateVersion: 1 }]);
    const result = await executeMultiplayerAction(11, table.id, { type: "draw_deck", actionId: "action-12345678", expectedStateVersion: 0 });
    expect(result.idempotent).toBe(true);
    expect(result.receipt.resultingStateVersion).toBe(1);
    expect(fake.update).not.toHaveBeenCalled();
    expect(fake.insert).not.toHaveBeenCalled();
  });

  it("blocca l’azione di un posto che non ha il turno", async () => {
    const state = createPersistedClassicPairsState(game.id, table.id, Date.now(), () => .42);
    fake.results.push([table], [game], seats, [{ gameId: game.id, tableId: table.id, stateVersion: 0, state }], []);
    await expect(executeMultiplayerAction(12, table.id, { type: "draw_deck", actionId: "action-98765432", expectedStateVersion: 0 })).rejects.toThrow("It is not your turn");
    expect(fake.update).not.toHaveBeenCalled();
  });
});
