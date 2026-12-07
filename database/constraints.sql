-- ============================================================================
-- RÀNG BUỘC DỮ LIỆU CHO DATABASE `home_24h`
-- ----------------------------------------------------------------------------
-- Mục đích:
--   * Bổ sung khóa ngoại (FOREIGN KEY) cho các quan hệ giữa bảng.
--   * Bổ sung UNIQUE cho tài khoản nhân viên.
--   * Bổ sung CHECK cho các trường có miền giá trị cố định.
--
-- Cách chạy (sau khi đã import home_24h.sql):
--   cd <thư mục gốc dự án>
--   docker exec -i real-estate-mysql \
--     sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD" home_24h' \
--     < database/constraints.sql
--
-- Lưu ý:
--   * Script có dọn các tham chiếu mồ côi trước khi thêm FK.
--   * Nên backup database trước khi chạy trên môi trường có dữ liệu thật.
--   * Script có thể chạy lại nhiều lần (kiểm tra index/FK/CHECK đã tồn tại).
-- ============================================================================

SET NAMES utf8mb4;

-- ----------------------------------------------------------------------------
-- 1. Cho phép `project.investor` nhận NULL
--    Dữ liệu cũ dùng giá trị 0 cho "chưa xác định chủ đầu tư".
--    Backend vẫn yêu cầu investor khi tạo/sửa dự án (validate ở service).
-- ----------------------------------------------------------------------------
ALTER TABLE `project`
  MODIFY COLUMN `investor` INT NULL COMMENT 'Chủ đầu tư.';

-- ----------------------------------------------------------------------------
-- 2. Dọn tham chiếu mồ côi
-- ----------------------------------------------------------------------------

-- 2.1. Tin BĐS trỏ tới customer không tồn tại (dữ liệu legacy).
UPDATE `realestate` r
LEFT JOIN `customers` c ON r.`customer_id` = c.`id`
SET r.`customer_id` = NULL
WHERE r.`customer_id` IS NOT NULL
  AND c.`id` IS NULL;

-- 2.2. Tin BĐS trỏ tới nhân viên không tồn tại.
UPDATE `realestate` r
LEFT JOIN `employees` e ON r.`create_by` = e.`EmployeeID`
SET r.`create_by` = NULL
WHERE r.`create_by` IS NOT NULL
  AND e.`EmployeeID` IS NULL;

UPDATE `realestate` r
LEFT JOIN `employees` e ON r.`update_by` = e.`EmployeeID`
SET r.`update_by` = NULL
WHERE r.`update_by` IS NOT NULL
  AND e.`EmployeeID` IS NULL;

-- 2.3. Dự án trỏ tới chủ đầu tư / nhà thầu không tồn tại.
UPDATE `project` p
LEFT JOIN `investor` i ON p.`investor` = i.`id`
SET p.`investor` = NULL
WHERE p.`investor` IS NOT NULL
  AND i.`id` IS NULL;

UPDATE `project` p
LEFT JOIN `construction_contractor` c
  ON p.`construction_contractor` = c.`id`
SET p.`construction_contractor` = NULL
WHERE p.`construction_contractor` IS NOT NULL
  AND c.`id` IS NULL;

-- 2.4. Chuẩn hóa mã nhu cầu legacy: 1 (không còn dùng) -> 3 (Cho thuê).
UPDATE `realestate`
SET `request` = 3
WHERE `request` = 1;

-- ----------------------------------------------------------------------------
-- 3. Chuẩn hóa kiểu cột để khớp khóa chính được tham chiếu
--    (bảng cha dùng INT UNSIGNED nên bảng con cũng phải UNSIGNED).
-- ----------------------------------------------------------------------------
ALTER TABLE `realestate`
  MODIFY COLUMN `province_id` INT UNSIGNED NULL,
  MODIFY COLUMN `district_id` INT UNSIGNED NULL,
  MODIFY COLUMN `wards_id` INT UNSIGNED NULL,
  MODIFY COLUMN `street_id` INT UNSIGNED NULL,
  MODIFY COLUMN `project_id` INT UNSIGNED NULL;

ALTER TABLE `project`
  MODIFY COLUMN `_ward_id` INT UNSIGNED NULL,
  MODIFY COLUMN `_street_id` INT UNSIGNED NULL;

ALTER TABLE `master_layout`
  MODIFY COLUMN `project_id` INT UNSIGNED NOT NULL;

-- ----------------------------------------------------------------------------
-- 4. Procedure hỗ trợ thêm index / FK / CHECK nếu chưa tồn tại
-- ----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS `add_index_if_missing`;
DROP PROCEDURE IF EXISTS `add_fk_if_missing`;
DROP PROCEDURE IF EXISTS `add_check_if_missing`;

DELIMITER //

CREATE PROCEDURE `add_index_if_missing`(
  IN p_table VARCHAR(64),
  IN p_index VARCHAR(64),
  IN p_columns VARCHAR(255),
  IN p_unique TINYINT
)
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = p_table
      AND INDEX_NAME = p_index
  ) THEN
    IF p_unique = 1 THEN
      SET @ddl = CONCAT(
        'ALTER TABLE `', p_table, '` ADD UNIQUE KEY `',
        p_index, '` (', p_columns, ')'
      );
    ELSE
      SET @ddl = CONCAT(
        'ALTER TABLE `', p_table, '` ADD KEY `',
        p_index, '` (', p_columns, ')'
      );
    END IF;

    PREPARE stmt FROM @ddl;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  END IF;
