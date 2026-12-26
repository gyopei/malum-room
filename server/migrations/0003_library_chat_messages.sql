CREATE TABLE IF NOT EXISTS `library_chat_messages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`article_id` integer REFERENCES `library_articles`(`id`),
	`role` text NOT NULL,
	`text` text NOT NULL,
	`recorded` integer NOT NULL,
	`created_at` integer NOT NULL
);
