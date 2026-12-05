-- Idempotent migration for older databases (safe to re-run even if columns already exist).
-- Back up all LandVista schemas before applying.

SET @sql := (
  SELECT IF(
    EXISTS(SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA='realestate_property' AND TABLE_NAME='properties' AND COLUMN_NAME='expires_at'),
    'SELECT 1',
    'ALTER TABLE realestate_property.properties ADD COLUMN expires_at DATETIME NULL'
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql := (
  SELECT IF(
    EXISTS(SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA='realestate_property' AND TABLE_NAME='properties' AND COLUMN_NAME='priority_until'),
    'SELECT 1',
    'ALTER TABLE realestate_property.properties ADD COLUMN priority_until DATETIME NULL'
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql := (
  SELECT IF(
    EXISTS(SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA='realestate_notification' AND TABLE_NAME='notifications' AND COLUMN_NAME='notification_type'),
    'SELECT 1',
    'ALTER TABLE realestate_notification.notifications ADD COLUMN notification_type VARCHAR(40) NULL DEFAULT ''SYSTEM'''
  )
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
