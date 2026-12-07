-- Mở rộng cột ảnh đại diện để lưu đường dẫn upload dài hơn.
-- Chạy một lần trên database home_24h:
--   docker exec -i real-estate-mysql sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD" home_24h' < database/profile.sql

ALTER TABLE `employees`
  MODIFY COLUMN `Photo` VARCHAR(500) NULL;
