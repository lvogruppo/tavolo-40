import { and, asc, desc, eq, or } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { clubChallenges, clubMemberships, clubs, games, gameMoves, gameSeats, gameStates, gameTables, InsertUser, matchmakingQueue, messages, playerAchievements, playerStats, profiles, tableNotifications, tournamentMatches, tournamentParticipants, tournaments, users } from "../drizzle/schema";
import { ENV } from "./_core/env";
import { nanoid } from "nanoid";
import { buildEliminationBracket } from "../shared/tournamentBracket";
import { buildMatchSeatAssignments, queuePosition } from "../shared/matchmaking";
import { canChangeClubRoles, canLeaveClub, canManageClubChallenges, canTransferClubOwnership } from "../shared/clubPermissions";
import { determineWinningTeam } from "../shared/gameResult";
import { calculateNextPlayerStats } from "../shared/playerStats";
import { buildGameFinalization } from "../shared/gameFinalization";
import { buildStartedTableState, canArchivePrivateTable, canConfigurePrivateTableRules, canRestorePrivateTable, normalizePrivateTableRules, privateRulesForTableMode, type PrivateTableRules } from "../shared/privateTableRules";
import { applyClassicPairsMultiplayerAction, createPersistedClassicPairsState, createPrivateClassicPairsSnapshot, createPublicClassicPairsSnapshot, expireClassicPairsMultiplayerTurn, type MultiplayerActionInput, type PersistedClassicPairsState } from "../shared/game/multiplayerContracts";
import { isBurraco, scoreTeam, teamForSeat } from "../shared/game/classicPairsEngine";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try { _db = drizzle(process.env.DATABASE_URL); }
    catch (error) { console.warn("[Database] Failed to connect:", error); _db = null; }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) { console.warn("[Database] Cannot upsert user: database not available"); return; }
  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  (["name", "email", "loginMethod"] as const).forEach(field => {
    if (user[field] !== undefined) { values[field] = user[field] ?? null; updateSet[field] = user[field] ?? null; }
  });
  values.lastSignedIn = user.lastSignedIn ?? new Date();
  updateSet.lastSignedIn = values.lastSignedIn;
  if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
  else if (user.openId === ENV.ownerOpenId) { values.role = "admin"; updateSet.role = "admin"; }
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

function defaultNickname(userId: number) { return `Player-${userId}`; }

export async function getOrCreatePlayerOverview(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const now = Date.now();
  let profile = (await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1))[0];
  if (!profile) {
    await db.insert(profiles).values({ userId, nickname: defaultNickname(userId), locale: "it", createdAt: now, updatedAt: now });
    profile = (await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1))[0]!;
  }
  let stats = (await db.select().from(playerStats).where(eq(playerStats.userId, userId)).limit(1))[0];
  if (!stats) {
    await db.insert(playerStats).values({ userId, updatedAt: now });
    stats = (await db.select().from(playerStats).where(eq(playerStats.userId, userId)).limit(1))[0]!;
  }
  const achievementLabels: Record<string, string> = { "first-hand": "First hand", "five-wins": "Five wins", "three-streak": "Three-game streak" };
  const achievements = (await db.select().from(playerAchievements).where(eq(playerAchievements.userId, userId))).map(achievement => ({ id: achievement.achievementId, label: achievementLabels[achievement.achievementId] ?? achievement.achievementId, unlockedAt: achievement.unlockedAt }));
  const history = await db.select({ id: games.id, status: games.status, winningTeam: games.winningTeam, teamAScore: games.teamAScore, teamBScore: games.teamBScore, startedAt: games.startedAt, finishedAt: games.finishedAt })
    .from(games).innerJoin(gameSeats, eq(games.tableId, gameSeats.tableId)).where(eq(gameSeats.userId, userId)).orderBy(desc(games.startedAt)).limit(20);
  const archivedTables = await db.select().from(gameTables).where(and(eq(gameTables.hostUserId, userId), eq(gameTables.mode, "private_2v2"), eq(gameTables.status, "cancelled"))).orderBy(desc(gameTables.finishedAt)).limit(20);
  const notifications = await db.select().from(tableNotifications).where(eq(tableNotifications.userId, userId)).orderBy(desc(tableNotifications.createdAt)).limit(20);
  return {
    profile,
    stats,
    achievements,
    history,
    archivedTables: archivedTables.map(table => ({ id: table.id, archivedAt: table.finishedAt ?? table.updatedAt, privateRules: privateRulesForTableMode(table.mode, table.state) })),
    notifications,
  };
}

export async function updatePlayerProfile(userId: number, input: { nickname: string; avatarUrl?: string | null; avatarKey: "jade" | "copper" | "plum" | "gold"; bio?: string | null; locale: "it" | "en" | "es" | "pt" }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await getOrCreatePlayerOverview(userId);
  const nickname = input.nickname.trim();
  await db.update(profiles).set({ nickname, avatarUrl: input.avatarUrl ?? null, avatarKey: input.avatarKey, bio: input.bio ?? null, locale: input.locale, onboardingCompleted: 1, updatedAt: Date.now() }).where(eq(profiles.userId, userId));
  return getOrCreatePlayerOverview(userId);
}

export async function listLeaderboard(limit: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({ userId: playerStats.userId, nickname: profiles.nickname, avatarUrl: profiles.avatarUrl, level: playerStats.level, totalPoints: playerStats.totalPoints, wins: playerStats.wins, gamesPlayed: playerStats.gamesPlayed })
    .from(playerStats).innerJoin(profiles, eq(playerStats.userId, profiles.userId)).orderBy(desc(playerStats.totalPoints), desc(playerStats.wins)).limit(limit);
}

export async function createLobbyTable(userId: number, mode: "public_2v2" | "private_2v2", inputRules?: Partial<PrivateTableRules>) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const now = Date.now();
  const overview = await getOrCreatePlayerOverview(userId);
  const id = nanoid(14);
  const invitationToken = mode === "private_2v2" ? nanoid(32) : null;
  const privateRules = mode === "private_2v2" ? normalizePrivateTableRules(inputRules) : null;
  const invitationExpiresAt = invitationToken && privateRules ? now + 1000 * 60 * 60 * privateRules.inviteExpiryHours : null;
  await db.insert(gameTables).values({ id, mode, status: "waiting", phase: "lobby", hostUserId: userId, invitationToken, invitationExpiresAt, state: { version: 0, seatsFilled: 1, ...(privateRules ? { privateRules } : {}) }, createdAt: now, updatedAt: now });
  await db.insert(gameSeats).values({ tableId: id, userId, displayName: overview.profile.nickname, position: "north", team: "a", status: "ready", updatedAt: now });
  return { id, mode, invitationToken, invitationExpiresAt, privateRules };
}

