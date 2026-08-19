import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { createClub, createClubChallenge, createLobbyTable, createTournament, executeMultiplayerAction, finalizeMultiplayerGame, generateTournamentBracket, getLobbyInvite, getOrCreatePlayerOverview, getPublicTableSpectator, getTableRoom, joinClub, joinLobbyTable, leaveClub, leaveMatchmakingQueue, linkTournamentMatchToTable, listClubChallenges, listClubMembers, listClubs, listLeaderboard, listMessages, listMyClubMemberships, listMyPrivateLobbyTables, listPublicLobbyTables, listTournamentBracket, listTournaments, quickMatch, recordPracticeResult, registerTournamentTeam, reportTournamentMatchResult, respondToClubChallenge, sendMessage, transferClubOwnership, updateClubMemberRole, updatePlayerProfile } from "./db";
import { archivePrivateTable, regeneratePrivateInvitation, restoreArchivedPrivateTable, updatePrivateTableRules } from "./db";

const privateRulesInput = z.object({
  turnDurationSeconds: z.union([z.literal(30), z.literal(45), z.literal(60), z.literal(90)]),
  chatEnabled: z.boolean(),
  inviteExpiryHours: z.union([z.literal(1), z.literal(24), z.literal(72), z.literal(168)]),
  tableName: z.string().trim().min(3).max(48),
  tableDescription: z.string().trim().max(240),
});

