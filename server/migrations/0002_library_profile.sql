CREATE TABLE IF NOT EXISTS `library_profile` (
	`id` integer PRIMARY KEY NOT NULL,
	`interests` text NOT NULL,
	`avoid` text NOT NULL,
	`updated_at` integer NOT NULL
);
