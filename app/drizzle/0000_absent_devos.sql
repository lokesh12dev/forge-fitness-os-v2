CREATE TABLE `ai_apply_tokens` (
	`token` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`plan_id` text NOT NULL,
	`version_no` integer DEFAULT 1 NOT NULL,
	`result_json` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `ai_conversations` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`module` text NOT NULL,
	`role` text NOT NULL,
	`content` text NOT NULL,
	`status` text DEFAULT 'complete' NOT NULL,
	`plan_id` text,
	`plan_json` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `ai_conv_user_module_idx` ON `ai_conversations` (`user_id`,`module`);--> statement-breakpoint
CREATE INDEX `ai_conv_user_module_created_idx` ON `ai_conversations` (`user_id`,`module`,`created_at`);--> statement-breakpoint
CREATE TABLE `ai_goals` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`title` text NOT NULL,
	`metric` text NOT NULL,
	`start_value` real NOT NULL,
	`current_value` real NOT NULL,
	`target_value` real NOT NULL,
	`unit` text DEFAULT 'kg' NOT NULL,
	`deadline` text,
	`related_plan_id` text,
	`milestones_json` text DEFAULT '[]' NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `ai_goals_user_idx` ON `ai_goals` (`user_id`);--> statement-breakpoint
CREATE INDEX `ai_goals_user_created_idx` ON `ai_goals` (`user_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `ai_plan_versions` (
	`id` text PRIMARY KEY NOT NULL,
	`plan_id` text NOT NULL,
	`version_no` integer NOT NULL,
	`payload_json` text NOT NULL,
	`schema_version` text DEFAULT '2.0' NOT NULL,
	`change_summary` text DEFAULT 'Initial draft' NOT NULL,
	`created_by` text DEFAULT 'ai' NOT NULL,
	`created_at` integer NOT NULL,
	`applied_at` integer,
	FOREIGN KEY (`plan_id`) REFERENCES `ai_plans`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ai_plan_ver_unique_idx` ON `ai_plan_versions` (`plan_id`,`version_no`);--> statement-breakpoint
CREATE TABLE `ai_plans` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`module` text NOT NULL,
	`title` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`current_version_id` text,
	`parent_plan_id` text,
	`provider` text DEFAULT 'forge-engine' NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`plan_json` text NOT NULL,
	`created_at` integer NOT NULL,
	`applied_at` integer,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `ai_plans_user_module_idx` ON `ai_plans` (`user_id`,`module`);--> statement-breakpoint
CREATE INDEX `ai_plans_user_module_created_idx` ON `ai_plans` (`user_id`,`module`,`created_at`);--> statement-breakpoint
CREATE TABLE `ai_usage` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`module` text NOT NULL,
	`provider` text NOT NULL,
	`model` text NOT NULL,
	`in_tokens` integer DEFAULT 0 NOT NULL,
	`out_tokens` integer DEFAULT 0 NOT NULL,
	`latency_ms` integer DEFAULT 0 NOT NULL,
	`fell_back` integer DEFAULT false NOT NULL,
	`error_code` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `ai_usage_user_created_idx` ON `ai_usage` (`user_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `account` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`user_id` text NOT NULL,
	`access_token` text,
	`refresh_token` text,
	`id_token` text,
	`access_token_expires_at` integer,
	`refresh_token_expires_at` integer,
	`scope` text,
	`password` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `account_user_idx` ON `account` (`user_id`);--> statement-breakpoint
CREATE TABLE `session` (
	`id` text PRIMARY KEY NOT NULL,
	`expires_at` integer NOT NULL,
	`token` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`user_id` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `session_token_idx` ON `session` (`token`);--> statement-breakpoint
CREATE INDEX `session_user_idx` ON `session` (`user_id`);--> statement-breakpoint
CREATE TABLE `verification` (
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `verification_identifier_idx` ON `verification` (`identifier`);--> statement-breakpoint
CREATE TABLE `body_metrics` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`date` text NOT NULL,
	`weight_kg` real,
	`body_fat` real,
	`sleep_hours` real,
	`hrv` integer,
	`resting_hr` integer,
	`soreness` integer DEFAULT 0 NOT NULL,
	`steps` integer,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `body_metrics_user_date_idx` ON `body_metrics` (`user_id`,`date`);--> statement-breakpoint
CREATE TABLE `challenges` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`description` text NOT NULL,
	`metric` text NOT NULL,
	`target` real NOT NULL,
	`unit` text NOT NULL,
	`starts_at` integer NOT NULL,
	`ends_at` integer NOT NULL,
	`participants` integer DEFAULT 0 NOT NULL,
	`accent` text DEFAULT '#0A84FF' NOT NULL
);
--> statement-breakpoint
CREATE TABLE `checkins` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`gym_id` text NOT NULL,
	`note` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`gym_id`) REFERENCES `gyms`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `checkins_user_idx` ON `checkins` (`user_id`);--> statement-breakpoint
CREATE TABLE `coach_memory` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`module` text NOT NULL,
	`kind` text NOT NULL,
	`key` text NOT NULL,
	`value_json` text NOT NULL,
	`source` text DEFAULT 'system' NOT NULL,
	`confidence` real DEFAULT 1 NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `coach_memory_unique_idx` ON `coach_memory` (`user_id`,`module`,`kind`,`key`);--> statement-breakpoint
CREATE TABLE `coach_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`role` text NOT NULL,
	`content` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `coach_messages_user_idx` ON `coach_messages` (`user_id`);--> statement-breakpoint
CREATE TABLE `exercises` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`primary_muscle` text NOT NULL,
	`secondary_muscles` text DEFAULT '[]' NOT NULL,
	`equipment` text NOT NULL,
	`category` text NOT NULL,
	`pattern` text NOT NULL,
	`unilateral` integer DEFAULT false NOT NULL,
	`difficulty` text DEFAULT 'intermediate' NOT NULL,
	`instructions` text DEFAULT '[]' NOT NULL,
	`cues` text DEFAULT '[]' NOT NULL,
	`tempo` text DEFAULT '2-0-1' NOT NULL,
	`popularity` integer DEFAULT 50 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `exercises_slug_idx` ON `exercises` (`slug`);--> statement-breakpoint
CREATE INDEX `exercises_muscle_idx` ON `exercises` (`primary_muscle`);--> statement-breakpoint
CREATE INDEX `exercises_pattern_idx` ON `exercises` (`pattern`);--> statement-breakpoint
CREATE TABLE `follows` (
	`follower_id` text NOT NULL,
	`following_id` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`follower_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`following_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `follows_pair_idx` ON `follows` (`follower_id`,`following_id`);--> statement-breakpoint
CREATE TABLE `form_check_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`workout_id` text,
	`lift` text NOT NULL,
	`angle` text DEFAULT 'Side' NOT NULL,
	`mode` text DEFAULT 'camera' NOT NULL,
	`reps` integer DEFAULT 0 NOT NULL,
	`score` integer DEFAULT 0 NOT NULL,
	`verdict` text NOT NULL,
	`metrics_json` text DEFAULT '[]' NOT NULL,
	`issues_json` text DEFAULT '[]' NOT NULL,
	`rep_breakdown_json` text DEFAULT '[]' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `form_check_user_created_idx` ON `form_check_sessions` (`user_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `gyms` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`city` text NOT NULL,
	`member_count` integer DEFAULT 0 NOT NULL,
	`busyness` integer DEFAULT 40 NOT NULL,
	`accent` text DEFAULT '#C9F73A' NOT NULL
);
--> statement-breakpoint
CREATE TABLE `macro_targets` (
	`user_id` text PRIMARY KEY NOT NULL,
	`calories` integer DEFAULT 2800 NOT NULL,
	`protein` integer DEFAULT 190 NOT NULL,
	`carbs` integer DEFAULT 320 NOT NULL,
	`fat` integer DEFAULT 80 NOT NULL,
	`water_ml` integer DEFAULT 3500 NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `nutrition_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`date` text NOT NULL,
	`meal` text NOT NULL,
	`name` text NOT NULL,
	`serving` text DEFAULT '1 serving' NOT NULL,
	`calories` integer NOT NULL,
	`protein` real NOT NULL,
	`carbs` real NOT NULL,
	`fat` real NOT NULL,
	`source` text DEFAULT 'manual' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `nutrition_user_date_idx` ON `nutrition_logs` (`user_id`,`date`);--> statement-breakpoint
CREATE TABLE `personal_records` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`exercise_id` text NOT NULL,
	`type` text DEFAULT 'e1rm' NOT NULL,
	`value` real NOT NULL,
	`reps` integer DEFAULT 0 NOT NULL,
	`achieved_at` integer NOT NULL,
	`workout_id` text,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`exercise_id`) REFERENCES `exercises`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `prs_user_idx` ON `personal_records` (`user_id`);--> statement-breakpoint
CREATE INDEX `prs_exercise_idx` ON `personal_records` (`exercise_id`);--> statement-breakpoint
CREATE TABLE `post_comments` (
	`id` text PRIMARY KEY NOT NULL,
	`post_id` text NOT NULL,
	`user_id` text NOT NULL,
	`content` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `post_comments_post_idx` ON `post_comments` (`post_id`);--> statement-breakpoint
CREATE TABLE `post_likes` (
	`post_id` text NOT NULL,
	`user_id` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `post_likes_pair_idx` ON `post_likes` (`post_id`,`user_id`);--> statement-breakpoint
CREATE TABLE `posts` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`type` text DEFAULT 'pr' NOT NULL,
	`title` text NOT NULL,
	`body` text,
	`meta` text,
	`workout_id` text,
	`likes` integer DEFAULT 0 NOT NULL,
	`comments` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `posts_created_idx` ON `posts` (`created_at`);--> statement-breakpoint
CREATE TABLE `routine_days` (
	`id` text PRIMARY KEY NOT NULL,
	`routine_id` text NOT NULL,
	`day_index` integer NOT NULL,
	`name` text NOT NULL,
	`focus` text NOT NULL,
	FOREIGN KEY (`routine_id`) REFERENCES `routines`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `routine_days_routine_idx` ON `routine_days` (`routine_id`);--> statement-breakpoint
CREATE TABLE `routine_exercises` (
	`id` text PRIMARY KEY NOT NULL,
	`routine_day_id` text NOT NULL,
	`exercise_id` text NOT NULL,
	`position` integer NOT NULL,
	`sets` integer DEFAULT 3 NOT NULL,
	`reps_min` integer DEFAULT 8 NOT NULL,
	`reps_max` integer DEFAULT 12 NOT NULL,
	`rest_sec` integer DEFAULT 90 NOT NULL,
	`rpe_target` real DEFAULT 8 NOT NULL,
	`superset_group` text,
	FOREIGN KEY (`routine_day_id`) REFERENCES `routine_days`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`exercise_id`) REFERENCES `exercises`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `routine_exercises_day_idx` ON `routine_exercises` (`routine_day_id`);--> statement-breakpoint
CREATE TABLE `routines` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text,
	`name` text NOT NULL,
	`subtitle` text NOT NULL,
	`description` text NOT NULL,
	`goal` text NOT NULL,
	`level` text NOT NULL,
	`days_per_week` integer NOT NULL,
	`weeks` integer NOT NULL,
	`accent` text DEFAULT '#C9F73A' NOT NULL,
	`is_public` integer DEFAULT true NOT NULL,
	`enrolled` integer DEFAULT false NOT NULL,
	`rating` real DEFAULT 4.8 NOT NULL,
	`members` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `runtime_kv` (
	`key` text PRIMARY KEY NOT NULL,
	`value_json` text NOT NULL,
	`expires_at` integer
);
--> statement-breakpoint
CREATE TABLE `sync_proposals` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`trigger_type` text NOT NULL,
	`origin_module` text NOT NULL,
	`target_module` text NOT NULL,
	`target_entity` text DEFAULT 'default' NOT NULL,
	`causal_chain_id` text NOT NULL,
	`depth` integer DEFAULT 1 NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`title` text NOT NULL,
	`rationale` text NOT NULL,
	`payload_json` text NOT NULL,
	`created_at` integer NOT NULL,
	`resolved_at` integer,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `sync_proposals_user_status_idx` ON `sync_proposals` (`user_id`,`status`,`created_at`);--> statement-breakpoint
CREATE TABLE `user_challenges` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`challenge_id` text NOT NULL,
	`joined_at` integer NOT NULL,
	`progress` real DEFAULT 0 NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`challenge_id`) REFERENCES `challenges`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_challenges_pair_idx` ON `user_challenges` (`user_id`,`challenge_id`);--> statement-breakpoint
CREATE INDEX `user_challenges_user_idx` ON `user_challenges` (`user_id`);--> statement-breakpoint
CREATE TABLE `user_schedule_states` (
	`user_id` text PRIMARY KEY NOT NULL,
	`state_json` text NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`email_verified` integer DEFAULT false NOT NULL,
	`name` text NOT NULL,
	`image` text,
	`handle` text DEFAULT 'athlete' NOT NULL,
	`initials` text DEFAULT 'AT' NOT NULL,
	`accent` text DEFAULT '#0A84FF' NOT NULL,
	`bio` text,
	`goal` text DEFAULT 'hypertrophy' NOT NULL,
	`experience` text DEFAULT 'intermediate' NOT NULL,
	`sex` text DEFAULT 'male' NOT NULL,
	`weight_kg` real DEFAULT 80 NOT NULL,
	`height_cm` real DEFAULT 178 NOT NULL,
	`unit_pref` text DEFAULT 'kg' NOT NULL,
	`timezone` text DEFAULT 'Asia/Kolkata' NOT NULL,
	`theme_pref` text DEFAULT 'system' NOT NULL,
	`text_scale` text DEFAULT 'default' NOT NULL,
	`reduce_motion` integer DEFAULT false NOT NULL,
	`haptics_enabled` integer DEFAULT true NOT NULL,
	`is_demo` integer DEFAULT false NOT NULL,
	`demo_expires_at` integer,
	`enrolled_routine_id` text,
	`wearables_json` text,
	`subscription_tier` text DEFAULT 'pro' NOT NULL,
	`billing_currency` text DEFAULT 'INR' NOT NULL,
	`privacy_visibility` text DEFAULT 'public' NOT NULL,
	`telemetry_opt_in` integer DEFAULT false NOT NULL,
	`equipment` text DEFAULT '["barbell","dumbbell","machine","cable","bodyweight","kettlebell","bands"]' NOT NULL,
	`streak` integer DEFAULT 0 NOT NULL,
	`xp` integer DEFAULT 0 NOT NULL,
	`level` integer DEFAULT 1 NOT NULL,
	`onboarded` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_idx` ON `users` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `users_handle_idx` ON `users` (`handle`);--> statement-breakpoint
CREATE TABLE `water_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`date` text NOT NULL,
	`ml` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `water_user_date_idx` ON `water_logs` (`user_id`,`date`);--> statement-breakpoint
CREATE TABLE `workout_exercises` (
	`id` text PRIMARY KEY NOT NULL,
	`workout_id` text NOT NULL,
	`exercise_id` text NOT NULL,
	`position` integer NOT NULL,
	`target_sets` integer DEFAULT 3 NOT NULL,
	`reps_min` integer DEFAULT 8 NOT NULL,
	`reps_max` integer DEFAULT 12 NOT NULL,
	`rest_sec` integer DEFAULT 90 NOT NULL,
	`rpe_target` real DEFAULT 8 NOT NULL,
	`superset_group` text,
	`swapped_from` text,
	`notes` text,
	FOREIGN KEY (`workout_id`) REFERENCES `workouts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`exercise_id`) REFERENCES `exercises`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `workout_exercises_workout_idx` ON `workout_exercises` (`workout_id`);--> statement-breakpoint
CREATE TABLE `workout_sets` (
	`id` text PRIMARY KEY NOT NULL,
	`workout_id` text NOT NULL,
	`exercise_id` text NOT NULL,
	`set_index` integer NOT NULL,
	`weight_kg` real DEFAULT 0 NOT NULL,
	`reps` integer DEFAULT 0 NOT NULL,
	`rpe` real DEFAULT 8 NOT NULL,
	`is_warmup` integer DEFAULT false NOT NULL,
	`is_pr` integer DEFAULT false NOT NULL,
	`completed_at` integer NOT NULL,
	FOREIGN KEY (`workout_id`) REFERENCES `workouts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`exercise_id`) REFERENCES `exercises`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `workout_sets_workout_idx` ON `workout_sets` (`workout_id`);--> statement-breakpoint
CREATE INDEX `workout_sets_exercise_idx` ON `workout_sets` (`exercise_id`);--> statement-breakpoint
CREATE TABLE `workouts` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`routine_id` text,
	`name` text NOT NULL,
	`focus` text DEFAULT 'Full body' NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`readiness` integer DEFAULT 80 NOT NULL,
	`started_at` integer NOT NULL,
	`completed_at` integer,
	`duration_sec` integer DEFAULT 0 NOT NULL,
	`total_volume` real DEFAULT 0 NOT NULL,
	`total_sets` integer DEFAULT 0 NOT NULL,
	`calories` integer DEFAULT 0 NOT NULL,
	`notes` text,
	`compressed` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `workouts_user_idx` ON `workouts` (`user_id`);--> statement-breakpoint
CREATE INDEX `workouts_status_idx` ON `workouts` (`status`);