export async function listPublicLobbyTables() {
  const db = await getDb();
  if (!db) return [];
  const tables = await db.select({ id: gameTables.id, mode: gameTables.mode, hostUserId: gameTables.hostUserId, createdAt: gameTables.createdAt, updatedAt: gameTables.updatedAt })
    .from(gameTables).where(and(eq(gameTables.status, "waiting"), eq(gameTables.mode, "public_2v2"))).orderBy(desc(gameTables.updatedAt)).limit(30);
  return Promise.all(tables.filter(table => table.mode === "public_2v2").map(async table => ({ ...table, seatCount: (await db.select({ position: gameSeats.position }).from(gameSeats).where(eq(gameSeats.tableId, table.id))).length })));
}

export async function listMyPrivateLobbyTables(userId: number) {
  const db = await getDb();
  if (!db) return [];
  const tables = await db.select().from(gameTables).where(and(eq(gameTables.hostUserId, userId), eq(gameTables.mode, "private_2v2"), eq(gameTables.status, "waiting"))).orderBy(desc(gameTables.updatedAt)).limit(12);
  return tables.filter(table => table.mode === "private_2v2" && table.hostUserId === userId).map(table => ({
    id: table.id,
    invitationToken: table.invitationToken,
    invitationExpiresAt: table.invitationExpiresAt,
    privateRules: privateRulesForTableMode(table.mode, table.state),
  }));
}

export async function getLobbyInvite(token: string) {
  const db = await getDb();
  if (!db) return undefined;
  const table = (await db.select().from(gameTables).where(eq(gameTables.invitationToken, token)).limit(1))[0];
  if (!table || table.status !== "waiting" || !table.invitationExpiresAt || table.invitationExpiresAt < Date.now()) return undefined;
  return { id: table.id, mode: table.mode, expiresAt: table.invitationExpiresAt, privateRules: privateRulesForTableMode(table.mode, table.state) };
}

export async function getTableRoom(userId: number, tableId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const table = (await db.select().from(gameTables).where(eq(gameTables.id, tableId)).limit(1))[0];
  if (!table) throw new Error("Table not found");
  const seats = await db.select().from(gameSeats).where(eq(gameSeats.tableId, tableId));
  if (!seats.some(seat => seat.userId === userId) && table.hostUserId !== userId) throw new Error("Table seat required");
  const game = (await db.select().from(games).where(eq(games.tableId, tableId)).orderBy(desc(games.startedAt)).limit(1))[0] ?? null;
  const currentSeat = seats.find(seat => seat.userId === userId) ?? null;
  let currentTable = table;
  let persistedState = game?.status === "active" ? (await db.select().from(gameStates).where(eq(gameStates.gameId, game.id)).limit(1))[0] ?? null : null;
  if (game?.status === "active" && persistedState) {
    const reconciled = await reconcileExpiredMultiplayerTurn(db, currentTable, game, seats, persistedState);
    currentTable = reconciled.table;
    persistedState = reconciled.stateRow;
  }
  const multiplayer = persistedState && currentSeat ? createPrivateClassicPairsSnapshot(persistedState.state as PersistedClassicPairsState, persistedState.stateVersion, currentSeat.position) : null;
  return { table: currentTable, seats, game, multiplayer, privateRules: privateRulesForTableMode(currentTable.mode, currentTable.state), canManagePrivateRules: canConfigurePrivateTableRules(currentTable, userId), canArchivePrivateTable: canArchivePrivateTable(currentTable, userId), canRestorePrivateTable: canRestorePrivateTable(currentTable, userId) };
}

export async function getPublicTableSpectator(tableId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const table = (await db.select().from(gameTables).where(eq(gameTables.id, tableId)).limit(1))[0];
  if (!table || table.mode !== "public_2v2" || table.status !== "in_progress") throw new Error("Public live table not found");
  const game = (await db.select().from(games).where(and(eq(games.tableId, tableId), eq(games.status, "active"))).orderBy(desc(games.startedAt)).limit(1))[0];
  if (!game) throw new Error("Public live game not found");
  const seats = await db.select({ position: gameSeats.position, displayName: gameSeats.displayName, team: gameSeats.team }).from(gameSeats).where(eq(gameSeats.tableId, tableId));
  let stateRow = (await db.select().from(gameStates).where(eq(gameStates.gameId, game.id)).limit(1))[0];
  if (!stateRow) throw new Error("Public game state is unavailable");
  const fullSeats = await db.select().from(gameSeats).where(eq(gameSeats.tableId, tableId));
  const reconciled = await reconcileExpiredMultiplayerTurn(db, table, game, fullSeats, stateRow);
  stateRow = reconciled.stateRow;
  return { table: { id: table.id, mode: table.mode, status: reconciled.table.status, phase: reconciled.table.phase }, seats, multiplayer: createPublicClassicPairsSnapshot(reconciled.state, stateRow.stateVersion) };
}

const moveTypeForAction = { draw_deck: "draw", take_discard: "take_discard", open_meld: "open_meld", attach_meld: "attach_card", replace_wildcard: "replace_wildcard", discard: "discard", take_pozzetto: "take_pozzetto", close_hand: "close" } as const;

function readPersistedClassicPairsState(value: Record<string, unknown>, gameId: string, tableId: string): PersistedClassicPairsState {
  if (value.schemaVersion !== 1 || value.gameId !== gameId || value.tableId !== tableId || !Array.isArray(value.drawPile) || !Array.isArray(value.discardPile) || !value.hands || !value.melds) throw new Error("Multiplayer state is unavailable");
  const legacy = value as unknown as Partial<PersistedClassicPairsState>;
  const turnDurationSeconds = typeof legacy.turnDurationSeconds === "number" && legacy.turnDurationSeconds > 0 ? legacy.turnDurationSeconds : 60;
  const turnStartedAt = typeof legacy.turnStartedAt === "number" ? legacy.turnStartedAt : Date.now();
  const turnDeadlineAt = typeof legacy.turnDeadlineAt === "number" ? legacy.turnDeadlineAt : turnStartedAt + turnDurationSeconds * 1000;
  return { ...legacy, turnDurationSeconds, turnStartedAt, turnDeadlineAt } as PersistedClassicPairsState;
}

function tableTurnState(tableState: Record<string, unknown> | null, state: PersistedClassicPairsState) {
  return { ...(tableState ?? {}), turnDurationSeconds: state.turnDurationSeconds, turnStartedAt: state.turnStartedAt, turnDeadlineAt: state.turnDeadlineAt };
}

