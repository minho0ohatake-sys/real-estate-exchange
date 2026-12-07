-- ============================================================================
-- DATABASE CHO VÍ TIỀN – GÓI VIP – GIỚI HẠN ĐĂNG TIN – NẠP TIỀN
-- ----------------------------------------------------------------------------
-- Chạy sau khi đã import home_24h.sql:
--   docker exec -i real-estate-mysql \
--     sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD" home_24h' \
--     < database/wallet_vip.sql
--
-- Script có thể chạy lại nhiều lần:
--   - CREATE TABLE IF NOT EXISTS
--   - Seed gói VIP bằng ON DUPLICATE KEY UPDATE
--   - Backfill ví chỉ cho employee chưa có ví
-- ============================================================================

SET NAMES utf8mb4;

-- ----------------------------------------------------------------------------
-- 1. Gói VIP
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `vip_packages` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(30) NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `duration_days` INT NOT NULL,
  `price` BIGINT NOT NULL,
  `description` VARCHAR(1000) NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_vip_packages_code` (`code`),
  KEY `idx_vip_packages_active` (`is_active`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. Ví tiền
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `wallets` (
  `employee_id` INT NOT NULL,
  `balance` BIGINT NOT NULL DEFAULT 0,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`employee_id`),
  CONSTRAINT `fk_wallets_employee`
    FOREIGN KEY (`employee_id`) REFERENCES `employees` (`EmployeeID`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. Đơn nạp tiền
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `payment_orders` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `order_code` VARCHAR(50) NOT NULL,
  `employee_id` INT NOT NULL,
  `amount` BIGINT NOT NULL,
  `provider` VARCHAR(30) NOT NULL DEFAULT 'MOCK',
  `status` VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  `pay_url` VARCHAR(1000) NULL,
  `provider_transaction_id` VARCHAR(100) NULL,
  `provider_response_code` VARCHAR(10) NULL,
  `bank_code` VARCHAR(20) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NULL,
  `paid_at` DATETIME NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_payment_orders_code` (`order_code`),
  KEY `idx_payment_orders_employee` (`employee_id`, `created_at`),
  KEY `idx_payment_orders_status` (`status`),
  CONSTRAINT `fk_payment_orders_employee`
    FOREIGN KEY (`employee_id`) REFERENCES `employees` (`EmployeeID`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. Lịch sử giao dịch ví
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `wallet_transactions` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `employee_id` INT NOT NULL,
  `type` VARCHAR(30) NOT NULL,
  `amount` BIGINT NOT NULL,
  `balance_before` BIGINT NOT NULL,
  `balance_after` BIGINT NOT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'SUCCESS',
  `reference_code` VARCHAR(50) NOT NULL,
  `payment_order_id` INT NULL,
  `description` VARCHAR(500) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_wallet_transactions_reference` (`reference_code`),
  KEY `idx_wallet_transactions_employee` (`employee_id`, `created_at`),
  KEY `idx_wallet_transactions_type` (`type`),
  KEY `idx_wallet_transactions_status` (`status`),
  CONSTRAINT `fk_wallet_transactions_employee`
    FOREIGN KEY (`employee_id`) REFERENCES `employees` (`EmployeeID`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_wallet_transactions_payment_order`
    FOREIGN KEY (`payment_order_id`) REFERENCES `payment_orders` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. Gói VIP đã mua
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `vip_subscriptions` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `employee_id` INT NOT NULL,
  `package_id` INT NOT NULL,
  `start_at` DATETIME NOT NULL,
  `end_at` DATETIME NOT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  `transaction_id` INT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_vip_subscriptions_employee`
    (`employee_id`, `status`, `end_at`),
  CONSTRAINT `fk_vip_subscriptions_employee`
    FOREIGN KEY (`employee_id`) REFERENCES `employees` (`EmployeeID`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_vip_subscriptions_package`
    FOREIGN KEY (`package_id`) REFERENCES `vip_packages` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_vip_subscriptions_transaction`
    FOREIGN KEY (`transaction_id`) REFERENCES `wallet_transactions` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. Đếm số bài đăng trong ngày
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `daily_post_usage` (
  `employee_id` INT NOT NULL,
  `usage_date` DATE NOT NULL,
  `used_count` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`employee_id`, `usage_date`),
  CONSTRAINT `fk_daily_post_usage_employee`
    FOREIGN KEY (`employee_id`) REFERENCES `employees` (`EmployeeID`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. Seed gói VIP mẫu
-- ----------------------------------------------------------------------------
INSERT INTO `vip_packages`
  (`code`, `name`, `duration_days`, `price`, `description`, `is_active`, `sort_order`)
VALUES
  ('VIP_7',   'VIP 7 ngày',   7,   49000,  'Đăng tin không giới hạn trong 7 ngày.',   1, 1),
  ('VIP_30',  'VIP 30 ngày',  30,  149000, 'Đăng tin không giới hạn trong 30 ngày.',  1, 2),
  ('VIP_90',  'VIP 90 ngày',  90,  399000, 'Đăng tin không giới hạn trong 90 ngày.',  1, 3),
  ('VIP_365', 'VIP 365 ngày', 365, 1299000,'Đăng tin không giới hạn trong 365 ngày.', 1, 4)
ON DUPLICATE KEY UPDATE
  `name` = VALUES(`name`),
  `duration_days` = VALUES(`duration_days`),
  `price` = VALUES(`price`),
  `description` = VALUES(`description`),
  `is_active` = VALUES(`is_active`),
  `sort_order` = VALUES(`sort_order`);

-- ----------------------------------------------------------------------------
-- 8. Backfill ví cho toàn bộ employee hiện có
-- ----------------------------------------------------------------------------
INSERT INTO `wallets` (`employee_id`, `balance`)
SELECT e.`EmployeeID`, 0
FROM `employees` e
LEFT JOIN `wallets` w ON w.`employee_id` = e.`EmployeeID`
WHERE w.`employee_id` IS NULL;

-- ----------------------------------------------------------------------------
-- 9. Kiểm tra nhanh
-- ----------------------------------------------------------------------------
SELECT 'vip_packages' AS table_name, COUNT(*) AS total FROM `vip_packages`
UNION ALL
SELECT 'wallets', COUNT(*) FROM `wallets`
UNION ALL
SELECT 'payment_orders', COUNT(*) FROM `payment_orders`
UNION ALL
SELECT 'wallet_transactions', COUNT(*) FROM `wallet_transactions`
UNION ALL
SELECT 'vip_subscriptions', COUNT(*) FROM `vip_subscriptions`
UNION ALL
SELECT 'daily_post_usage', COUNT(*) FROM `daily_post_usage`;
