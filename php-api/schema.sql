-- PloiJai (ปล่อยใจ) MySQL Schema for XAMPP / phpMyAdmin
-- Charset: utf8mb4 for full Thai language & Emoji support

CREATE DATABASE IF NOT EXISTS `ploijai_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `ploijai_db`;

CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `email` VARCHAR(191) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `auth_sessions` (
  `token` CHAR(64) NOT NULL PRIMARY KEY,
  `user_id` VARCHAR(64) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_auth_sessions_user` (`user_id`),
  CONSTRAINT `fk_auth_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `match_queue` (
  `client_id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `user_id` VARCHAR(64) NOT NULL,
  `role` ENUM('venter', 'listener') NOT NULL,
  `mood` VARCHAR(24) NULL,
  `last_seen_at` DATETIME NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_match_queue_role_created` (`role`, `created_at`),
  INDEX `idx_match_queue_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `chat_rooms` (
  `room_id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `venter_client_id` VARCHAR(64) NOT NULL,
  `venter_user_id` VARCHAR(64) NOT NULL,
  `venter_persona` VARCHAR(64) NOT NULL,
  `venter_mood` VARCHAR(24) NULL,
  `venter_last_seen` DATETIME NOT NULL,
  `venter_typing_until` DATETIME NULL,
  `listener_client_id` VARCHAR(64) NOT NULL,
  `listener_user_id` VARCHAR(64) NOT NULL,
  `listener_persona` VARCHAR(64) NOT NULL,
  `listener_mood` VARCHAR(24) NULL,
  `listener_last_seen` DATETIME NOT NULL,
  `listener_typing_until` DATETIME NULL,
  `status` ENUM('active', 'closed') NOT NULL DEFAULT 'active',
  `closed_reason` VARCHAR(32) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_chat_rooms_venter` (`venter_client_id`, `status`),
  INDEX `idx_chat_rooms_listener` (`listener_client_id`, `status`),
  INDEX `idx_chat_rooms_users` (`venter_user_id`, `listener_user_id`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Ephemeral in-room messages: permanently deleted as soon as the room closes
CREATE TABLE IF NOT EXISTS `chat_messages` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `room_id` VARCHAR(64) NOT NULL,
  `sender_client_id` VARCHAR(64) NULL,
  `kind` ENUM('chat', 'empathy', 'system') NOT NULL DEFAULT 'chat',
  `empathy_id` VARCHAR(16) NULL,
  `text` TEXT NOT NULL,
  `time_str` VARCHAR(10) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_chat_messages_room` (`room_id`, `id`),
  CONSTRAINT `fk_chat_messages_room` FOREIGN KEY (`room_id`) REFERENCES `chat_rooms`(`room_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `reports` (
  `id` VARCHAR(32) NOT NULL PRIMARY KEY,
  `target_id` VARCHAR(64) NOT NULL,
  `reporter_id` VARCHAR(64) NOT NULL,
  `reason_id` VARCHAR(32) NOT NULL,
  `reason_label` VARCHAR(128) NOT NULL,
  `note` VARCHAR(240) NOT NULL DEFAULT '',
  `dismissed` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_reports_target` (`target_id`, `dismissed`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `bans` (
  `target_id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `reason` VARCHAR(240) NOT NULL,
  `banned_by` VARCHAR(32) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `blocked_pairs` (
  `pair_key` VARCHAR(140) NOT NULL PRIMARY KEY,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
