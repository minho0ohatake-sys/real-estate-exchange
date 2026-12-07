-- Bổ sung thông tin phản hồi VNPay vào đơn nạp tiền.
-- Chạy một lần trên database home_24h:
--   docker exec -i real-estate-mysql sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD" home_24h' < database/vnpay.sql

ALTER TABLE `payment_orders`
  ADD COLUMN `provider_response_code` VARCHAR(10) NULL,
  ADD COLUMN `bank_code` VARCHAR(20) NULL,
  ADD COLUMN `updated_at` DATETIME NULL;