async function reconcileExpiredMultiplayerTurn(db: any, table: any, game: any, seats: any[], stateRow: any) {
  const state = readPersistedClassicPairsState(stateRow.state, game.id, table.id);
  const now = Date.now();
  const nextState = expireClassicPairsMultiplayerTurn(state, now);
  if (nextState === state) return { stateRow, state, table };
  const nextStateVersion = stateRow.stateVersion + 1;
  await db.update(gameStates).set({ state: nextState, stateVersion: nextStateVersion, updatedAt: now }).where(and(eq(gameStates.gameId, game.id), eq(gameStates.stateVersion, stateRow.stateVersion)));
  await db.insert(gameMoves).values({ id: nanoid(14), gameId: game.id, tableId: table.id, actorUserId: null, actionId: `timeout-${stateRow.stateVersion}`, turnNumber: state.turnNumber, moveType: "discard", payload: { type: "timeout", expiredStateVersion: stateRow.stateVersion }, stateVersion: nextStateVersion, createdAt: now });
  const nextTable = { ...table, state: tableTurnState(table.state, nextState), stateVersion: nextStateVersion, phase: nextState.phase === "choose" ? "draw" : nextState.phase === "complete" ? "scoring" : "play", currentPlayerUserId: nextState.phase === "complete" ? null : seats.find(candidate => candidate.position === nextState.activePosition)?.userId ?? null, turnNumber: nextState.turnNumber, updatedAt: now };
  await db.update(gameTables).set({ state: nextTable.state, stateVersion: nextTable.stateVersion, phase: nextTable.phase, currentPlayerUserId: nextTable.currentPlayerUserId, turnNumber: nextTable.turnNumber, updatedAt: now }).where(eq(gameTables.id, table.id));
  return { stateRow: { ...stateRow, state: nextState, stateVersion: nextStateVersion, updatedAt: now }, state: nextState, table: nextTable };
}

export async function executeMultiplayerAction(actorUserId: number, tableId: string, input: MultiplayerActionInput) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const table = (await db.select().from(gameTables).where(eq(gameTables.id, tableId)).limit(1))[0];
  if (!table || table.status !== "in_progress") throw new Error("Active table not found");
  const game = (await db.select().from(games).where(and(eq(games.tableId, tableId), eq(games.status, "active"))).orderBy(desc(games.startedAt)).limit(1))[0];
  if (!game) throw new Error("Active game not found");
  const seats = await db.select().from(gameSeats).where(eq(gameSeats.tableId, tableId));
  const seat = seats.find(candidate => candidate.userId === actorUserId);
  if (!seat) throw new Error("Table seat required");
  let stateRow = (await db.select().from(gameStates).where(eq(gameStates.gameId, game.id)).limit(1))[0];
  if (!stateRow) throw new Error("Multiplayer state is unavailable");
  const reconciled = await reconcileExpiredMultiplayerTurn(db, table, game, seats, stateRow);
  stateRow = reconciled.stateRow;
  const state = reconciled.state;
  const existingMove = (await db.select().from(gameMoves).where(and(eq(gameMoves.tableId, tableId), eq(gameMoves.actionId, input.actionId))).limit(1))[0];
  if (existingMove) return { idempotent: true, receipt: { actionId: input.actionId, resultingStateVersion: existingMove.stateVersion }, snapshot: createPrivateClassicPairsSnapshot(state, stateRow.stateVersion, seat.position) };
  if (stateRow.stateVersion !== input.expectedStateVersion) throw new Error("State version mismatch");
  if (state.activePosition !== seat.position) throw new Error("It is not your turn");
  const now = Date.now();
  const nextState = applyClassicPairsMultiplayerAction(state, input, now);
  const nextStateVersion = stateRow.stateVersion + 1;
  await db.update(gameStates).set({ state: nextState, stateVersion: nextStateVersion, updatedAt: now }).where(and(eq(gameStates.gameId, game.id), eq(gameStates.stateVersion, stateRow.stateVersion)));
  await db.insert(gameMoves).values({ id: nanoid(14), gameId: game.id, tableId, actorUserId, actionId: input.actionId, turnNumber: state.turnNumber, moveType: moveTypeForAction[input.type], payload: input, stateVersion: nextStateVersion, createdAt: now });
  await db.update(gameTables).set({ state: tableTurnState(table.state, nextState), stateVersion: nextStateVersion, phase: nextState.phase === "choose" ? "draw" : nextState.phase === "complete" ? "scoring" : "play", currentPlayerUserId: nextState.phase === "complete" ? null : seats.find(candidate => candidate.position === nextState.activePosition)?.userId ?? null, turnNumber: nextState.turnNumber, updatedAt: now }).where(eq(gameTables.id, tableId));
  if (nextState.phase === "complete" && table.hostUserId) {
    const teamABreakdown = scoreTeam({ melds: nextState.melds.a, remainingCards: [...nextState.hands.north, ...nextState.hands.south], hasTakenPozzetto: nextState.takenPozzetto.a, closed: teamForSeat[nextState.activePosition] === "a" });
    const teamBBreakdown = scoreTeam({ melds: nextState.melds.b, remainingCards: [...nextState.hands.east, ...nextState.hands.west], hasTakenPozzetto: nextState.takenPozzetto.b, closed: teamForSeat[nextState.activePosition] === "b" });
    const finalization = await finalizeMultiplayerGame(table.hostUserId, { tableId, teamAScore: teamABreakdown.total, teamBScore: teamBBreakdown.total, source: "engine_closed", metadata: { closedByPosition: nextState.activePosition, turnNumber: nextState.turnNumber, takenPozzetto: nextState.takenPozzetto, burracos: { a: nextState.melds.a.filter(meld => isBurraco(meld)).map(meld => meld.purity), b: nextState.melds.b.filter(meld => isBurraco(meld)).map(meld => meld.purity) }, scoreBreakdown: { a: teamABreakdown, b: teamBBreakdown } } });
    await advanceTournamentFromValidatedGame(tableId, finalization.winningTeam);
  }
  return { idempotent: false, receipt: { actionId: input.actionId, resultingStateVersion: nextStateVersion }, snapshot: createPrivateClassicPairsSnapshot(nextState, nextStateVersion, seat.position) };
}

type TournamentTableBinding = { tournamentMatchId: string; teamAParticipantId: string; teamBParticipantId: string };

function tournamentBinding(value: Record<string, unknown> | null | undefined): TournamentTableBinding | null {
  const raw = value?.tournamentBinding;
  if (!raw || typeof raw !== "object") return null;
  const binding = raw as Partial<TournamentTableBinding>;
  return typeof binding.tournamentMatchId === "string" && typeof binding.teamAParticipantId === "string" && typeof binding.teamBParticipantId === "string" ? binding as TournamentTableBinding : null;
}

