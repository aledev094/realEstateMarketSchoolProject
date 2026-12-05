-- Idempotent migration for planning_zones and Property planning columns.
-- Step 1: Create planning_zones table if missing.
-- Step 2: Add planning columns as nullable/defaulted, backfill existing rows, then enforce NOT NULL on planning_warning.

CREATE TABLE IF NOT EXISTS `realestate_property`.`planning_zones` (
  `id` VARCHAR(36) NOT NULL,
  `zone_code` VARCHAR(50) NULL,
  `name` VARCHAR(255) NOT NULL,
  `zone_type` VARCHAR(50) NOT NULL DEFAULT 'GIAI_TOA_HA_TANG',
  `severity` VARCHAR(20) NOT NULL DEFAULT 'HIGH',
  `description` TEXT NULL,
  `geojson_polygon` LONGTEXT NOT NULL,
  `active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_pzone_active` (`active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @sql := (
  SELECT IF(
    EXISTS(SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA='realestate_property' AND TABLE_NAME='properties' AND COLUMN_NAME='planning_warning'),
    'SELECT 1',
    'ALTER TABLE realestate_property.properties ADD COLUMN planning_warning TINYINT(1) NULL DEFAULT 0'
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

UPDATE realestate_property.properties SET planning_warning = 0 WHERE planning_warning IS NULL;

ALTER TABLE realestate_property.properties
  MODIFY COLUMN planning_warning TINYINT(1) NOT NULL DEFAULT 0;

SET @sql := (
  SELECT IF(
    EXISTS(SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA='realestate_property' AND TABLE_NAME='properties' AND COLUMN_NAME='planning_note'),
    'SELECT 1',
    'ALTER TABLE realestate_property.properties ADD COLUMN planning_note VARCHAR(500) NULL'
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql := (
  SELECT IF(
    EXISTS(SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA='realestate_property' AND TABLE_NAME='properties' AND COLUMN_NAME='matched_zone_id'),
    'SELECT 1',
    'ALTER TABLE realestate_property.properties ADD COLUMN matched_zone_id VARCHAR(36) NULL'
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
