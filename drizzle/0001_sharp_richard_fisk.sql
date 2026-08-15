CREATE TABLE `achievement_definitions` (
	`id` varchar(48) NOT NULL,
	`category` varchar(32) NOT NULL,
	`tier` varchar(24) NOT NULL,
	`points` int NOT NULL DEFAULT 0,
	`metadata` json NOT NULL,
	CONSTRAINT `achievement_definitions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `club_challenges` (
	`id` varchar(36) NOT NULL,
	`challengerClubId` varchar(36) NOT NULL,
	`challengedClubId` varchar(36) NOT NULL,
	`createdByUserId` int NOT NULL,
	`status` enum('proposed','accepted','in_progress','finished','declined','expired') NOT NULL DEFAULT 'proposed',
	`scheduledAt` bigint,
	`tableId` varchar(36),
	`createdAt` bigint NOT NULL,
	`updatedAt` bigint NOT NULL,
	CONSTRAINT `club_challenges_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `club_memberships` (
	`id` int AUTO_INCREMENT NOT NULL,
	`clubId` varchar(36) NOT NULL,
	`userId` int NOT NULL,
	`role` enum('owner','officer','member') NOT NULL DEFAULT 'member',
	`contributionPoints` int NOT NULL DEFAULT 0,
	`joinedAt` bigint NOT NULL,
	CONSTRAINT `club_memberships_id` PRIMARY KEY(`id`),
	CONSTRAINT `club_memberships_unique` UNIQUE(`clubId`,`userId`)
);
--> statement-breakpoint
CREATE TABLE `clubs` (
	`id` varchar(36) NOT NULL,
	`ownerUserId` int NOT NULL,
	`name` varchar(48) NOT NULL,
	`slug` varchar(64) NOT NULL,
	`description` varchar(500),
	`crestUrl` text,
	`totalPoints` int NOT NULL DEFAULT 0,
	`createdAt` bigint NOT NULL,
	`updatedAt` bigint NOT NULL,
	CONSTRAINT `clubs_id` PRIMARY KEY(`id`),
	CONSTRAINT `clubs_slug_unique` UNIQUE(`slug`),
	CONSTRAINT `clubs_name_unique` UNIQUE(`name`)
);
--> statement-breakpoint
CREATE TABLE `game_moves` (
	`id` varchar(36) NOT NULL,
	`gameId` varchar(36) NOT NULL,
	`tableId` varchar(36) NOT NULL,
	`actorUserId` int,
	`turnNumber` int NOT NULL,
	`moveType` enum('draw','take_discard','open_meld','attach_card','replace_wildcard','discard','take_pozzetto','close') NOT NULL,
	`payload` json NOT NULL,
	`stateVersion` int NOT NULL,
	`createdAt` bigint NOT NULL,
	CONSTRAINT `game_moves_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `game_seats` (
	`id` int AUTO_INCREMENT NOT NULL,
	`tableId` varchar(36) NOT NULL,
	`userId` int,
	`displayName` varchar(32) NOT NULL,
	`position` enum('north','east','south','west') NOT NULL,
	`team` enum('a','b') NOT NULL,
	`status` enum('reserved','ready','connected','disconnected','left') NOT NULL DEFAULT 'reserved',
	`isAi` int NOT NULL DEFAULT 0,
	`connectedAt` bigint,
	`updatedAt` bigint NOT NULL,
	CONSTRAINT `game_seats_id` PRIMARY KEY(`id`),
	CONSTRAINT `game_seats_table_position_unique` UNIQUE(`tableId`,`position`)
);
--> statement-breakpoint
CREATE TABLE `game_tables` (
	`id` varchar(36) NOT NULL,
	`mode` enum('solo_ai','public_2v2','private_2v2','tournament_2v2') NOT NULL,
	`status` enum('waiting','seated','in_progress','finished','cancelled') NOT NULL DEFAULT 'waiting',
	`phase` enum('lobby','dealing','draw','play','discard','scoring','complete') NOT NULL DEFAULT 'lobby',
	`variant` varchar(48) NOT NULL DEFAULT 'classic_pairs',
	`hostUserId` int,
	`currentPlayerUserId` int,
	`turnNumber` int NOT NULL DEFAULT 0,
	`stateVersion` int NOT NULL DEFAULT 0,
	`invitationToken` varchar(64),
	`invitationExpiresAt` bigint,
	`state` json NOT NULL,
	`createdAt` bigint NOT NULL,
	`updatedAt` bigint NOT NULL,
	`startedAt` bigint,
	`finishedAt` bigint,
	CONSTRAINT `game_tables_id` PRIMARY KEY(`id`),
	CONSTRAINT `game_tables_invitation_token_unique` UNIQUE(`invitationToken`)
);
--> statement-breakpoint
CREATE TABLE `games` (
	`id` varchar(36) NOT NULL,
	`tableId` varchar(36) NOT NULL,
	`status` enum('active','finished','abandoned','timed_out') NOT NULL DEFAULT 'active',
	`roundNumber` int NOT NULL DEFAULT 1,
	`winningTeam` enum('a','b'),
	`teamAScore` int NOT NULL DEFAULT 0,
	`teamBScore` int NOT NULL DEFAULT 0,
	`startedAt` bigint NOT NULL,
	`finishedAt` bigint,
	`finalState` json,
	CONSTRAINT `games_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `messages` (
	`id` varchar(36) NOT NULL,
	`channel` enum('lobby','table','club','tournament') NOT NULL,
	`channelId` varchar(64) NOT NULL,
	`authorUserId` int NOT NULL,
	`body` varchar(800) NOT NULL,
	`createdAt` bigint NOT NULL,
	`deletedAt` bigint,
	CONSTRAINT `messages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `player_achievements` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`achievementId` varchar(48) NOT NULL,
	`unlockedAt` bigint NOT NULL,
	CONSTRAINT `player_achievements_id` PRIMARY KEY(`id`),
	CONSTRAINT `player_achievements_unique` UNIQUE(`userId`,`achievementId`)
);
--> statement-breakpoint
CREATE TABLE `player_stats` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`gamesPlayed` int NOT NULL DEFAULT 0,
	`wins` int NOT NULL DEFAULT 0,
	`losses` int NOT NULL DEFAULT 0,
	`draws` int NOT NULL DEFAULT 0,
	`totalPoints` int NOT NULL DEFAULT 0,
	`bestScore` int NOT NULL DEFAULT 0,
	`experience` int NOT NULL DEFAULT 0,
	`level` int NOT NULL DEFAULT 1,
	`currentStreak` int NOT NULL DEFAULT 0,
	`bestStreak` int NOT NULL DEFAULT 0,
	`updatedAt` bigint NOT NULL,
	CONSTRAINT `player_stats_id` PRIMARY KEY(`id`),
	CONSTRAINT `player_stats_user_id_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`nickname` varchar(32) NOT NULL,
	`avatarUrl` text,
	`bio` varchar(240),
	`locale` enum('it','en','es','pt') NOT NULL DEFAULT 'it',
	`countryCode` varchar(2),
	`createdAt` bigint NOT NULL,
	`updatedAt` bigint NOT NULL,
	CONSTRAINT `profiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `profiles_user_id_unique` UNIQUE(`userId`),
	CONSTRAINT `profiles_nickname_unique` UNIQUE(`nickname`)
);
--> statement-breakpoint
CREATE TABLE `tournament_matches` (
	`id` varchar(36) NOT NULL,
	`tournamentId` varchar(36) NOT NULL,
	`roundNumber` int NOT NULL,
	`slotNumber` int NOT NULL,
	`participantAId` varchar(36),
	`participantBId` varchar(36),
	`winnerParticipantId` varchar(36),
	`tableId` varchar(36),
	`status` enum('pending','ready','in_progress','completed','bye') NOT NULL DEFAULT 'pending',
	`startsAt` bigint,
	`completedAt` bigint,
	CONSTRAINT `tournament_matches_id` PRIMARY KEY(`id`),
	CONSTRAINT `tournament_matches_round_slot_unique` UNIQUE(`tournamentId`,`roundNumber`,`slotNumber`)
);
--> statement-breakpoint
CREATE TABLE `tournament_participants` (
	`id` varchar(36) NOT NULL,
	`tournamentId` varchar(36) NOT NULL,
	`captainUserId` int NOT NULL,
	`partnerUserId` int,
	`teamName` varchar(64) NOT NULL,
	`seed` int,
	`registeredAt` bigint NOT NULL,
	CONSTRAINT `tournament_participants_id` PRIMARY KEY(`id`),
	CONSTRAINT `tournament_captain_unique` UNIQUE(`tournamentId`,`captainUserId`)
);
--> statement-breakpoint
CREATE TABLE `tournaments` (
	`id` varchar(36) NOT NULL,
	`organizerUserId` int NOT NULL,
	`name` varchar(80) NOT NULL,
	`description` varchar(500),
	`status` enum('draft','registration','in_progress','completed','cancelled') NOT NULL DEFAULT 'draft',
	`format` varchar(32) NOT NULL DEFAULT 'single_elimination',
	`maxTeams` int NOT NULL,
	`registrationClosesAt` bigint NOT NULL,
	`startsAt` bigint NOT NULL,
	`createdAt` bigint NOT NULL,
	`updatedAt` bigint NOT NULL,
	CONSTRAINT `tournaments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `club_challenges_status_idx` ON `club_challenges` (`status`,`scheduledAt`);--> statement-breakpoint
CREATE INDEX `club_memberships_user_idx` ON `club_memberships` (`userId`,`joinedAt`);--> statement-breakpoint
CREATE INDEX `clubs_leaderboard_idx` ON `clubs` (`totalPoints`);--> statement-breakpoint
CREATE INDEX `game_moves_game_turn_idx` ON `game_moves` (`gameId`,`turnNumber`);--> statement-breakpoint
CREATE INDEX `game_moves_table_version_idx` ON `game_moves` (`tableId`,`stateVersion`);--> statement-breakpoint
CREATE INDEX `game_seats_user_idx` ON `game_seats` (`userId`,`updatedAt`);--> statement-breakpoint
CREATE INDEX `game_tables_lobby_idx` ON `game_tables` (`status`,`mode`,`createdAt`);--> statement-breakpoint
CREATE INDEX `game_tables_host_idx` ON `game_tables` (`hostUserId`,`updatedAt`);--> statement-breakpoint
CREATE INDEX `games_table_idx` ON `games` (`tableId`,`startedAt`);--> statement-breakpoint
CREATE INDEX `games_status_idx` ON `games` (`status`,`finishedAt`);--> statement-breakpoint
CREATE INDEX `messages_channel_idx` ON `messages` (`channel`,`channelId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `player_achievements_user_idx` ON `player_achievements` (`userId`,`unlockedAt`);--> statement-breakpoint
CREATE INDEX `player_stats_rank_idx` ON `player_stats` (`totalPoints`,`wins`);--> statement-breakpoint
CREATE INDEX `tournament_matches_tournament_idx` ON `tournament_matches` (`tournamentId`,`roundNumber`);--> statement-breakpoint
CREATE INDEX `tournament_participants_tournament_idx` ON `tournament_participants` (`tournamentId`,`seed`);--> statement-breakpoint
CREATE INDEX `tournaments_status_start_idx` ON `tournaments` (`status`,`startsAt`);