CREATE TABLE `game_states` (
	`gameId` varchar(36) NOT NULL,
	`tableId` varchar(36) NOT NULL,
	`stateVersion` int NOT NULL DEFAULT 0,
	`schemaVersion` int NOT NULL DEFAULT 1,
	`state` json NOT NULL,
	`updatedAt` bigint NOT NULL,
	CONSTRAINT `game_states_gameId` PRIMARY KEY(`gameId`),
	CONSTRAINT `game_states_table_unique` UNIQUE(`tableId`)
);
--> statement-breakpoint
ALTER TABLE `game_moves` ADD `actionId` varchar(48);--> statement-breakpoint
ALTER TABLE `game_moves` ADD CONSTRAINT `game_moves_table_action_unique` UNIQUE(`tableId`,`actionId`);--> statement-breakpoint
CREATE INDEX `game_states_updated_idx` ON `game_states` (`updatedAt`);