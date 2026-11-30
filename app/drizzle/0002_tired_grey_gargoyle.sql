CREATE TABLE `gym_listings` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`city` text NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`address` text NOT NULL,
	`ambience` text NOT NULL,
	`description` text NOT NULL,
	`whatsapp` text,
	`price_paise` integer NOT NULL,
	`staff` text NOT NULL,
	`updated_at` integer NOT NULL,
	`verified_at` integer,
	FOREIGN KEY (`owner_id`) REFERENCES `business_accounts`(`user_id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `gym_listings_path_idx` ON `gym_listings` (`city`,`slug`);--> statement-breakpoint
CREATE INDEX `gym_listings_owner_idx` ON `gym_listings` (`owner_id`);--> statement-breakpoint
CREATE INDEX `gym_listings_search_idx` ON `gym_listings` (`verified_at`,`city`,`name`);--> statement-breakpoint
CREATE TABLE `gym_reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`gym_id` text NOT NULL,
	`visit_id` text NOT NULL,
	`member_id` text NOT NULL,
	`rating` integer NOT NULL,
	`review` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`gym_id`) REFERENCES `gym_listings`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`visit_id`) REFERENCES `gym_visits`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`member_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `gym_reviews_member_idx` ON `gym_reviews` (`gym_id`,`member_id`);--> statement-breakpoint
CREATE INDEX `gym_reviews_recent_idx` ON `gym_reviews` (`gym_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `gym_visit_slots` (
	`id` text PRIMARY KEY NOT NULL,
	`gym_id` text NOT NULL,
	`starts_at` integer NOT NULL,
	`capacity` integer NOT NULL,
	`price_paise` integer NOT NULL,
	FOREIGN KEY (`gym_id`) REFERENCES `gym_listings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `gym_visit_slots_time_idx` ON `gym_visit_slots` (`gym_id`,`starts_at`);--> statement-breakpoint
CREATE TABLE `gym_visits` (
	`id` text PRIMARY KEY NOT NULL,
	`slot_id` text NOT NULL,
	`member_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`cancelled_at` integer,
	`checked_in_at` integer,
	FOREIGN KEY (`slot_id`) REFERENCES `gym_visit_slots`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`member_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `gym_visits_one_member_idx` ON `gym_visits` (`slot_id`,`member_id`);--> statement-breakpoint
CREATE INDEX `gym_visits_member_idx` ON `gym_visits` (`member_id`);