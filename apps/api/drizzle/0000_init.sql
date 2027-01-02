-- Drizzle로 바꾸기 전에 만든 운영 DB에는 같은 테이블이 이미 있다. 그때는 아무것도 하지 않도록 생성된 SQL을 고쳤다
CREATE TABLE IF NOT EXISTS `users` (
	`id` char(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	`google_sub` varchar(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	PRIMARY KEY (`id`),
	CONSTRAINT `google_sub` UNIQUE (`google_sub`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `sessions` (
	`id_hash` binary(32) NOT NULL,
	`user_id` char(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	`expires_at` datetime(3) NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	PRIMARY KEY (`id_hash`),
	KEY `user_id` (`user_id`),
	CONSTRAINT `sessions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `word_progress` (
	`user_id` char(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	`language` varchar(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	`level` varchar(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	`word_id` int unsigned NOT NULL,
	`memorized` boolean NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	PRIMARY KEY (`user_id`,`language`,`level`,`word_id`),
	CONSTRAINT `word_progress_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `level_position` (
	`user_id` char(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	`language` varchar(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	`level` varchar(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
	`word_id` int unsigned NOT NULL,
	`changed_at` datetime(3) NOT NULL,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
	PRIMARY KEY (`user_id`,`language`,`level`),
	CONSTRAINT `level_position_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
);
