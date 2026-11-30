CREATE TABLE `two_factor` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`secret` text NOT NULL,
	`backup_codes` text NOT NULL,
	`verified` integer DEFAULT true,
	`failed_verification_count` integer DEFAULT 0,
	`locked_until` integer,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `two_factor_user_idx` ON `two_factor` (`user_id`);--> statement-breakpoint
CREATE TABLE `business_accounts` (
	`user_id` text PRIMARY KEY NOT NULL,
	`role` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `business_sessions` (
	`session_id` text PRIMARY KEY NOT NULL,
	`role` text NOT NULL,
	`mfa_verified` integer NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `session`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `coaching_messages` (
	`sequence` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`thread_id` text NOT NULL,
	`sender_id` text NOT NULL,
	`send_key` text NOT NULL,
	`body` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`thread_id`) REFERENCES `coaching_threads`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`sender_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `coaching_message_thread_idx` ON `coaching_messages` (`thread_id`,`sequence`);--> statement-breakpoint
CREATE INDEX `coaching_message_rate_idx` ON `coaching_messages` (`sender_id`,`created_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `coaching_send_key_idx` ON `coaching_messages` (`thread_id`,`sender_id`,`send_key`);--> statement-breakpoint
CREATE TABLE `coaching_threads` (
	`id` text PRIMARY KEY NOT NULL,
	`client_id` text NOT NULL,
	`coach_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`revoked_at` integer,
	`client_read_through` integer DEFAULT 0 NOT NULL,
	`coach_read_through` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`client_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`coach_id`) REFERENCES `business_accounts`(`user_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `coaching_thread_client_idx` ON `coaching_threads` (`client_id`);--> statement-breakpoint
CREATE INDEX `coaching_thread_coach_idx` ON `coaching_threads` (`coach_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `coaching_pair_idx` ON `coaching_threads` (`coach_id`,`client_id`);--> statement-breakpoint
ALTER TABLE `users` ADD `two_factor_enabled` integer DEFAULT false NOT NULL;