CREATE TABLE `matchmaking_queue` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`joinedAt` bigint NOT NULL,
	CONSTRAINT `matchmaking_queue_id` PRIMARY KEY(`id`),
	CONSTRAINT `matchmaking_queue_user_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE INDEX `matchmaking_queue_joined_idx` ON `matchmaking_queue` (`joinedAt`);