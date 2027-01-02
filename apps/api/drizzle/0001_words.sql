CREATE TABLE `sentences` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`language` varchar(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	`level` varchar(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	`word_id` int unsigned NOT NULL,
	`original` text NOT NULL,
	`korean` text NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	CONSTRAINT `sentences_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `words` (
	`language` varchar(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	`level` varchar(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	`id` int unsigned NOT NULL,
	`original` varchar(100),
	`pronunciation` varchar(100) NOT NULL,
	`koreans` json NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	CONSTRAINT `words_language_level_id_pk` PRIMARY KEY(`language`,`level`,`id`)
);
--> statement-breakpoint
ALTER TABLE `sentences` ADD CONSTRAINT `sentences_word` FOREIGN KEY (`language`,`level`,`word_id`) REFERENCES `words`(`language`,`level`,`id`) ON DELETE cascade ON UPDATE no action;