export async function linkTournamentMatchToTable(organizerUserId: number, input: { matchId: string; tableId: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const match = (await db.select().from(tournamentMatches).where(eq(tournamentMatches.id, input.matchId)).limit(1))[0];
  if (!match || match.status !== "ready" || !match.participantAId || !match.participantBId) throw new Error("Tournament match is not ready for a table");
  const tournament = (await db.select().from(tournaments).where(eq(tournaments.id, match.tournamentId)).limit(1))[0];
  if (!tournament || tournament.organizerUserId !== organizerUserId) throw new Error("Only the tournament organizer can link a table");
  const table = (await db.select().from(gameTables).where(eq(gameTables.id, input.tableId)).limit(1))[0];
  if (!table || table.status !== "in_progress") throw new Error("An active 2v2 table is required");
  if (match.tableId) throw new Error("Tournament match already has a table");
  const participantA = (await db.select().from(tournamentParticipants).where(eq(tournamentParticipants.id, match.participantAId)).limit(1))[0];
  const participantB = (await db.select().from(tournamentParticipants).where(eq(tournamentParticipants.id, match.participantBId)).limit(1))[0];
  const seats = await db.select().from(gameSeats).where(eq(gameSeats.tableId, table.id));
  if (!participantA || !participantB || !seats.some(seat => seat.team === "a" && seat.userId === participantA.captainUserId) || !seats.some(seat => seat.team === "b" && seat.userId === participantB.captainUserId)) throw new Error("Tournament captains must occupy their assigned teams at the table");
  const binding: TournamentTableBinding = { tournamentMatchId: match.id, teamAParticipantId: match.participantAId, teamBParticipantId: match.participantBId };
  const now = Date.now();
  await db.update(tournamentMatches).set({ tableId: table.id, status: "in_progress" }).where(eq(tournamentMatches.id, match.id));
  await db.update(gameTables).set({ state: { ...(table.state ?? {}), tournamentBinding: binding }, updatedAt: now }).where(eq(gameTables.id, table.id));
  return { matchId: match.id, tableId: table.id };
}

export async function advanceTournamentFromValidatedGame(tableId: string, winningTeam: "a" | "b" | null) {
  if (!winningTeam) return { advanced: false, reason: "draw" as const };
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const table = (await db.select().from(gameTables).where(eq(gameTables.id, tableId)).limit(1))[0];
  const binding = table ? tournamentBinding(table.state) : null;
  if (!table || !binding) return { advanced: false, reason: "unlinked" as const };
  const match = (await db.select().from(tournamentMatches).where(eq(tournamentMatches.id, binding.tournamentMatchId)).limit(1))[0];
  if (!match || match.tableId !== tableId || match.status !== "in_progress") return { advanced: false, reason: "unavailable" as const };
  const winnerParticipantId = winningTeam === "a" ? binding.teamAParticipantId : binding.teamBParticipantId;
  if (winnerParticipantId !== match.participantAId && winnerParticipantId !== match.participantBId) throw new Error("Tournament binding does not match the bracket");
  const now = Date.now();
  await db.update(tournamentMatches).set({ winnerParticipantId, status: "completed", completedAt: now }).where(eq(tournamentMatches.id, match.id));
  const nextRound = match.roundNumber + 1;
  const nextSlot = Math.ceil(match.slotNumber / 2);
  const next = (await db.select().from(tournamentMatches).where(and(eq(tournamentMatches.tournamentId, match.tournamentId), eq(tournamentMatches.roundNumber, nextRound), eq(tournamentMatches.slotNumber, nextSlot))).limit(1))[0];
  if (!next) { await db.update(tournaments).set({ status: "completed", updatedAt: now }).where(eq(tournaments.id, match.tournamentId)); return { advanced: true, championParticipantId: winnerParticipantId }; }
  const participantAId = match.slotNumber % 2 === 1 ? winnerParticipantId : next.participantAId;
  const participantBId = match.slotNumber % 2 === 1 ? next.participantBId : winnerParticipantId;
  await db.update(tournamentMatches).set({ participantAId, participantBId, status: participantAId && participantBId ? "ready" : "pending" }).where(eq(tournamentMatches.id, next.id));
  return { advanced: true, championParticipantId: null };
}

export async function updatePrivateTableRules(userId: number, tableId: string, inputRules: PrivateTableRules) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const table = (await db.select().from(gameTables).where(eq(gameTables.id, tableId)).limit(1))[0];
  if (!table || table.mode !== "private_2v2") throw new Error("Private table not found");
  if (!canConfigurePrivateTableRules(table, userId)) {
    if (table.hostUserId !== userId) throw new Error("Only the table host can update private rules");
    throw new Error("Private rules can only change before the game starts");
  }
  const privateRules = normalizePrivateTableRules(inputRules);
  const now = Date.now();
  const invitationExpiresAt = table.invitationToken ? now + 1000 * 60 * 60 * privateRules.inviteExpiryHours : table.invitationExpiresAt;
  await db.update(gameTables).set({ state: { ...(table.state ?? {}), privateRules }, invitationExpiresAt, updatedAt: now }).where(eq(gameTables.id, tableId));
  return { privateRules, invitationExpiresAt };
}

export async function finalizeMultiplayerGame(actorUserId: number, input: { tableId: string; teamAScore: number; teamBScore: number; source?: "host_finalized" | "engine_closed"; metadata?: Record<string, unknown> }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const table = (await db.select().from(gameTables).where(eq(gameTables.id, input.tableId)).limit(1))[0];
  if (!table || table.status !== "in_progress") throw new Error("Active table not found");
  if (table.hostUserId !== actorUserId) throw new Error("Only the table host can finalize this game");
  const game = (await db.select().from(games).where(and(eq(games.tableId, input.tableId), eq(games.status, "active"))).orderBy(desc(games.startedAt)).limit(1))[0];
  if (!game) throw new Error("Active game not found");
  const seats = await db.select().from(gameSeats).where(eq(gameSeats.tableId, input.tableId));
  if (seats.length !== 4) throw new Error("A 2v2 game requires four seated players");
  const now = Date.now();
  const finalization = buildGameFinalization({ teamAScore: input.teamAScore, teamBScore: input.teamBScore, stateVersion: table.stateVersion, state: table.state, now, source: input.source, metadata: input.metadata });
  const winningTeam = finalization.winningTeam;
  await db.update(games).set(finalization.game).where(eq(games.id, game.id));
  await db.update(gameTables).set(finalization.table).where(eq(gameTables.id, input.tableId));
  await db.update(gameSeats).set(finalization.seats).where(eq(gameSeats.tableId, input.tableId));
  for (const seat of seats) {
    if (!seat.userId || seat.isAi) continue;
    const overview = await getOrCreatePlayerOverview(seat.userId);
    const teamScore = seat.team === "a" ? input.teamAScore : input.teamBScore;
    const won = winningTeam === seat.team;
    const drawn = winningTeam === null;
    const next = calculateNextPlayerStats(overview.stats, { score: teamScore, outcome: drawn ? "draw" : won ? "won" : "lost", updatedAt: now });
    await db.update(playerStats).set(next).where(eq(playerStats.userId, seat.userId));
    const memberships = await db.select({ clubId: clubMemberships.clubId, contributionPoints: clubMemberships.contributionPoints, totalPoints: clubs.totalPoints }).from(clubMemberships).innerJoin(clubs, eq(clubMemberships.clubId, clubs.id)).where(eq(clubMemberships.userId, seat.userId));
    for (const membership of memberships) {
      await db.update(clubMemberships).set({ contributionPoints: membership.contributionPoints + teamScore }).where(and(eq(clubMemberships.clubId, membership.clubId), eq(clubMemberships.userId, seat.userId)));
      await db.update(clubs).set({ totalPoints: membership.totalPoints + teamScore, updatedAt: now }).where(eq(clubs.id, membership.clubId));
    }
  }
  return { gameId: game.id, winningTeam, teamAScore: input.teamAScore, teamBScore: input.teamBScore };
}

