CREATE TABLE IF NOT EXISTS `library_articles` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`summary` text NOT NULL,
	`body` text,
	`body_kind` text,
	`why_it_matters` text NOT NULL,
	`category` text NOT NULL,
	`source_name` text NOT NULL,
	`source_url` text NOT NULL UNIQUE,
	`published_at` text,
	`origin` text NOT NULL,
	`collected_at` integer NOT NULL,
	`read_at` integer
);
