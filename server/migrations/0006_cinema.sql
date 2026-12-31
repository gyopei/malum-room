CREATE TABLE IF NOT EXISTS `cinema_theatres` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`url` text NOT NULL,
	`position` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `cinema_theatres_name_unique` ON `cinema_theatres` (`name`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `cinema_days` (
	`theatre_id` integer NOT NULL,
	`date` text NOT NULL,
	`is_announced` integer NOT NULL,
	`showings` text NOT NULL,
	`collected_at` integer,
	`is_unreadable` integer NOT NULL,
	PRIMARY KEY(`theatre_id`, `date`)
);