export async function joinLobbyTable(userId: number, tableId: string, invitationToken?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const table = (await db.select().from(gameTables).where(eq(gameTables.id, tableId)).limit(1))[0];
  if (!table || table.status !== "waiting") throw new Error("This table is no longer available");
  if (table.mode === "private_2v2" && (table.invitationToken !== invitationToken || !table.invitationExpiresAt || table.invitationExpiresAt < Date.now())) throw new Error("A valid private invitation is required");
  const seated = await db.select().from(gameSeats).where(eq(gameSeats.tableId, tableId));
  if (seated.some(seat => seat.userId === userId)) return { tableId, status: table.status, alreadySeated: true };
  const openPosition = (["north", "east", "south", "west"] as const).find(position => !seated.some(seat => seat.position === position));
  if (!openPosition) throw new Error("This table is full");
  const overview = await getOrCreatePlayerOverview(userId);
  const teams = { north: "a", east: "b", south: "a", west: "b" } as const;
  const now = Date.now();
  await db.insert(gameSeats).values({ tableId, userId, displayName: overview.profile.nickname, position: openPosition, team: teams[openPosition], status: "ready", updatedAt: now });
  const isFull = seated.length + 1 === 4;
  const status = isFull ? "in_progress" : "waiting";
  const gameId = isFull ? nanoid(14) : null;
  const nextState = buildStartedTableState(table.state, seated.length + 1, now);
  await db.update(gameTables).set({ status, phase: isFull ? "draw" : "lobby", currentPlayerUserId: isFull ? table.hostUserId : table.currentPlayerUserId, turnNumber: isFull ? 1 : table.turnNumber, state: nextState, updatedAt: now, startedAt: isFull ? now : null }).where(eq(gameTables.id, tableId));
  if (gameId) {
    const privateRules = privateRulesForTableMode(table.mode, table.state);
    const multiplayerState = createPersistedClassicPairsState(gameId, tableId, now, undefined, privateRules?.turnDurationSeconds ?? 60);
    await db.insert(games).values({ id: gameId, tableId, status: "active", startedAt: now, finalState: { mode: "classic_pairs", stateVersion: 0, ...(privateRules ? { privateRules } : {}) } });
    await db.insert(gameStates).values({ gameId, tableId, stateVersion: 0, schemaVersion: 1, state: multiplayerState, updatedAt: now });
  }
  return { tableId, status, gameId, alreadySeated: false };
}

export async function regeneratePrivateInvitation(userId: number, tableId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const table = (await db.select().from(gameTables).where(eq(gameTables.id, tableId)).limit(1))[0];
  if (!table || table.mode !== "private_2v2") throw new Error("Private table not found");
  if (!canConfigurePrivateTableRules(table, userId)) throw new Error("Only the table host can regenerate an invitation before the game starts");
  const now = Date.now();
  const privateRules = privateRulesForTableMode(table.mode, table.state)!;
  const invitationToken = nanoid(32);
  const invitationExpiresAt = now + 1000 * 60 * 60 * privateRules.inviteExpiryHours;
  await db.update(gameTables).set({ invitationToken, invitationExpiresAt, updatedAt: now }).where(eq(gameTables.id, tableId));
  const recipients = Array.from(new Set((await db.select({ userId: gameSeats.userId }).from(gameSeats).where(eq(gameSeats.tableId, tableId))).map(seat => seat.userId).filter((id): id is number => id !== null && id !== userId)));
  if (recipients.length) await db.insert(tableNotifications).values(recipients.map(recipientId => ({ id: nanoid(14), userId: recipientId, tableId, kind: "invite_invalidated" as const, createdAt: now })));
  return { invitationToken, invitationExpiresAt, privateRules };
}

export async function archivePrivateTable(userId: number, tableId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const table = (await db.select().from(gameTables).where(eq(gameTables.id, tableId)).limit(1))[0];
  if (!table || table.mode !== "private_2v2") throw new Error("Private table not found");
  if (!canArchivePrivateTable(table, userId)) {
    if (table.hostUserId !== userId) throw new Error("Only the table host can archive this private table");
    throw new Error("Only inactive private tables can be archived");
  }
  const now = Date.now();
  await db.update(gameTables).set({ status: "cancelled", phase: "complete", invitationToken: null, invitationExpiresAt: null, state: { ...(table.state ?? {}), archivedAt: now, archivedBy: userId }, updatedAt: now, finishedAt: now }).where(eq(gameTables.id, tableId));
  const recipients = Array.from(new Set((await db.select({ userId: gameSeats.userId }).from(gameSeats).where(eq(gameSeats.tableId, tableId))).map(seat => seat.userId).filter((id): id is number => id !== null && id !== userId)));
  if (recipients.length) await db.insert(tableNotifications).values(recipients.map(recipientId => ({ id: nanoid(14), userId: recipientId, tableId, kind: "invite_invalidated" as const, createdAt: now })));
  return { tableId, archivedAt: now };
}

export async function restoreArchivedPrivateTable(userId: number, tableId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const table = (await db.select().from(gameTables).where(eq(gameTables.id, tableId)).limit(1))[0];
  if (!table || table.mode !== "private_2v2") throw new Error("Private table not found");
  if (!canRestorePrivateTable(table, userId)) {
    if (table.hostUserId !== userId) throw new Error("Only the table host can restore this private table");
    throw new Error("Only archived private tables can be restored");
  }
  const now = Date.now();
  const privateRules = privateRulesForTableMode(table.mode, table.state)!;
  const invitationToken = nanoid(32);
  const invitationExpiresAt = now + 1000 * 60 * 60 * privateRules.inviteExpiryHours;
  await db.update(gameTables).set({ status: "waiting", phase: "lobby", invitationToken, invitationExpiresAt, state: { ...(table.state ?? {}), restoredAt: now, restoredBy: userId }, updatedAt: now, finishedAt: null }).where(eq(gameTables.id, tableId));
  const recipients = Array.from(new Set((await db.select({ userId: gameSeats.userId }).from(gameSeats).where(eq(gameSeats.tableId, tableId))).map(seat => seat.userId).filter((id): id is number => id !== null && id !== userId)));
  if (recipients.length) await db.insert(tableNotifications).values(recipients.map(recipientId => ({ id: nanoid(14), userId: recipientId, tableId, kind: "table_restored" as const, createdAt: now })));
  return { tableId, invitationToken, invitationExpiresAt, privateRules };
}

