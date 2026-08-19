import {
  bigint,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  tinyint,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

/** Core user table backing the Manus OAuth flow. */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const locales = ["it", "en", "es", "pt"] as const;

export const profiles = mysqlTable(
  "profiles",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    nickname: varchar("nickname", { length: 32 }).notNull(),
    avatarUrl: text("avatarUrl"),
    avatarKey: varchar("avatarKey", { length: 24 }).default("jade").notNull(),
    onboardingCompleted: tinyint("onboardingCompleted").default(0).notNull(),
    bio: varchar("bio", { length: 240 }),
    locale: mysqlEnum("locale", locales).default("it").notNull(),
    countryCode: varchar("countryCode", { length: 2 }),
    createdAt: bigint("createdAt", { mode: "number" }).notNull(),
    updatedAt: bigint("updatedAt", { mode: "number" }).notNull(),
  },
  table => [
    uniqueIndex("profiles_user_id_unique").on(table.userId),
    uniqueIndex("profiles_nickname_unique").on(table.nickname),
  ]
);

export const playerStats = mysqlTable(
  "player_stats",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    gamesPlayed: int("gamesPlayed").default(0).notNull(),
    wins: int("wins").default(0).notNull(),
    losses: int("losses").default(0).notNull(),
    draws: int("draws").default(0).notNull(),
    totalPoints: int("totalPoints").default(0).notNull(),
    bestScore: int("bestScore").default(0).notNull(),
    experience: int("experience").default(0).notNull(),
    level: int("level").default(1).notNull(),
    currentStreak: int("currentStreak").default(0).notNull(),
    bestStreak: int("bestStreak").default(0).notNull(),
    updatedAt: bigint("updatedAt", { mode: "number" }).notNull(),
  },
  table => [uniqueIndex("player_stats_user_id_unique").on(table.userId), index("player_stats_rank_idx").on(table.totalPoints, table.wins)],
);

export const tableModes = ["solo_ai", "public_2v2", "private_2v2", "tournament_2v2"] as const;
export const tableStatuses = ["waiting", "seated", "in_progress", "finished", "cancelled"] as const;
export const tablePhases = ["lobby", "dealing", "draw", "play", "discard", "scoring", "complete"] as const;

export const gameTables = mysqlTable(
  "game_tables",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    mode: mysqlEnum("mode", tableModes).notNull(),
    status: mysqlEnum("status", tableStatuses).default("waiting").notNull(),
    phase: mysqlEnum("phase", tablePhases).default("lobby").notNull(),
    variant: varchar("variant", { length: 48 }).default("classic_pairs").notNull(),
    hostUserId: int("hostUserId"),
    currentPlayerUserId: int("currentPlayerUserId"),
    turnNumber: int("turnNumber").default(0).notNull(),
    stateVersion: int("stateVersion").default(0).notNull(),
    invitationToken: varchar("invitationToken", { length: 64 }),
    invitationExpiresAt: bigint("invitationExpiresAt", { mode: "number" }),
    state: json("state").$type<Record<string, unknown>>().notNull(),
    createdAt: bigint("createdAt", { mode: "number" }).notNull(),
    updatedAt: bigint("updatedAt", { mode: "number" }).notNull(),
    startedAt: bigint("startedAt", { mode: "number" }),
    finishedAt: bigint("finishedAt", { mode: "number" }),
  },
  table => [
    uniqueIndex("game_tables_invitation_token_unique").on(table.invitationToken),
    index("game_tables_lobby_idx").on(table.status, table.mode, table.createdAt),
    index("game_tables_host_idx").on(table.hostUserId, table.updatedAt),
  ]
);

export const seatPositions = ["north", "east", "south", "west"] as const;
export const teamSides = ["a", "b"] as const;
export const seatStatuses = ["reserved", "ready", "connected", "disconnected", "left"] as const;

export const gameSeats = mysqlTable(
  "game_seats",
  {
    id: int("id").autoincrement().primaryKey(),
    tableId: varchar("tableId", { length: 36 }).notNull(),
    userId: int("userId"),
    displayName: varchar("displayName", { length: 32 }).notNull(),
    position: mysqlEnum("position", seatPositions).notNull(),
    team: mysqlEnum("team", teamSides).notNull(),
    status: mysqlEnum("status", seatStatuses).default("reserved").notNull(),
    isAi: int("isAi").default(0).notNull(),
    connectedAt: bigint("connectedAt", { mode: "number" }),
    updatedAt: bigint("updatedAt", { mode: "number" }).notNull(),
  },
  table => [
    uniqueIndex("game_seats_table_position_unique").on(table.tableId, table.position),
    index("game_seats_user_idx").on(table.userId, table.updatedAt),
  ]
);

export const matchmakingQueue = mysqlTable(
  "matchmaking_queue",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    joinedAt: bigint("joinedAt", { mode: "number" }).notNull(),
  },
  table => [uniqueIndex("matchmaking_queue_user_unique").on(table.userId), index("matchmaking_queue_joined_idx").on(table.joinedAt)]
);

