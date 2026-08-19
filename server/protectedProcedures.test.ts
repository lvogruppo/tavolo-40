import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function createGuestContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

function createMemberContext(): TrpcContext {
  return {
    user: { id: 987654, openId: "test-member", name: "Test member", email: null, loginMethod: "test", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("protected procedures", () => {
  it("rejects unauthenticated Club management", async () => {
    const caller = appRouter.createCaller(createGuestContext());
    await expect(caller.clubs.mine()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.clubs.create({ name: "Club prova", description: null })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.clubs.join({ clubId: "club-12345678" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.clubs.leave({ clubId: "club-12345678" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.clubs.members({ clubId: "club-12345678" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.clubs.updateMemberRole({ clubId: "club-12345678", memberUserId: 987655, role: "officer" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.clubs.transferOwnership({ clubId: "club-12345678", newOwnerUserId: 987655 })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.clubs.challenges({ clubId: "club-12345678" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.clubs.challenge({ challengerClubId: "club-12345678", challengedClubId: "club-87654321", scheduledAt: null })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.clubs.respondChallenge({ challengeId: "challenge-12345678", decision: "accepted" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("rejects unauthenticated table and chat mutations", async () => {
    const caller = appRouter.createCaller(createGuestContext());
    await expect(caller.tables.quickMatch()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.tables.leaveQueue()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.tables.finalize({ tableId: "table-12345678", teamAScore: 120, teamBScore: 80 })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.tables.play({ tableId: "table-12345678", action: { type: "draw_deck", actionId: "action-12345678", expectedStateVersion: 0 } })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.tables.updatePrivateRules({ tableId: "table-12345678", privateRules: { turnDurationSeconds: 60, chatEnabled: true, inviteExpiryHours: 168 } })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.practice.record({ playerScore: 120, opponentScore: 80 })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.chat.send({ channel: "lobby", channelId: "global", body: "Hello table" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("rejects unauthenticated tournament result reporting", async () => {
    const caller = appRouter.createCaller(createGuestContext());
    await expect(caller.tournaments.reportMatch({ matchId: "match-12345678", winnerParticipantId: "team-12345678" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("rejects an authenticated non-owner from changing a Club role", async () => {
    const caller = appRouter.createCaller(createMemberContext());
    await expect(caller.clubs.updateMemberRole({ clubId: "club-12345678", memberUserId: 987655, role: "officer" })).rejects.toThrow("Only the Club owner can change roles");
  });

  it("rejects an authenticated non-owner from transferring Club ownership", async () => {
    const caller = appRouter.createCaller(createMemberContext());
    await expect(caller.clubs.transferOwnership({ clubId: "club-12345678", newOwnerUserId: 987655 })).rejects.toThrow("Only the Club owner can transfer ownership");
  });

  it("rejects unsupported private-table rule values at the API boundary", async () => {
    const caller = appRouter.createCaller(createMemberContext());
    await expect(caller.tables.updatePrivateRules({ tableId: "table-12345678", privateRules: { turnDurationSeconds: 31 as 30, chatEnabled: true, inviteExpiryHours: 168 } })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
