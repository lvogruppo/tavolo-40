import { beforeEach, describe, expect, it, vi } from "vitest";

const fake = vi.hoisted(() => {
  const selectResults: unknown[][] = [];
  const limit = vi.fn(async () => selectResults.shift() ?? []);
  const where = vi.fn(() => ({ limit }));
  const from = vi.fn(() => ({ where }));
  const select = vi.fn(() => ({ from }));
  const values = vi.fn(() => ({ onDuplicateKeyUpdate: vi.fn(async () => undefined) }));
  const insert = vi.fn(() => ({ values }));
  const updateWhere = vi.fn(async () => undefined);
  const set = vi.fn(() => ({ where: updateWhere }));
  const update = vi.fn(() => ({ set }));
  const deleteWhere = vi.fn(async () => undefined);
  const remove = vi.fn(() => ({ where: deleteWhere }));
  return { selectResults, limit, where, from, select, values, insert, updateWhere, set, update, deleteWhere, remove, db: { select, insert, update, delete: remove } };
});

vi.mock("drizzle-orm/mysql2", () => ({ drizzle: vi.fn(() => fake.db) }));

import { createClubChallenge, joinClub, leaveClub, respondToClubChallenge } from "./db";

describe("flussi Club persistenti", () => {
  beforeEach(() => {
    process.env.DATABASE_URL = "mysql://test";
    fake.selectResults.length = 0;
    vi.clearAllMocks();
  });

  it("registra l’adesione quando il Club esiste e rifiuta un Club assente", async () => {
    fake.selectResults.push([{ clubId: "club-12345678" }]);
    await expect(joinClub(11, "club-12345678")).resolves.toEqual({ success: true });
    expect(fake.insert).toHaveBeenCalledTimes(1);

    fake.selectResults.push([]);
    await expect(joinClub(11, "club-missing")).rejects.toThrow("Club not found");
  });

  it("consente l’uscita a un membro e protegge il proprietario", async () => {
    fake.selectResults.push([{ role: "member" }]);
    await expect(leaveClub(11, "club-12345678")).resolves.toEqual({ success: true });
    expect(fake.remove).toHaveBeenCalledTimes(1);

    fake.selectResults.push([{ role: "owner" }]);
    await expect(leaveClub(11, "club-12345678")).rejects.toThrow("transfer ownership");
  });

  it("crea una sfida per un officer e rifiuta la sfida al medesimo Club", async () => {
    fake.selectResults.push([{ role: "officer" }], [{ id: "club-87654321" }]);
    await expect(createClubChallenge(11, { challengerClubId: "club-12345678", challengedClubId: "club-87654321", scheduledAt: null })).resolves.toMatchObject({ status: "proposed" });
    expect(fake.insert).toHaveBeenCalledTimes(1);

    await expect(createClubChallenge(11, { challengerClubId: "club-12345678", challengedClubId: "club-12345678", scheduledAt: null })).rejects.toThrow("cannot challenge itself");
  });

  it("rifiuta la proposta di sfida a un membro senza ruolo di gestione", async () => {
    fake.selectResults.push([{ role: "member" }]);
    await expect(createClubChallenge(11, { challengerClubId: "club-12345678", challengedClubId: "club-87654321", scheduledAt: null })).rejects.toThrow("Club manager permission required");
  });

  it("registra la risposta del responsabile e rifiuta una sfida non disponibile", async () => {
    fake.selectResults.push([{ id: "challenge-12345678", status: "proposed", challengedClubId: "club-87654321" }], [{ role: "owner" }]);
    await expect(respondToClubChallenge(11, "challenge-12345678", "accepted")).resolves.toEqual({ id: "challenge-12345678", status: "accepted" });
    expect(fake.update).toHaveBeenCalledTimes(1);

    fake.selectResults.push([{ id: "challenge-12345678", status: "declined", challengedClubId: "club-87654321" }]);
    await expect(respondToClubChallenge(11, "challenge-12345678", "accepted")).rejects.toThrow("not available");
  });

  it("rifiuta la risposta alla sfida per un membro senza ruolo di gestione", async () => {
    fake.selectResults.push([{ id: "challenge-12345678", status: "proposed", challengedClubId: "club-87654321" }], [{ role: "member" }]);
    await expect(respondToClubChallenge(11, "challenge-12345678", "accepted")).rejects.toThrow("Club manager permission required");
  });
});