export const gameStatuses = ["active", "finished", "abandoned", "timed_out"] as const;

export const games = mysqlTable(
  "games",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    tableId: varchar("tableId", { length: 36 }).notNull(),
    status: mysqlEnum("status", gameStatuses).default("active").notNull(),
    roundNumber: int("roundNumber").default(1).notNull(),
    winningTeam: mysqlEnum("winningTeam", teamSides),
    teamAScore: int("teamAScore").default(0).notNull(),
    teamBScore: int("teamBScore").default(0).notNull(),
    startedAt: bigint("startedAt", { mode: "number" }).notNull(),
    finishedAt: bigint("finishedAt", { mode: "number" }),
    finalState: json("finalState").$type<Record<string, unknown>>(),
  },
  table => [index("games_table_idx").on(table.tableId, table.startedAt), index("games_status_idx").on(table.status, table.finishedAt)],
);

export const gameStates = mysqlTable(
  "game_states",
  {
    gameId: varchar("gameId", { length: 36 }).primaryKey(),
    tableId: varchar("tableId", { length: 36 }).notNull(),
    stateVersion: int("stateVersion").default(0).notNull(),
    schemaVersion: int("schemaVersion").default(1).notNull(),
    state: json("state").$type<Record<string, unknown>>().notNull(),
    updatedAt: bigint("updatedAt", { mode: "number" }).notNull(),
  },
  table => [uniqueIndex("game_states_table_unique").on(table.tableId), index("game_states_updated_idx").on(table.updatedAt)],
);

export const moveTypes = ["draw", "take_discard", "open_meld", "attach_card", "replace_wildcard", "discard", "take_pozzetto", "close"] as const;

export const gameMoves = mysqlTable(
  "game_moves",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    gameId: varchar("gameId", { length: 36 }).notNull(),
    tableId: varchar("tableId", { length: 36 }).notNull(),
    actorUserId: int("actorUserId"),
    actionId: varchar("actionId", { length: 48 }),
    turnNumber: int("turnNumber").notNull(),
    moveType: mysqlEnum("moveType", moveTypes).notNull(),
    payload: json("payload").$type<Record<string, unknown>>().notNull(),
    stateVersion: int("stateVersion").notNull(),
    createdAt: bigint("createdAt", { mode: "number" }).notNull(),
  },
  table => [index("game_moves_game_turn_idx").on(table.gameId, table.turnNumber), index("game_moves_table_version_idx").on(table.tableId, table.stateVersion), uniqueIndex("game_moves_table_action_unique").on(table.tableId, table.actionId)],
);

export const messageChannels = ["lobby", "table", "club", "tournament"] as const;

export const messages = mysqlTable(
  "messages",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    channel: mysqlEnum("channel", messageChannels).notNull(),
    channelId: varchar("channelId", { length: 64 }).notNull(),
    authorUserId: int("authorUserId").notNull(),
    body: varchar("body", { length: 800 }).notNull(),
    createdAt: bigint("createdAt", { mode: "number" }).notNull(),
    deletedAt: bigint("deletedAt", { mode: "number" }),
  },
  table => [index("messages_channel_idx").on(table.channel, table.channelId, table.createdAt)],
);

export const tableNotificationKinds = ["invite_invalidated", "table_restored"] as const;

export const tableNotifications = mysqlTable(
  "table_notifications",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    userId: int("userId").notNull(),
    tableId: varchar("tableId", { length: 36 }).notNull(),
    kind: mysqlEnum("kind", tableNotificationKinds).notNull(),
    createdAt: bigint("createdAt", { mode: "number" }).notNull(),
    readAt: bigint("readAt", { mode: "number" }),
  },
  table => [
    index("table_notifications_user_idx").on(table.userId, table.createdAt),
    index("table_notifications_table_idx").on(table.tableId, table.createdAt),
  ],
);

export const clubs = mysqlTable(
  "clubs",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    ownerUserId: int("ownerUserId").notNull(),
    name: varchar("name", { length: 48 }).notNull(),
    slug: varchar("slug", { length: 64 }).notNull(),
    description: varchar("description", { length: 500 }),
    crestUrl: text("crestUrl"),
    totalPoints: int("totalPoints").default(0).notNull(),
    createdAt: bigint("createdAt", { mode: "number" }).notNull(),
    updatedAt: bigint("updatedAt", { mode: "number" }).notNull(),
  },
  table => [uniqueIndex("clubs_slug_unique").on(table.slug), uniqueIndex("clubs_name_unique").on(table.name), index("clubs_leaderboard_idx").on(table.totalPoints)],
);

export const clubRoles = ["owner", "officer", "member"] as const;

export const clubMemberships = mysqlTable(
  "club_memberships",
  {
    id: int("id").autoincrement().primaryKey(),
    clubId: varchar("clubId", { length: 36 }).notNull(),
    userId: int("userId").notNull(),
    role: mysqlEnum("role", clubRoles).default("member").notNull(),
    contributionPoints: int("contributionPoints").default(0).notNull(),
    joinedAt: bigint("joinedAt", { mode: "number" }).notNull(),
  },
  table => [uniqueIndex("club_memberships_unique").on(table.clubId, table.userId), index("club_memberships_user_idx").on(table.userId, table.joinedAt)],
);