export async function quickMatch(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const activeSeat = (await db.select({ tableId: gameSeats.tableId, status: gameTables.status, mode: gameTables.mode }).from(gameSeats).innerJoin(gameTables, eq(gameSeats.tableId, gameTables.id)).where(and(eq(gameSeats.userId, userId), eq(gameTables.mode, "public_2v2"))).limit(1))[0];
  if (activeSeat?.mode === "public_2v2") return { tableId: activeSeat.tableId, status: activeSeat.status, alreadySeated: true, queued: false, position: undefined };
  const existing = (await db.select().from(matchmakingQueue).where(eq(matchmakingQueue.userId, userId)).limit(1))[0];
  const waitingTables = await db.select({ id: gameTables.id, mode: gameTables.mode }).from(gameTables).where(and(eq(gameTables.status, "waiting"), eq(gameTables.mode, "public_2v2"))).orderBy(asc(gameTables.createdAt)).limit(30);
  for (const table of waitingTables.filter(table => table.mode === "public_2v2")) {
    const seats = await db.select().from(gameSeats).where(eq(gameSeats.tableId, table.id));
    if (seats.length < 4 && !seats.some(seat => seat.userId === userId)) {
      if (existing) await db.delete(matchmakingQueue).where(eq(matchmakingQueue.userId, userId));
      const joined = await joinLobbyTable(userId, table.id);
      return { ...joined, queued: false, position: undefined };
    }
  }
  if (!existing) await db.insert(matchmakingQueue).values({ userId, joinedAt: Date.now() });
  const queue = await db.select().from(matchmakingQueue).orderBy(asc(matchmakingQueue.joinedAt)).limit(4);
  const position = queuePosition(queue.map(entry => entry.userId), userId);
  if (queue.length < 4) return { tableId: null, status: "queued" as const, position, queued: true };
  const now = Date.now();
  const tableId = nanoid(14);
  const players = queue.map(entry => entry.userId);
  const profilesByUser = await Promise.all(players.map(async playerId => ({ playerId, overview: await getOrCreatePlayerOverview(playerId) })));
  await db.insert(gameTables).values({ id: tableId, mode: "public_2v2", status: "in_progress", phase: "draw", hostUserId: players[0], state: { version: 0, seatsFilled: 4, mode: "classic_pairs", queueMatch: true }, createdAt: now, updatedAt: now, startedAt: now });
  const assignments = buildMatchSeatAssignments(players);
  await db.insert(gameSeats).values(assignments.map(({ userId: playerId, position: seatPosition, team }, index) => ({ tableId, userId: playerId, displayName: profilesByUser[index]!.overview.profile.nickname, position: seatPosition, team, status: "ready" as const, updatedAt: now })));
  await db.insert(games).values({ id: nanoid(14), tableId, status: "active", startedAt: now, finalState: { mode: "classic_pairs", stateVersion: 0 } });
  for (const playerId of players) await db.delete(matchmakingQueue).where(eq(matchmakingQueue.userId, playerId));
  return { tableId, status: "in_progress" as const, position: 0, queued: false, matched: true };
}

export async function leaveMatchmakingQueue(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.delete(matchmakingQueue).where(eq(matchmakingQueue.userId, userId));
  return { success: true } as const;
}

function slugify(value: string) { return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 50) || "club"; }

export async function createClub(userId: number, input: { name: string; description?: string | null }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const now = Date.now();
  const id = nanoid(14);
  const slug = `${slugify(input.name)}-${nanoid(5).toLowerCase()}`;
  await db.insert(clubs).values({ id, ownerUserId: userId, name: input.name.trim(), slug, description: input.description?.trim() || null, createdAt: now, updatedAt: now });
  await db.insert(clubMemberships).values({ clubId: id, userId, role: "owner", joinedAt: now });
  return { id, slug };
}

export async function listClubs() {
  const db = await getDb();
  if (!db) return [];
  return db.select({ id: clubs.id, name: clubs.name, slug: clubs.slug, description: clubs.description, totalPoints: clubs.totalPoints, createdAt: clubs.createdAt }).from(clubs).orderBy(desc(clubs.totalPoints), desc(clubs.createdAt)).limit(50);
}

export async function listMyClubMemberships(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({ clubId: clubs.id, clubName: clubs.name, role: clubMemberships.role, totalPoints: clubs.totalPoints })
    .from(clubMemberships)
    .innerJoin(clubs, eq(clubMemberships.clubId, clubs.id))
    .where(eq(clubMemberships.userId, userId))
    .orderBy(desc(clubs.totalPoints));
}

export async function joinClub(userId: number, clubId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const existing = await db.select().from(clubMemberships).where(eq(clubMemberships.clubId, clubId)).limit(1);
  if (!existing.length) throw new Error("Club not found");
  await db.insert(clubMemberships).values({ clubId, userId, role: "member", joinedAt: Date.now() }).onDuplicateKeyUpdate({ set: { joinedAt: Date.now() } });
  return { success: true } as const;
}

export async function leaveClub(userId: number, clubId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const membership = await getClubMembership(userId, clubId);
  if (!membership) throw new Error("Club membership required");
  if (!canLeaveClub(membership.role)) throw new Error("Club owners must transfer ownership before leaving");
  await db.delete(clubMemberships).where(and(eq(clubMemberships.clubId, clubId), eq(clubMemberships.userId, userId)));
  return { success: true } as const;
}

async function getClubMembership(userId: number, clubId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  return (await db.select().from(clubMemberships).where(and(eq(clubMemberships.clubId, clubId), eq(clubMemberships.userId, userId))).limit(1))[0];
}

async function assertClubMember(userId: number, clubId: string) {
  const membership = await getClubMembership(userId, clubId);
  if (!membership) throw new Error("Club membership required");
  return membership;
}

async function assertClubManager(userId: number, clubId: string) {
  const membership = await assertClubMember(userId, clubId);
  if (!membership || !canManageClubChallenges(membership.role)) throw new Error("Club manager permission required");
}

export async function listClubMembers(userId: number, clubId: string) {
  await assertClubMember(userId, clubId);
  const db = await getDb();
  if (!db) return [];
  return db.select({ userId: clubMemberships.userId, role: clubMemberships.role, contributionPoints: clubMemberships.contributionPoints, joinedAt: clubMemberships.joinedAt, name: users.name })
    .from(clubMemberships)
    .innerJoin(users, eq(clubMemberships.userId, users.id))
    .where(eq(clubMemberships.clubId, clubId))
    .orderBy(desc(clubMemberships.contributionPoints), asc(clubMemberships.joinedAt));
}

