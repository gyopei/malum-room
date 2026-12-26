CREATE TABLE IF NOT EXISTS `library_feedback` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`article_id` integer REFERENCES `library_articles`(`id`),
	`rating` text,
	`comment` text NOT NULL,
	`input_method` text NOT NULL,
	`created_at` integer NOT NULL
);