const multiplayerActionBase = { actionId: z.string().min(8).max(48), expectedStateVersion: z.number().int().min(0) };
const multiplayerActionInput = z.discriminatedUnion("type", [
  z.object({ ...multiplayerActionBase, type: z.literal("draw_deck") }),
  z.object({ ...multiplayerActionBase, type: z.literal("take_discard") }),
  z.object({ ...multiplayerActionBase, type: z.literal("open_meld"), cardIds: z.array(z.string().min(3).max(32)).min(3).max(14) }),
  z.object({ ...multiplayerActionBase, type: z.literal("attach_meld"), meldId: z.string().min(3).max(48), cardIds: z.array(z.string().min(3).max(32)).min(1).max(14) }),
  z.object({ ...multiplayerActionBase, type: z.literal("replace_wildcard"), meldId: z.string().min(3).max(48), wildCardId: z.string().min(3).max(32), naturalCardId: z.string().min(3).max(32) }),
  z.object({ ...multiplayerActionBase, type: z.literal("discard"), cardId: z.string().min(3).max(32) }),
  z.object({ ...multiplayerActionBase, type: z.literal("take_pozzetto") }),
  z.object({ ...multiplayerActionBase, type: z.literal("close_hand"), finalDiscardId: z.string().min(3).max(32) }),
]);

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  profile: router({
    me: protectedProcedure.query(({ ctx }) => getOrCreatePlayerOverview(ctx.user.id)),
    update: protectedProcedure.input(z.object({ nickname: z.string().trim().min(3).max(32), avatarUrl: z.string().url().nullable().optional(), avatarKey: z.enum(["jade", "copper", "plum", "gold"]), bio: z.string().max(240).nullable().optional(), locale: z.enum(["it", "en", "es", "pt"]) })).mutation(({ ctx, input }) => updatePlayerProfile(ctx.user.id, input)),
  }),
  leaderboard: router({
    list: publicProcedure.input(z.object({ limit: z.number().int().min(1).max(100).default(25) })).query(({ input }) => listLeaderboard(input.limit)),
  }),
  tables: router({
    listPublic: publicProcedure.query(() => listPublicLobbyTables()),
    myPrivate: protectedProcedure.query(({ ctx }) => listMyPrivateLobbyTables(ctx.user.id)),
    create: protectedProcedure.input(z.object({ mode: z.enum(["public_2v2", "private_2v2"]), privateRules: privateRulesInput.optional() })).mutation(({ ctx, input }) => createLobbyTable(ctx.user.id, input.mode, input.privateRules)),
    invite: publicProcedure.input(z.object({ token: z.string().min(12).max(64) })).query(({ input }) => getLobbyInvite(input.token)),
    spectate: publicProcedure.input(z.object({ tableId: z.string().min(8).max(36) })).query(({ input }) => getPublicTableSpectator(input.tableId)),
    room: protectedProcedure.input(z.object({ tableId: z.string().min(8).max(36) })).query(({ ctx, input }) => getTableRoom(ctx.user.id, input.tableId)),
    join: protectedProcedure.input(z.object({ tableId: z.string().min(8).max(36), invitationToken: z.string().min(12).max(64).optional() })).mutation(({ ctx, input }) => joinLobbyTable(ctx.user.id, input.tableId, input.invitationToken)),
    updatePrivateRules: protectedProcedure.input(z.object({ tableId: z.string().min(8).max(36), privateRules: privateRulesInput })).mutation(({ ctx, input }) => updatePrivateTableRules(ctx.user.id, input.tableId, input.privateRules)),
    regenerateInvite: protectedProcedure.input(z.object({ tableId: z.string().min(8).max(36) })).mutation(({ ctx, input }) => regeneratePrivateInvitation(ctx.user.id, input.tableId)),
    archivePrivate: protectedProcedure.input(z.object({ tableId: z.string().min(8).max(36) })).mutation(({ ctx, input }) => archivePrivateTable(ctx.user.id, input.tableId)),
    restorePrivate: protectedProcedure.input(z.object({ tableId: z.string().min(8).max(36) })).mutation(({ ctx, input }) => restoreArchivedPrivateTable(ctx.user.id, input.tableId)),
    play: protectedProcedure.input(z.object({ tableId: z.string().min(8).max(36), action: multiplayerActionInput })).mutation(({ ctx, input }) => executeMultiplayerAction(ctx.user.id, input.tableId, input.action)),
    quickMatch: protectedProcedure.mutation(({ ctx }) => quickMatch(ctx.user.id)),
    leaveQueue: protectedProcedure.mutation(({ ctx }) => leaveMatchmakingQueue(ctx.user.id)),
    finalize: protectedProcedure.input(z.object({ tableId: z.string().min(8).max(36), teamAScore: z.number().int().min(-1000).max(5000), teamBScore: z.number().int().min(-1000).max(5000) })).mutation(({ ctx, input }) => finalizeMultiplayerGame(ctx.user.id, input)),
  }),
  clubs: router({
    list: publicProcedure.query(() => listClubs()),
    mine: protectedProcedure.query(({ ctx }) => listMyClubMemberships(ctx.user.id)),
    create: protectedProcedure.input(z.object({ name: z.string().trim().min(3).max(48), description: z.string().trim().max(500).nullable().optional() })).mutation(({ ctx, input }) => createClub(ctx.user.id, input)),
    join: protectedProcedure.input(z.object({ clubId: z.string().min(8).max(36) })).mutation(({ ctx, input }) => joinClub(ctx.user.id, input.clubId)),
    leave: protectedProcedure.input(z.object({ clubId: z.string().min(8).max(36) })).mutation(({ ctx, input }) => leaveClub(ctx.user.id, input.clubId)),
    members: protectedProcedure.input(z.object({ clubId: z.string().min(8).max(36) })).query(({ ctx, input }) => listClubMembers(ctx.user.id, input.clubId)),
    updateMemberRole: protectedProcedure.input(z.object({ clubId: z.string().min(8).max(36), memberUserId: z.number().int().positive(), role: z.enum(["officer", "member"]) })).mutation(({ ctx, input }) => updateClubMemberRole(ctx.user.id, input)),
    transferOwnership: protectedProcedure.input(z.object({ clubId: z.string().min(8).max(36), newOwnerUserId: z.number().int().positive() })).mutation(({ ctx, input }) => transferClubOwnership(ctx.user.id, input)),
    challenges: protectedProcedure.input(z.object({ clubId: z.string().min(8).max(36) })).query(({ ctx, input }) => listClubChallenges(ctx.user.id, input.clubId)),
    challenge: protectedProcedure.input(z.object({ challengerClubId: z.string().min(8).max(36), challengedClubId: z.string().min(8).max(36), scheduledAt: z.number().int().positive().nullable().optional() })).mutation(({ ctx, input }) => createClubChallenge(ctx.user.id, input)),
    respondChallenge: protectedProcedure.input(z.object({ challengeId: z.string().min(8).max(36), decision: z.enum(["accepted", "declined"]) })).mutation(({ ctx, input }) => respondToClubChallenge(ctx.user.id, input.challengeId, input.decision)),
  }),
  tournaments: router({
    list: publicProcedure.query(() => listTournaments()),
    create: protectedProcedure.input(z.object({ name: z.string().trim().min(3).max(80), description: z.string().trim().max(500).nullable().optional(), maxTeams: z.number().int().min(2).max(128), registrationClosesAt: z.number().int().positive(), startsAt: z.number().int().positive() }).refine(input => input.startsAt > input.registrationClosesAt, { message: "Start must follow registration close" })).mutation(({ ctx, input }) => createTournament(ctx.user.id, input)),
    register: protectedProcedure.input(z.object({ tournamentId: z.string().min(8).max(36), teamName: z.string().trim().min(3).max(64) })).mutation(({ ctx, input }) => registerTournamentTeam(ctx.user.id, input.tournamentId, input.teamName)),
    generateBracket: protectedProcedure.input(z.object({ tournamentId: z.string().min(8).max(36) })).mutation(({ ctx, input }) => generateTournamentBracket(ctx.user.id, input.tournamentId)),
    bracket: publicProcedure.input(z.object({ tournamentId: z.string().min(8).max(36) })).query(({ input }) => listTournamentBracket(input.tournamentId)),
    linkTable: protectedProcedure.input(z.object({ matchId: z.string().min(8).max(36), tableId: z.string().min(8).max(36) })).mutation(({ ctx, input }) => linkTournamentMatchToTable(ctx.user.id, input)),
    reportMatch: protectedProcedure.input(z.object({ matchId: z.string().min(8).max(36), winnerParticipantId: z.string().min(8).max(36) })).mutation(({ ctx, input }) => reportTournamentMatchResult(ctx.user.id, input)),
  }),
  chat: router({
    list: protectedProcedure.input(z.object({ channel: z.enum(["lobby", "table", "club", "tournament"]), channelId: z.string().min(1).max(64) })).query(({ ctx, input }) => listMessages(ctx.user.id, input.channel, input.channelId)),
    send: protectedProcedure.input(z.object({ channel: z.enum(["lobby", "table", "club", "tournament"]), channelId: z.string().min(1).max(64), body: z.string().trim().min(1).max(800) })).mutation(({ ctx, input }) => sendMessage(ctx.user.id, input)),
  }),
  practice: router({
    record: protectedProcedure.input(z.object({ playerScore: z.number().int().min(-1000).max(5000), opponentScore: z.number().int().min(-1000).max(5000) })).mutation(({ ctx, input }) => recordPracticeResult(ctx.user.id, input)),
  }),
});

export type AppRouter = typeof appRouter;