export async function updateClubMemberRole(actorUserId: number, input: { clubId: string; memberUserId: number; role: "officer" | "member" }) {
  const actor = await getClubMembership(actorUserId, input.clubId);
  if (!actor || !canChangeClubRoles(actor.role)) throw new Error("Only the Club owner can change roles");
  const target = await getClubMembership(input.memberUserId, input.clubId);
  if (!target) throw new Error("Club member not found");
  if (target.role === "owner") throw new Error("Use ownership transfer for the Club owner");
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.update(clubMemberships).set({ role: input.role }).where(and(eq(clubMemberships.clubId, input.clubId), eq(clubMemberships.userId, input.memberUserId)));
  return { success: true } as const;
}

export async function transferClubOwnership(actorUserId: number, input: { clubId: string; newOwnerUserId: number }) {
  const actor = await getClubMembership(actorUserId, input.clubId);
  if (!actor || !canTransferClubOwnership(actor.role)) throw new Error("Only the Club owner can transfer ownership");
  if (actorUserId === input.newOwnerUserId) throw new Error("Select another Club member");
  const target = await getClubMembership(input.newOwnerUserId, input.clubId);
  if (!target) throw new Error("New owner must already belong to the Club");
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.update(clubMemberships).set({ role: "owner" }).where(and(eq(clubMemberships.clubId, input.clubId), eq(clubMemberships.userId, input.newOwnerUserId)));
  await db.update(clubMemberships).set({ role: "officer" }).where(and(eq(clubMemberships.clubId, input.clubId), eq(clubMemberships.userId, actorUserId)));
  await db.update(clubs).set({ ownerUserId: input.newOwnerUserId, updatedAt: Date.now() }).where(eq(clubs.id, input.clubId));
  return { success: true } as const;
}

export async function createClubChallenge(userId: number, input: { challengerClubId: string; challengedClubId: string; scheduledAt?: number | null }) {
  if (input.challengerClubId === input.challengedClubId) throw new Error("A Club cannot challenge itself");
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await assertClubManager(userId, input.challengerClubId);
  const challenged = (await db.select({ id: clubs.id }).from(clubs).where(eq(clubs.id, input.challengedClubId)).limit(1))[0];
  if (!challenged) throw new Error("Challenged Club not found");
  const now = Date.now();
  const id = nanoid(14);
  await db.insert(clubChallenges).values({ id, challengerClubId: input.challengerClubId, challengedClubId: input.challengedClubId, createdByUserId: userId, status: "proposed", scheduledAt: input.scheduledAt ?? null, createdAt: now, updatedAt: now });
  return { id, status: "proposed" as const };
}

export async function respondToClubChallenge(userId: number, challengeId: string, decision: "accepted" | "declined") {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const challenge = (await db.select().from(clubChallenges).where(eq(clubChallenges.id, challengeId)).limit(1))[0];
  if (!challenge || challenge.status !== "proposed") throw new Error("Challenge is not available");
  await assertClubManager(userId, challenge.challengedClubId);
  await db.update(clubChallenges).set({ status: decision, updatedAt: Date.now() }).where(eq(clubChallenges.id, challengeId));
  return { id: challengeId, status: decision };
}

export async function listClubChallenges(userId: number, clubId: string) {
  await assertClubMember(userId, clubId);
  const db = await getDb();
  if (!db) return [];
  return db.select().from(clubChallenges).where(or(eq(clubChallenges.challengerClubId, clubId), eq(clubChallenges.challengedClubId, clubId))).orderBy(desc(clubChallenges.updatedAt)).limit(50);
}

export async function createTournament(userId: number, input: { name: string; description?: string | null; maxTeams: number; registrationClosesAt: number; startsAt: number }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const now = Date.now();
  const id = nanoid(14);
  await db.insert(tournaments).values({ id, organizerUserId: userId, name: input.name.trim(), description: input.description?.trim() || null, status: "registration", maxTeams: input.maxTeams, registrationClosesAt: input.registrationClosesAt, startsAt: input.startsAt, createdAt: now, updatedAt: now });
  return { id };
}

export async function listTournaments() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(tournaments).orderBy(desc(tournaments.startsAt)).limit(50);
}

export async function registerTournamentTeam(userId: number, tournamentId: string, teamName: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const tournament = (await db.select().from(tournaments).where(eq(tournaments.id, tournamentId)).limit(1))[0];
  if (!tournament || tournament.status !== "registration" || tournament.registrationClosesAt <= Date.now()) throw new Error("Tournament registration is closed");
  await db.insert(tournamentParticipants).values({ id: nanoid(14), tournamentId, captainUserId: userId, teamName: teamName.trim(), registeredAt: Date.now() });
  return { success: true } as const;
}

export async function generateTournamentBracket(userId: number, tournamentId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const tournament = (await db.select().from(tournaments).where(eq(tournaments.id, tournamentId)).limit(1))[0];
  if (!tournament || tournament.organizerUserId !== userId) throw new Error("Only the tournament organizer can generate the bracket");
  const participants = await db.select().from(tournamentParticipants).where(eq(tournamentParticipants.tournamentId, tournamentId)).orderBy(asc(tournamentParticipants.registeredAt));
  if (participants.length < 2) throw new Error("At least two teams are required for a bracket");
  const existing = await db.select().from(tournamentMatches).where(eq(tournamentMatches.tournamentId, tournamentId)).limit(1);
  if (existing.length) throw new Error("A bracket has already been generated");
  const bracket = buildEliminationBracket(participants.map(participant => participant.id));
  const now = Date.now();
  const matches: (typeof tournamentMatches.$inferInsert)[] = bracket.slots.map(slot => ({ id: nanoid(14), tournamentId, ...slot, startsAt: slot.roundNumber === 1 ? tournament.startsAt : null }));
  await db.insert(tournamentMatches).values(matches);
  await db.update(tournaments).set({ status: "in_progress", updatedAt: now }).where(eq(tournaments.id, tournamentId));
  return { size: bracket.size, rounds: bracket.rounds, firstRoundMatches: bracket.size / 2 };
}

export async function listTournamentBracket(tournamentId: string) {
  const db = await getDb();
  if (!db) return [];
  const matches = await db.select().from(tournamentMatches).where(eq(tournamentMatches.tournamentId, tournamentId)).orderBy(asc(tournamentMatches.roundNumber), asc(tournamentMatches.slotNumber));
  const participants = await db.select({ id: tournamentParticipants.id, teamName: tournamentParticipants.teamName }).from(tournamentParticipants).where(eq(tournamentParticipants.tournamentId, tournamentId));
  const names = new Map(participants.map(participant => [participant.id, participant.teamName]));
  return matches.map(match => ({ ...match, participantAName: match.participantAId ? names.get(match.participantAId) ?? null : null, participantBName: match.participantBId ? names.get(match.participantBId) ?? null : null }));
}

