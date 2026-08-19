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
  return { selectResults, limit, orderBy, where, innerJoin, from, select, values, insert, db: { select, insert } };
});

vi.mock("drizzle-orm/mysql2", () => ({ drizzle: vi.fn(() => fake.db) }));

import { createLobbyTable, getLobbyInvite, getTableRoom } from "./db";

function queueNewOverview() {
  fake.selectResults.push(
    [],
    [{ userId: 11, nickname: "Host", locale: "it", avatarKey: "jade", onboardingCompleted: 1 }],
    [],
    [{ userId: 11, gamesPlayed: 0, wins: 0, losses: 0, draws: 0, totalPoints: 0, bestScore: 0, experience: 0, level: 1, currentStreak: 0, bestStreak: 0 }],
    [],
    [],
  );
}

describe("creazione backend dei tavoli con regole private", () => {
  beforeEach(() => {
    process.env.DATABASE_URL = "mysql://test";
    fake.selectResults.length = 0;
    vi.clearAllMocks();
  });

  it("persiste le regole e calcola la scadenza per un tavolo privato", async () => {
    queueNewOverview();
    const before = Date.now();
    const result = await createLobbyTable(11, "private_2v2", { turnDurationSeconds: 45, chatEnabled: false, inviteExpiryHours: 24, tableName: "Serata di prova", tableDescription: "Tavolo riservato" });
    const tableInsert = fake.values.mock.calls.map(([value]) => value).find(value => value?.mode === "private_2v2");
    expect(result.privateRules).toEqual({ turnDurationSeconds: 45, chatEnabled: false, inviteExpiryHours: 24, tableName: "Serata di prova", tableDescription: "Tavolo riservato" });
    expect(result.invitationToken).toHaveLength(32);
    expect(result.invitationExpiresAt).toBeGreaterThanOrEqual(before + 86_400_000);
    expect(tableInsert).toMatchObject({ mode: "private_2v2", invitationToken: expect.any(String), state: { privateRules: result.privateRules } });
  });

  it("does not persist private rules or invitation state for a public table", async () => {
    queueNewOverview();
    const result = await createLobbyTable(11, "public_2v2", { turnDurationSeconds: 90, chatEnabled: false, inviteExpiryHours: 1 });
    const tableInsert = fake.values.mock.calls.map(([value]) => value).find(value => value?.mode === "public_2v2");
    expect(result).toMatchObject({ mode: "public_2v2", invitationToken: null, invitationExpiresAt: null, privateRules: null });
    expect(tableInsert).toMatchObject({ mode: "public_2v2", invitationToken: null, invitationExpiresAt: null, state: { version: 0, seatsFilled: 1 } });
    expect(tableInsert.state).not.toHaveProperty("privateRules");
  });

  it("keeps the same private rules through create, invite and room", async () => {
    queueNewOverview();
    const selectedRules = { turnDurationSeconds: 45 as const, chatEnabled: false, inviteExpiryHours: 72 as const, tableName: "Tavolo squadre", tableDescription: "Accesso invitati" };
    const created = await createLobbyTable(11, "private_2v2", selectedRules);
    const table = fake.values.mock.calls.map(([value]) => value).find(value => value?.id === created.id);
    fake.selectResults.push([table]);
    await expect(getLobbyInvite(created.invitationToken!)).resolves.toMatchObject({ privateRules: selectedRules });
    fake.selectResults.push([table], [{ tableId: created.id, userId: 11, position: "north" }], []);
    await expect(getTableRoom(11, created.id)).resolves.toMatchObject({ privateRules: selectedRules, canManagePrivateRules: true });
  });

  it("does not expose rules in invite or room responses for a public table", async () => {
    queueNewOverview();
    const created = await createLobbyTable(11, "public_2v2");
    const inserted = fake.values.mock.calls.map(([value]) => value).find(value => value?.id === created.id);
    const publicTableWithUnexpectedInvite = { ...inserted, invitationToken: "unexpected-public-token", invitationExpiresAt: Date.now() + 60_000, state: { ...inserted.state, privateRules: { turnDurationSeconds: 90, chatEnabled: false, inviteExpiryHours: 1 } } };
    fake.selectResults.push([publicTableWithUnexpectedInvite]);
    await expect(getLobbyInvite("unexpected-public-token")).resolves.toMatchObject({ privateRules: null });
    fake.selectResults.push([publicTableWithUnexpectedInvite], [{ tableId: created.id, userId: 11, position: "north" }], []);
    await expect(getTableRoom(11, created.id)).resolves.toMatchObject({ privateRules: null, canManagePrivateRules: false });
  });
});
