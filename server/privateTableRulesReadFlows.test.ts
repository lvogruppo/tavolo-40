import { beforeEach, describe, expect, it, vi } from "vitest";

const fake = vi.hoisted(() => {
  const selectResults: unknown[][] = [];
  const limit = vi.fn(async () => selectResults.shift() ?? []);
  const orderBy = vi.fn(() => ({ limit }));
  const where = vi.fn(() => ({ limit, orderBy, then: (resolve: (value: unknown[]) => unknown) => Promise.resolve(selectResults.shift() ?? []).then(resolve) }));
  const from = vi.fn(() => ({ where }));
  const select = vi.fn(() => ({ from }));
  return { selectResults, limit, orderBy, where, from, select, db: { select } };
});

vi.mock("drizzle-orm/mysql2", () => ({ drizzle: vi.fn(() => fake.db) }));

import { getLobbyInvite, getTableRoom } from "./db";

const privateState = { version: 0, seatsFilled: 1, privateRules: { turnDurationSeconds: 45, chatEnabled: false, inviteExpiryHours: 72 } };

describe("lettura backend delle regole private", () => {
  beforeEach(() => {
    process.env.DATABASE_URL = "mysql://test";
    fake.selectResults.length = 0;
    vi.clearAllMocks();
  });

  it("espone le regole nel percorso di invito privato", async () => {
    fake.selectResults.push([{ id: "table-12345678", mode: "private_2v2", status: "waiting", invitationExpiresAt: Date.now() + 60_000, state: privateState }]);
    await expect(getLobbyInvite("invite-123456789012")).resolves.toMatchObject({ id: "table-12345678", privateRules: privateState.privateRules });
  });

  it("espone le regole e il permesso di gestione nella sala del creatore", async () => {
    fake.selectResults.push(
      [{ id: "table-12345678", mode: "private_2v2", status: "waiting", hostUserId: 11, state: privateState }],
      [{ tableId: "table-12345678", userId: 11, position: "north" }],
      [],
    );
    await expect(getTableRoom(11, "table-12345678")).resolves.toMatchObject({ privateRules: privateState.privateRules, canManagePrivateRules: true });
  });

  it("non espone regole né privilegi privati per un tavolo pubblico", async () => {
    fake.selectResults.push(
      [{ id: "table-12345678", mode: "public_2v2", status: "waiting", hostUserId: 11, state: privateState }],
      [{ tableId: "table-12345678", userId: 11, position: "north" }],
      [],
    );
    await expect(getTableRoom(11, "table-12345678")).resolves.toMatchObject({ privateRules: null, canManagePrivateRules: false });
  });
});
