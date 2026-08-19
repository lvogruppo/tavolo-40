import { beforeEach, describe, expect, it, vi } from "vitest";

const fake = vi.hoisted(() => {
  const selectResults: unknown[][] = [];
  const limit = vi.fn(async () => selectResults.shift() ?? []);
  const where = vi.fn(() => {
    const result = selectResults.shift() ?? [];
    return { limit: vi.fn(async () => result), then: (resolve: (value: unknown[]) => unknown) => Promise.resolve(result).then(resolve) };
  });
  const from = vi.fn(() => ({ where }));
  const select = vi.fn(() => ({ from }));
  const updateWhere = vi.fn(async () => undefined);
  const set = vi.fn(() => ({ where: updateWhere }));
  const update = vi.fn(() => ({ set }));
  const values = vi.fn(async () => undefined);
  const insert = vi.fn(() => ({ values }));
  return { selectResults, limit, where, from, select, updateWhere, set, update, values, insert, db: { select, update, insert } };
});

vi.mock("drizzle-orm/mysql2", () => ({ drizzle: vi.fn(() => fake.db) }));

import { archivePrivateTable, regeneratePrivateInvitation, restoreArchivedPrivateTable, updatePrivateTableRules } from "./db";

const rules = { turnDurationSeconds: 90 as const, chatEnabled: false, inviteExpiryHours: 24 as const, tableName: "Tavolo rapido", tableDescription: "Solo amici" };

