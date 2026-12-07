-- Bổ sung chủ sở hữu và trạng thái duyệt cho dự án.
-- Chạy một lần trên database home_24h:
--   docker exec -i real-estate-mysql sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD" home_24h' < database/project_approval.sql

ALTER TABLE `project`
  ADD COLUMN `created_by` INT NULL,
  ADD COLUMN `updated_at` DATETIME NULL,
  ADD COLUMN `approval_status` VARCHAR(20) NOT NULL DEFAULT 'APPROVED',
  ADD COLUMN `approval_note` VARCHAR(1000) NULL;

CREATE INDEX `idx_project_created_by` ON `project` (`created_by`);
CREATE INDEX `idx_project_approval_status` ON `project` (`approval_status`);
