-- Gắn thông báo với dự án để chuông điều hướng tới trang chi tiết dự án.
-- Chạy một lần trên database home_24h:
--   docker exec -i real-estate-mysql sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD" home_24h' < database/notification_project.sql

ALTER TABLE `notifications`
  ADD COLUMN `project_id` INT NULL;

CREATE INDEX `idx_notifications_project_id` ON `notifications` (`project_id`);
