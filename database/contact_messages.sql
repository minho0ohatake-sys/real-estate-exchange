-- Bảng lưu tin nhắn từ form Liên hệ để ADMIN xem và phản hồi.
-- Chạy một lần trên database home_24h:
--   docker exec -i real-estate-mysql sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD" home_24h' < database/contact_messages.sql

CREATE TABLE IF NOT EXISTS `contact_messages` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(200) NOT NULL,
  `phone` VARCHAR(20) NULL,
  `subject` VARCHAR(200) NOT NULL,
  `message` VARCHAR(2000) NOT NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_contact_messages_read` (`is_read`),
  KEY `idx_contact_messages_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
