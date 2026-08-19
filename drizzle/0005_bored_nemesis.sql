CREATE TABLE `table_notifications` (
	`id` varchar(36) NOT NULL,
	`userId` int NOT NULL,
	`tableId` varchar(36) NOT NULL,
	`kind` enum('invite_invalidated','table_restored') NOT NULL,
	`createdAt` bigint NOT NULL,
	`readAt` bigint,
	CONSTRAINT `table_notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `table_notifications_user_idx` ON `table_notifications` (`userId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `table_notifications_table_idx` ON `table_notifications` (`tableId`,`createdAt`);