END//

CREATE PROCEDURE `add_fk_if_missing`(
  IN p_table VARCHAR(64),
  IN p_constraint VARCHAR(64),
  IN p_columns VARCHAR(255),
  IN p_ref_table VARCHAR(64),
  IN p_ref_columns VARCHAR(255),
  IN p_on_delete VARCHAR(20)
)
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.TABLE_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE()
      AND TABLE_NAME = p_table
      AND CONSTRAINT_NAME = p_constraint
      AND CONSTRAINT_TYPE = 'FOREIGN KEY'
  ) THEN
    SET @ddl = CONCAT(
      'ALTER TABLE `', p_table, '` ADD CONSTRAINT `', p_constraint,
      '` FOREIGN KEY (', p_columns, ') REFERENCES `', p_ref_table,
      '` (', p_ref_columns, ') ON DELETE ', p_on_delete,
      ' ON UPDATE RESTRICT'
    );

    PREPARE stmt FROM @ddl;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  END IF;
END//

CREATE PROCEDURE `add_check_if_missing`(
  IN p_table VARCHAR(64),
  IN p_constraint VARCHAR(64),
  IN p_expression VARCHAR(1000)
)
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.TABLE_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE()
      AND TABLE_NAME = p_table
      AND CONSTRAINT_NAME = p_constraint
      AND CONSTRAINT_TYPE = 'CHECK'
  ) THEN
    SET @ddl = CONCAT(
      'ALTER TABLE `', p_table, '` ADD CONSTRAINT `', p_constraint,
      '` CHECK (', p_expression, ')'
    );

    PREPARE stmt FROM @ddl;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  END IF;
END//

DELIMITER ;

-- ----------------------------------------------------------------------------
-- 5. Index cho các cột khóa ngoại
-- ----------------------------------------------------------------------------
CALL `add_index_if_missing`('realestate', 'idx_realestate_province', '`province_id`', 0);
CALL `add_index_if_missing`('realestate', 'idx_realestate_district', '`district_id`', 0);
CALL `add_index_if_missing`('realestate', 'idx_realestate_ward', '`wards_id`', 0);
CALL `add_index_if_missing`('realestate', 'idx_realestate_street', '`street_id`', 0);
CALL `add_index_if_missing`('realestate', 'idx_realestate_project', '`project_id`', 0);
CALL `add_index_if_missing`('realestate', 'idx_realestate_customer', '`customer_id`', 0);
CALL `add_index_if_missing`('realestate', 'idx_realestate_create_by', '`create_by`', 0);
CALL `add_index_if_missing`('realestate', 'idx_realestate_update_by', '`update_by`', 0);

CALL `add_index_if_missing`('ward', 'idx_ward_district', '`_district_id`', 0);
CALL `add_index_if_missing`('street', 'idx_street_district', '`_district_id`', 0);

CALL `add_index_if_missing`('project', 'idx_project_ward', '`_ward_id`', 0);
CALL `add_index_if_missing`('project', 'idx_project_street', '`_street_id`', 0);
CALL `add_index_if_missing`('project', 'idx_project_investor', '`investor`', 0);
CALL `add_index_if_missing`('project', 'idx_project_contractor', '`construction_contractor`', 0);
CALL `add_index_if_missing`('project', 'idx_project_design_unit', '`design unit`', 0);

CALL `add_index_if_missing`('master_layout', 'idx_master_layout_project', '`project_id`', 0);

-- Unique cho tài khoản nhân viên
CALL `add_index_if_missing`('employees', 'uq_employees_username', '`Username`', 1);
CALL `add_index_if_missing`('employees', 'uq_employees_email', '`Email`', 1);

-- ----------------------------------------------------------------------------
-- 6. Khóa ngoại (FOREIGN KEY)
--    ON DELETE:
--      * SET NULL  : giữ bản ghi con, xóa tham chiếu khi bản ghi cha bị xóa.
--      * RESTRICT  : chặn xóa bản ghi cha nếu còn bản ghi con.
-- ----------------------------------------------------------------------------

-- 6.1. Tin bất động sản
CALL `add_fk_if_missing`('realestate', 'fk_realestate_province', '`province_id`', 'province', '`id`', 'SET NULL');
CALL `add_fk_if_missing`('realestate', 'fk_realestate_district', '`district_id`', 'district', '`id`', 'SET NULL');
CALL `add_fk_if_missing`('realestate', 'fk_realestate_ward', '`wards_id`', 'ward', '`id`', 'SET NULL');
CALL `add_fk_if_missing`('realestate', 'fk_realestate_street', '`street_id`', 'street', '`id`', 'SET NULL');
CALL `add_fk_if_missing`('realestate', 'fk_realestate_project', '`project_id`', 'project', '`id`', 'SET NULL');
CALL `add_fk_if_missing`('realestate', 'fk_realestate_customer', '`customer_id`', 'customers', '`id`', 'SET NULL');
CALL `add_fk_if_missing`('realestate', 'fk_realestate_create_by', '`create_by`', 'employees', '`EmployeeID`', 'SET NULL');
CALL `add_fk_if_missing`('realestate', 'fk_realestate_update_by', '`update_by`', 'employees', '`EmployeeID`', 'SET NULL');

