-- TiDB Cloud không hỗ trợ collation utf8mb4_0900_ai_ci của MySQL 8.
-- Dùng utf8mb4_unicode_ci: không phân biệt hoa/thường và dấu với a/á/e/é...
-- Lưu ý: đ/Đ có thể không được coi là d/D trên TiDB.
ALTER TABLE `realestate` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE `project` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE `province` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE `district` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE `ward` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE `street` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
