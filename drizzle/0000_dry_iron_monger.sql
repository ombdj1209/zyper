CREATE TABLE `duel_players` (
	`code` text NOT NULL,
	`slot` integer NOT NULL,
	`name` text NOT NULL,
	`token_hash` text NOT NULL,
	`ready` integer DEFAULT 0 NOT NULL,
	`result` text,
	PRIMARY KEY(`code`, `slot`),
	FOREIGN KEY (`code`) REFERENCES `duel_rooms`(`code`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `duel_token` ON `duel_players` (`token_hash`);--> statement-breakpoint
CREATE TABLE `duel_rooms` (
	`code` text PRIMARY KEY NOT NULL,
	`plan` text NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`start_at` integer,
	`creator_hash` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `duel_creator_created` ON `duel_rooms` (`creator_hash`,`created_at`);