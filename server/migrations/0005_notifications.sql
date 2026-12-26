CREATE TABLE IF NOT EXISTS `notifications` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`body` text,
	`source` text,
	`url` text,
	`read_at` integer,
	`created_at` integer NOT NULL
);