-- 6.2. Danh mục địa chỉ
CALL `add_fk_if_missing`('district', 'fk_district_province', '`_province_id`', 'province', '`id`', 'RESTRICT');
CALL `add_fk_if_missing`('ward', 'fk_ward_district', '`_district_id`', 'district', '`id`', 'RESTRICT');
CALL `add_fk_if_missing`('street', 'fk_street_district', '`_district_id`', 'district', '`id`', 'RESTRICT');

-- 6.3. Dự án (province/district có thể đã có FK từ trước)
CALL `add_fk_if_missing`('project', 'project_province_FK', '`_province_id`', 'province', '`id`', 'RESTRICT');
CALL `add_fk_if_missing`('project', 'project_district_FK', '`_district_id`', 'district', '`id`', 'RESTRICT');
CALL `add_fk_if_missing`('project', 'fk_project_ward', '`_ward_id`', 'ward', '`id`', 'SET NULL');
CALL `add_fk_if_missing`('project', 'fk_project_street', '`_street_id`', 'street', '`id`', 'SET NULL');
CALL `add_fk_if_missing`('project', 'fk_project_investor', '`investor`', 'investor', '`id`', 'SET NULL');
CALL `add_fk_if_missing`('project', 'fk_project_contractor', '`construction_contractor`', 'construction_contractor', '`id`', 'SET NULL');
CALL `add_fk_if_missing`('project', 'fk_project_design_unit', '`design unit`', 'design unit', '`id`', 'SET NULL');

-- 6.4. Mặt bằng thuộc dự án
CALL `add_fk_if_missing`('master_layout', 'fk_master_layout_project', '`project_id`', 'project', '`id`', 'RESTRICT');

-- ----------------------------------------------------------------------------
-- 7. CHECK constraint cho miền giá trị nghiệp vụ
-- ----------------------------------------------------------------------------
CALL `add_check_if_missing`(
  'realestate',
  'chk_realestate_type',
  '`type` IS NULL OR `type` BETWEEN 0 AND 5'
);

CALL `add_check_if_missing`(
  'realestate',
  'chk_realestate_request',
  '`request` IS NULL OR `request` IN (0, 2, 3, 4)'
);

CALL `add_check_if_missing`(
  'realestate',
  'chk_realestate_approval_status',
  '`approval_status` IN (''PENDING'', ''APPROVED'', ''REJECTED'')'
);

CALL `add_check_if_missing`(
  'realestate',
  'chk_realestate_is_deleted',
  '`is_deleted` IN (0, 1)'
);

CALL `add_check_if_missing`(
  'realestate',
  'chk_realestate_price',
  '(`price` IS NULL OR `price` >= 0)
   AND (`price_min` IS NULL OR `price_min` >= 0)
   AND (`price_rent` IS NULL OR `price_rent` >= 0)'
);

CALL `add_check_if_missing`(
  'realestate',
  'chk_realestate_acreage',
  '(`acreage` IS NULL OR `acreage` >= 0)
   AND (`wall_area` IS NULL OR `wall_area` >= 0)'
);

CALL `add_check_if_missing`(
  'realestate',
  'chk_realestate_coordinates',
  '(`_lat` IS NULL OR `_lat` BETWEEN -90 AND 90)
   AND (`_lng` IS NULL OR `_lng` BETWEEN -180 AND 180)'
);

CALL `add_check_if_missing`(
  'project',
  'chk_project_num_apartment',
  '`num_apartment` >= 0'
);

-- ----------------------------------------------------------------------------
-- 8. Dọn procedure tạm
-- ----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS `add_index_if_missing`;
DROP PROCEDURE IF EXISTS `add_fk_if_missing`;
DROP PROCEDURE IF EXISTS `add_check_if_missing`;

-- ----------------------------------------------------------------------------
-- 9. Kiểm tra kết quả
-- ----------------------------------------------------------------------------
SELECT
  TABLE_NAME,
  CONSTRAINT_NAME,
  COLUMN_NAME,
  REFERENCED_TABLE_NAME,
  REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE()
  AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME, CONSTRAINT_NAME;

SELECT
  tc.TABLE_NAME,
  cc.CONSTRAINT_NAME,
  cc.CHECK_CLAUSE
FROM information_schema.CHECK_CONSTRAINTS cc
JOIN information_schema.TABLE_CONSTRAINTS tc
  ON tc.CONSTRAINT_SCHEMA = cc.CONSTRAINT_SCHEMA
 AND tc.CONSTRAINT_NAME = cc.CONSTRAINT_NAME
WHERE cc.CONSTRAINT_SCHEMA = DATABASE()
ORDER BY tc.TABLE_NAME, cc.CONSTRAINT_NAME;