export async function reportTournamentMatchResult(userId: number, input: { matchId: string; winnerParticipantId: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const match = (await db.select().from(tournamentMatches).where(eq(tournamentMatches.id, input.matchId)).limit(1))[0];
  if (!match || match.status !== "ready") throw new Error("Match is not ready for a result");
  if (input.winnerParticipantId !== match.participantAId && input.winnerParticipantId !== match.participantBId) throw new Error("Winner must be one of the scheduled teams");
  const tournament = (await db.select().from(tournaments).where(eq(tournaments.id, match.tournamentId)).limit(1))[0];
  if (!tournament || tournament.organizerUserId !== userId) throw new Error("Only the tournament organizer can record results");
  const now = Date.now();
  await db.update(tournamentMatches).set({ winnerParticipantId: input.winnerParticipantId, status: "completed", completedAt: now }).where(eq(tournamentMatches.id, match.id));
  const nextRound = match.roundNumber + 1;
  const nextSlot = Math.ceil(match.slotNumber / 2);
  const next = (await db.select().from(tournamentMatches).where(and(eq(tournamentMatches.tournamentId, match.tournamentId), eq(tournamentMatches.roundNumber, nextRound), eq(tournamentMatches.slotNumber, nextSlot))).limit(1))[0];
  if (!next) {
    await db.update(tournaments).set({ status: "completed", updatedAt: now }).where(eq(tournaments.id, match.tournamentId));
    return { championParticipantId: input.winnerParticipantId, completed: true } as const;
  }
  const winnerIsA = match.slotNumber % 2 === 1;
  const participantAId = winnerIsA ? input.winnerParticipantId : next.participantAId;
  const participantBId = winnerIsA ? next.participantBId : input.winnerParticipantId;
  await db.update(tournamentMatches).set({ participantAId, participantBId, status: participantAId && participantBId ? "ready" : "pending" }).where(eq(tournamentMatches.id, next.id));
  return { championParticipantId: null, completed: false } as const;
}

type ChatChannel = "lobby" | "table" | "club" | "tournament";

async function assertChannelAccess(userId: number, channel: ChatChannel, channelId: string) {
  if (channel === "lobby") return;
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  if (channel === "table") {
    const seat = (await db.select({ tableId: gameSeats.tableId }).from(gameSeats).where(and(eq(gameSeats.tableId, channelId), eq(gameSeats.userId, userId))).limit(1))[0];
    if (seat) return;
  }
  if (channel === "club") {
    const membership = (await db.select({ clubId: clubMemberships.clubId }).from(clubMemberships).where(and(eq(clubMemberships.clubId, channelId), eq(clubMemberships.userId, userId))).limit(1))[0];
    if (membership) return;
  }
  if (channel === "tournament") {
    const tournament = (await db.select().from(tournaments).where(eq(tournaments.id, channelId)).limit(1))[0];
    const participant = (await db.select({ id: tournamentParticipants.id }).from(tournamentParticipants).where(and(eq(tournamentParticipants.tournamentId, channelId), eq(tournamentParticipants.captainUserId, userId))).limit(1))[0];
    if (tournament?.organizerUserId === userId || participant) return;
  }
  throw new Error("You do not have access to this channel");
}

export async function listMessages(userId: number, channel: ChatChannel, channelId: string) {
  await assertChannelAccess(userId, channel, channelId);
  const db = await getDb();
  if (!db) return [];
  return db.select().from(messages).where(eq(messages.channelId, channelId)).orderBy(desc(messages.createdAt)).limit(80);
}

export async function sendMessage(userId: number, input: { channel: ChatChannel; channelId: string; body: string }) {
  await assertChannelAccess(userId, input.channel, input.channelId);
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  if (input.channel === "table") {
    const table = (await db.select().from(gameTables).where(eq(gameTables.id, input.channelId)).limit(1))[0];
    if (table?.status === "cancelled") throw new Error("This private table has been archived");
    if (table?.mode === "private_2v2" && !privateRulesForTableMode(table.mode, table.state)?.chatEnabled) throw new Error("Table chat is disabled by the host");
  }
  const id = nanoid(14);
  await db.insert(messages).values({ id, channel: input.channel, channelId: input.channelId, authorUserId: userId, body: input.body.trim(), createdAt: Date.now() });
  return { id };
}

export async function recordPracticeResult(userId: number, input: { playerScore: number; opponentScore: number }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const now = Date.now();
  const tableId = nanoid(14);
  const gameId = nanoid(14);
  const won = input.playerScore > input.opponentScore;
  const tied = input.playerScore === input.opponentScore;
  await db.insert(gameTables).values({ id: tableId, mode: "solo_ai", status: "finished", phase: "complete", hostUserId: userId, state: { practice: true, completed: true }, createdAt: now, updatedAt: now, startedAt: now, finishedAt: now });
  await db.insert(gameSeats).values([
    { tableId, userId, displayName: "Player", position: "north", team: "a", status: "left", updatedAt: now },
    { tableId, displayName: "Practice AI", position: "east", team: "b", status: "left", isAi: 1, updatedAt: now },
  ]);
  await db.insert(games).values({ id: gameId, tableId, status: "finished", winningTeam: tied ? null : won ? "a" : "b", teamAScore: input.playerScore, teamBScore: input.opponentScore, startedAt: now, finishedAt: now, finalState: { source: "validated_practice" } });
  const overview = await getOrCreatePlayerOverview(userId);
  const nextStats = calculateNextPlayerStats(overview.stats, { score: input.playerScore, outcome: tied ? "draw" : won ? "won" : "lost", updatedAt: now });
  await db.update(playerStats).set(nextStats).where(eq(playerStats.userId, userId));
  const memberships = await db.select({ clubId: clubMemberships.clubId, contributionPoints: clubMemberships.contributionPoints, totalPoints: clubs.totalPoints })
    .from(clubMemberships)
    .innerJoin(clubs, eq(clubMemberships.clubId, clubs.id))
    .where(eq(clubMemberships.userId, userId));
  for (const membership of memberships) {
    await db.update(clubMemberships).set({ contributionPoints: membership.contributionPoints + input.playerScore }).where(and(eq(clubMemberships.clubId, membership.clubId), eq(clubMemberships.userId, userId)));
    await db.update(clubs).set({ totalPoints: membership.totalPoints + input.playerScore, updatedAt: now }).where(eq(clubs.id, membership.clubId));
  }
  const badges = [
    ...(nextStats.gamesPlayed >= 1 ? ["first-hand"] : []),
    ...(nextStats.wins >= 5 ? ["five-wins"] : []),
    ...(nextStats.bestStreak >= 3 ? ["three-streak"] : []),
  ];
  for (const achievementId of badges) await db.insert(playerAchievements).values({ userId, achievementId, unlockedAt: now }).onDuplicateKeyUpdate({ set: { achievementId } });
  return { gameId, ...nextStats };
}
