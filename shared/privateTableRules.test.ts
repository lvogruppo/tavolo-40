import { describe, expect, it } from "vitest";
import { buildStartedTableState, canConfigurePrivateTableRules, DEFAULT_PRIVATE_TABLE_RULES, normalizePrivateTableRules, privateRulesForTableMode } from "./privateTableRules";

describe("private table rules", () => {
  it("uses the private-table defaults when a rule set is omitted", () => {
    expect(normalizePrivateTableRules()).toEqual(DEFAULT_PRIVATE_TABLE_RULES);
  });

  it("normalizes private table metadata while preserving the configured turn duration", () => {
    expect(normalizePrivateTableRules({ tableName: "  Tavolo del venerdì  ", tableDescription: "  Una mano rilassata  ", turnDurationSeconds: 30 })).toMatchObject({ tableName: "Tavolo del venerdì", tableDescription: "Una mano rilassata", turnDurationSeconds: 30 });
  });

  it("preserves the supported creator-selected values", () => {
    expect(normalizePrivateTableRules({ turnDurationSeconds: 90, chatEnabled: false, inviteExpiryHours: 24, tableName: "Partita serale", tableDescription: "Solo per invito" })).toEqual({ turnDurationSeconds: 90, chatEnabled: false, inviteExpiryHours: 24, tableName: "Partita serale", tableDescription: "Solo per invito" });
  });

  it("falls back safely for unsupported duration and expiry values", () => {
    expect(normalizePrivateTableRules({ turnDurationSeconds: 999 as 60, inviteExpiryHours: 999 as 168, chatEnabled: false })).toEqual({ ...DEFAULT_PRIVATE_TABLE_RULES, chatEnabled: false });
  });

  it("allows only the waiting private-table creator to configure rules", () => {
    expect(canConfigurePrivateTableRules({ mode: "private_2v2", status: "waiting", hostUserId: 12 }, 12)).toBe(true);
    expect(canConfigurePrivateTableRules({ mode: "private_2v2", status: "waiting", hostUserId: 12 }, 99)).toBe(false);
    expect(canConfigurePrivateTableRules({ mode: "public_2v2", status: "waiting", hostUserId: 12 }, 12)).toBe(false);
    expect(canConfigurePrivateTableRules({ mode: "private_2v2", status: "in_progress", hostUserId: 12 }, 12)).toBe(false);
  });

  it("never exposes private rules for a public table", () => {
    const state = { privateRules: { turnDurationSeconds: 90, chatEnabled: false, inviteExpiryHours: 24, tableName: "Partita serale", tableDescription: "Solo per invito" } };
    expect(privateRulesForTableMode("public_2v2", state)).toBeNull();
    expect(privateRulesForTableMode("private_2v2", state)).toEqual(state.privateRules);
  });

  it("preserves private rules when a waiting table starts", () => {
    const previousState = { version: 4, seatsFilled: 3, privateRules: { turnDurationSeconds: 45, chatEnabled: false, inviteExpiryHours: 72, tableName: "Burraco", tableDescription: "" } };
    expect(buildStartedTableState(previousState, 4, 1_000)).toEqual({ version: 0, seatsFilled: 4, mode: "classic_pairs", privateRules: previousState.privateRules, turnDurationSeconds: 45, turnStartedAt: 1_000, turnDeadlineAt: 46_000 });
  });
});