export const challengeStatuses = ["proposed", "accepted", "in_progress", "finished", "declined", "expired"] as const;

export const clubChallenges = mysqlTable(
  "club_challenges",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    challengerClubId: varchar("challengerClubId", { length: 36 }).notNull(),
    challengedClubId: varchar("challengedClubId", { length: 36 }).notNull(),
    createdByUserId: int("createdByUserId").notNull(),
    status: mysqlEnum("status", challengeStatuses).default("proposed").notNull(),
    scheduledAt: bigint("scheduledAt", { mode: "number" }),
    tableId: varchar("tableId", { length: 36 }),
    createdAt: bigint("createdAt", { mode: "number" }).notNull(),
    updatedAt: bigint("updatedAt", { mode: "number" }).notNull(),
  },
  table => [index("club_challenges_status_idx").on(table.status, table.scheduledAt)],
);

export const tournamentStatuses = ["draft", "registration", "in_progress", "completed", "cancelled"] as const;

export const tournaments = mysqlTable(
  "tournaments",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    organizerUserId: int("organizerUserId").notNull(),
    name: varchar("name", { length: 80 }).notNull(),
    description: varchar("description", { length: 500 }),
    status: mysqlEnum("status", tournamentStatuses).default("draft").notNull(),
    format: varchar("format", { length: 32 }).default("single_elimination").notNull(),
    maxTeams: int("maxTeams").notNull(),
    registrationClosesAt: bigint("registrationClosesAt", { mode: "number" }).notNull(),
    startsAt: bigint("startsAt", { mode: "number" }).notNull(),
    createdAt: bigint("createdAt", { mode: "number" }).notNull(),
    updatedAt: bigint("updatedAt", { mode: "number" }).notNull(),
  },
  table => [index("tournaments_status_start_idx").on(table.status, table.startsAt)],
);

export const tournamentParticipants = mysqlTable(
  "tournament_participants",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    tournamentId: varchar("tournamentId", { length: 36 }).notNull(),
    captainUserId: int("captainUserId").notNull(),
    partnerUserId: int("partnerUserId"),
    teamName: varchar("teamName", { length: 64 }).notNull(),
    seed: int("seed"),
    registeredAt: bigint("registeredAt", { mode: "number" }).notNull(),
  },
  table => [uniqueIndex("tournament_captain_unique").on(table.tournamentId, table.captainUserId), index("tournament_participants_tournament_idx").on(table.tournamentId, table.seed)],
);

export const bracketMatchStatuses = ["pending", "ready", "in_progress", "completed", "bye"] as const;

export const tournamentMatches = mysqlTable(
  "tournament_matches",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    tournamentId: varchar("tournamentId", { length: 36 }).notNull(),
    roundNumber: int("roundNumber").notNull(),
    slotNumber: int("slotNumber").notNull(),
    participantAId: varchar("participantAId", { length: 36 }),
    participantBId: varchar("participantBId", { length: 36 }),
    winnerParticipantId: varchar("winnerParticipantId", { length: 36 }),
    tableId: varchar("tableId", { length: 36 }),
    status: mysqlEnum("status", bracketMatchStatuses).default("pending").notNull(),
    startsAt: bigint("startsAt", { mode: "number" }),
    completedAt: bigint("completedAt", { mode: "number" }),
  },
  table => [uniqueIndex("tournament_matches_round_slot_unique").on(table.tournamentId, table.roundNumber, table.slotNumber), index("tournament_matches_tournament_idx").on(table.tournamentId, table.roundNumber)],
);

export const achievementDefinitions = mysqlTable("achievement_definitions", {
  id: varchar("id", { length: 48 }).primaryKey(),
  category: varchar("category", { length: 32 }).notNull(),
  tier: varchar("tier", { length: 24 }).notNull(),
  points: int("points").default(0).notNull(),
  metadata: json("metadata").$type<Record<string, unknown>>().notNull(),
});

export const playerAchievements = mysqlTable(
  "player_achievements",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    achievementId: varchar("achievementId", { length: 48 }).notNull(),
    unlockedAt: bigint("unlockedAt", { mode: "number" }).notNull(),
  },
  table => [uniqueIndex("player_achievements_unique").on(table.userId, table.achievementId), index("player_achievements_user_idx").on(table.userId, table.unlockedAt)],
);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Profile = typeof profiles.$inferSelect;
export type PlayerStats = typeof playerStats.$inferSelect;
export type GameTable = typeof gameTables.$inferSelect;
export type GameSeat = typeof gameSeats.$inferSelect;
export type Game = typeof games.$inferSelect;
export type GameState = typeof gameStates.$inferSelect;
export type GameMove = typeof gameMoves.$inferSelect;
export type Club = typeof clubs.$inferSelect;
export type Tournament = typeof tournaments.$inferSelect;
