-- Bảng thông báo cho chuông người dùng và quản trị viên.
-- Chạy một lần trên database home_24h:
--   docker exec -i real-estate-mysql sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD" home_24h' < database/notifications.sql

CREATE TABLE IF NOT EXISTS `notifications` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `recipient_id` INT NULL,
  `recipient_role` VARCHAR(20) NOT NULL,
  `type` VARCHAR(50) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `message` VARCHAR(2000) NULL,
  `note_content` VARCHAR(2000) NULL,
  `real_estate_id` INT NULL,
  `contact_message_id` INT NULL,
  `actor_id` INT NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_notifications_recipient` (`recipient_role`, `recipient_id`, `is_read`),
  KEY `idx_notifications_actor` (`type`, `actor_id`, `real_estate_id`),
  KEY `idx_notifications_contact_message` (`contact_message_id`),
  KEY `idx_notifications_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Nếu bảng `notifications` đã tồn tại từ phiên bản trước (chưa có cột
-- contact_message_id), chạy thêm một lần:
-- ALTER TABLE `notifications`
--   ADD COLUMN `contact_message_id` INT NULL,
--   ADD INDEX `idx_notifications_contact_message` (`contact_message_id`);