describe("flusso backend delle regole private", () => {
  beforeEach(() => {
    process.env.DATABASE_URL = "mysql://test";
    fake.selectResults.length = 0;
    vi.clearAllMocks();
  });

  it("consente al creatore di aggiornare un tavolo privato in attesa", async () => {
    fake.selectResults.push([{ id: "table-12345678", mode: "private_2v2", status: "waiting", hostUserId: 11, invitationToken: "invite-123456789012", invitationExpiresAt: 1, state: { version: 0, seatsFilled: 1 } }]);
    await expect(updatePrivateTableRules(11, "table-12345678", rules)).resolves.toMatchObject({ privateRules: rules });
    expect(fake.update).toHaveBeenCalledTimes(1);
    expect(fake.set).toHaveBeenCalledWith(expect.objectContaining({ state: expect.objectContaining({ privateRules: rules }) }));
  });

  it("rifiuta l’aggiornamento da parte di un partecipante non creatore", async () => {
    fake.selectResults.push([{ id: "table-12345678", mode: "private_2v2", status: "waiting", hostUserId: 12, invitationToken: null, invitationExpiresAt: null, state: {} }]);
    await expect(updatePrivateTableRules(11, "table-12345678", rules)).rejects.toThrow("Only the table host");
    expect(fake.update).not.toHaveBeenCalled();
  });

  it("blocca le modifiche dopo l’avvio della partita", async () => {
    fake.selectResults.push([{ id: "table-12345678", mode: "private_2v2", status: "in_progress", hostUserId: 11, invitationToken: null, invitationExpiresAt: null, state: {} }]);
    await expect(updatePrivateTableRules(11, "table-12345678", rules)).rejects.toThrow("before the game starts");
    expect(fake.update).not.toHaveBeenCalled();
  });

  it("rigenera il token soltanto per il creatore del tavolo privato in attesa", async () => {
    fake.selectResults.push([{ id: "table-12345678", mode: "private_2v2", status: "waiting", hostUserId: 11, invitationToken: "invite-123456789012", invitationExpiresAt: 1, state: { privateRules: rules } }], []);
    const result = await regeneratePrivateInvitation(11, "table-12345678");
    expect(result.invitationToken).toHaveLength(32);
    expect(result.invitationToken).not.toBe("invite-123456789012");
    expect(result.privateRules).toEqual(rules);
    expect(fake.set).toHaveBeenCalledWith(expect.objectContaining({ invitationToken: result.invitationToken, invitationExpiresAt: expect.any(Number) }));
  });

  it("blocca la rigenerazione invito per non-host e tavolo già avviato", async () => {
    fake.selectResults.push([{ id: "table-12345678", mode: "private_2v2", status: "waiting", hostUserId: 12, invitationToken: "old", invitationExpiresAt: 1, state: { privateRules: rules } }]);
    await expect(regeneratePrivateInvitation(11, "table-12345678")).rejects.toThrow("Only the table host");
    fake.selectResults.push([{ id: "table-12345678", mode: "private_2v2", status: "in_progress", hostUserId: 11, invitationToken: "old", invitationExpiresAt: 1, state: { privateRules: rules } }]);
    await expect(regeneratePrivateInvitation(11, "table-12345678")).rejects.toThrow("Only the table host");
  });

  it("archivia solo il tavolo privato inattivo del creatore e invalida l’invito", async () => {
    fake.selectResults.push([{ id: "table-12345678", mode: "private_2v2", status: "waiting", hostUserId: 11, invitationToken: "old-invite", invitationExpiresAt: 1, state: { privateRules: rules } }], []);
    await expect(archivePrivateTable(11, "table-12345678")).resolves.toMatchObject({ tableId: "table-12345678" });
    expect(fake.set).toHaveBeenCalledWith(expect.objectContaining({ status: "cancelled", invitationToken: null, invitationExpiresAt: null }));
  });

  it("rifiuta l’archiviazione per non-host, tavoli pubblici e tavoli già avviati", async () => {
    fake.selectResults.push([{ id: "table-12345678", mode: "private_2v2", status: "waiting", hostUserId: 12, state: {} }]);
    await expect(archivePrivateTable(11, "table-12345678")).rejects.toThrow("Only the table host");
    fake.selectResults.push([{ id: "table-12345678", mode: "public_2v2", status: "waiting", hostUserId: 11, state: {} }]);
    await expect(archivePrivateTable(11, "table-12345678")).rejects.toThrow("Private table not found");
    fake.selectResults.push([{ id: "table-12345678", mode: "private_2v2", status: "in_progress", hostUserId: 11, state: {} }]);
    await expect(archivePrivateTable(11, "table-12345678")).rejects.toThrow("Only inactive private tables");
  });

  it("ripristina un tavolo archiviato del creatore, emette un nuovo invito e avvisa gli invitati", async () => {
    fake.selectResults.push(
      [{ id: "table-12345678", mode: "private_2v2", status: "cancelled", hostUserId: 11, invitationToken: null, invitationExpiresAt: null, state: { privateRules: rules } }],
      [{ userId: 22 }, { userId: 22 }, { userId: 33 }, { userId: 11 }],
    );
    const result = await restoreArchivedPrivateTable(11, "table-12345678");
    expect(result.invitationToken).toHaveLength(32);
    expect(result.privateRules).toEqual(rules);
    expect(fake.set).toHaveBeenCalledWith(expect.objectContaining({ status: "waiting", phase: "lobby", invitationToken: result.invitationToken, finishedAt: null }));
    expect(fake.values).toHaveBeenCalledWith(expect.arrayContaining([expect.objectContaining({ userId: 22, kind: "table_restored" }), expect.objectContaining({ userId: 33, kind: "table_restored" })]));
  });

  it("blocca il ripristino per non-host e per tavolo non archiviato", async () => {
    fake.selectResults.push([{ id: "table-12345678", mode: "private_2v2", status: "cancelled", hostUserId: 12, state: { privateRules: rules } }]);
    await expect(restoreArchivedPrivateTable(11, "table-12345678")).rejects.toThrow("Only the table host");
    fake.selectResults.push([{ id: "table-12345678", mode: "private_2v2", status: "waiting", hostUserId: 11, state: { privateRules: rules } }]);
    await expect(restoreArchivedPrivateTable(11, "table-12345678")).rejects.toThrow("Only archived private tables");
    expect(fake.update).not.toHaveBeenCalled();
  });
});
