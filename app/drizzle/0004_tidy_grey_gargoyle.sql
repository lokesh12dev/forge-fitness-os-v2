CREATE TABLE `coaching_invites` (
	`id` text PRIMARY KEY NOT NULL,
	`coach_id` text NOT NULL,
	`client_id` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`coach_id`) REFERENCES `business_accounts`(`user_id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`client_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `coaching_invites_client_idx` ON `coaching_invites` (`client_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `coaching_invite_pair_idx` ON `coaching_invites` (`coach_id`,`client_id`);--> statement-breakpoint
CREATE TABLE `coaching_workouts` (
	`id` text PRIMARY KEY NOT NULL,
	`thread_id` text NOT NULL,
	`date` text NOT NULL,
	`name` text NOT NULL,
	`notes` text NOT NULL,
	`exercise_json` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`thread_id`) REFERENCES `coaching_threads`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `coaching_workouts_date_idx` ON `coaching_workouts` (`thread_id`,`date`);--> statement-breakpoint
CREATE TABLE `gym_promotions` (
	`id` text PRIMARY KEY NOT NULL,
	`gym_id` text NOT NULL,
	`amount_paise` integer NOT NULL,
	`provider_id` text,
	`checkout_url` text,
	`mode` text NOT NULL,
	`created_at` integer NOT NULL,
	`paid_at` integer,
	`expires_at` integer,
	FOREIGN KEY (`gym_id`) REFERENCES `gym_listings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `gym_promotions_provider_id_unique` ON `gym_promotions` (`provider_id`);--> statement-breakpoint
CREATE INDEX `gym_promotion_rank_idx` ON `gym_promotions` (`gym_id`,`expires_at`);--> statement-breakpoint
CREATE TABLE `gym_tours` (
	`gym_id` text PRIMARY KEY NOT NULL,
	`asset` blob NOT NULL,
	`uploaded_at` integer NOT NULL,
	`uploaded_by` text NOT NULL,
	FOREIGN KEY (`gym_id`) REFERENCES `gym_listings`(`id`) ON UPDATE no action ON DELETE cascade
);
