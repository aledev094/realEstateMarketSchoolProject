-- ====================================================================
-- LANDVISTA - CLEAN PRODUCTION SCHEMA (NO DROP TABLE, NO DEMO DATA)
-- Use this ONLY for initializing a brand-new production database.
-- For existing databases, run incremental migrations in migrations/.
-- ====================================================================

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET NAMES utf8mb4 */;

-- 1. IDENTITY (realestate_identity)
CREATE DATABASE IF NOT EXISTS `realestate_identity` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `realestate_identity`;

CREATE TABLE IF NOT EXISTS `accounts` (
  `id` VARCHAR(36) NOT NULL,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `phone_number` VARCHAR(15) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` VARCHAR(20) NOT NULL DEFAULT 'BUYER',
  `status` VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_acc_email` (`email`),
  INDEX `idx_acc_phone` (`phone_number`),
  INDEX `idx_acc_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `verification_tokens` (
  `id` VARCHAR(36) NOT NULL,
  `account_id` VARCHAR(36) NOT NULL,
  `token_code` VARCHAR(255) NOT NULL,
  `type` VARCHAR(30) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_vtoken_acc` (`account_id`),
  INDEX `idx_vtoken_code` (`token_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `refresh_tokens` (
  `id` VARCHAR(36) NOT NULL,
  `account_id` VARCHAR(36) NOT NULL,
  `token` VARCHAR(255) NOT NULL UNIQUE,
  `expires_at` DATETIME NOT NULL,
  `is_revoked` BOOLEAN NOT NULL DEFAULT FALSE,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_rtoken_acc` (`account_id`),
  INDEX `idx_rtoken_token` (`token`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. PROFILE (realestate_profile)
CREATE DATABASE IF NOT EXISTS `realestate_profile` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `realestate_profile`;

CREATE TABLE IF NOT EXISTS `profiles` (
  `id` VARCHAR(36) NOT NULL,
  `account_id` VARCHAR(36) NOT NULL UNIQUE,
  `full_name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150),
  `phone_number` VARCHAR(20),
  `avatar_url` VARCHAR(500),
  `date_of_birth` DATE,
  `bio` TEXT,
  `kyc_status` VARCHAR(20) DEFAULT 'UNVERIFIED',
  `account_tier` VARCHAR(20) DEFAULT 'FREE',
  `max_post_limit` INT DEFAULT 3,
  `post_duration_days` INT DEFAULT 15,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_profile_account` (`account_id`),
  INDEX `idx_profile_kyc` (`kyc_status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `seller_verifications` (
  `id` VARCHAR(36) NOT NULL,
  `profile_id` VARCHAR(36) NOT NULL,
  `id_card_front_url` VARCHAR(500) NOT NULL,
  `id_card_back_url` VARCHAR(500) NOT NULL,
  `id_card_number` VARCHAR(20) NOT NULL,
  `selfie_url` VARCHAR(500) NOT NULL,
  `status` VARCHAR(20) DEFAULT 'PENDING',
  `admin_feedback` TEXT,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_seller_verif_profile` (`profile_id`),
  INDEX `idx_seller_verif_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `saved_properties` (
  `id` VARCHAR(36) NOT NULL,
  `profile_id` VARCHAR(36) NOT NULL,
  `property_id` VARCHAR(36) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_saved_prop` (`profile_id`, `property_id`),
  INDEX `idx_saved_profile` (`profile_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `reviews` (
  `id` VARCHAR(36) NOT NULL,
  `reviewer_profile_id` VARCHAR(36) NOT NULL,
  `target_profile_id` VARCHAR(36) NOT NULL,
  `property_id` VARCHAR(36) NOT NULL,
  `rating` INT NOT NULL CHECK (`rating` BETWEEN 1 AND 5),
  `comment` TEXT,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_reviewer_target` (`reviewer_profile_id`, `target_profile_id`),
  INDEX `idx_review_target` (`target_profile_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `reports` (
  `id` VARCHAR(36) NOT NULL,
  `reporter_profile_id` VARCHAR(36) NOT NULL,
  `reported_entity_id` VARCHAR(36) NOT NULL,
  `report_type` VARCHAR(50) NOT NULL,
  `reason` TEXT NOT NULL,
  `status` VARCHAR(20) DEFAULT 'PENDING',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_reporter_reported` (`reporter_profile_id`, `reported_entity_id`),
  INDEX `idx_report_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. PROPERTY (realestate_property)
CREATE DATABASE IF NOT EXISTS `realestate_property` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `realestate_property`;

CREATE TABLE IF NOT EXISTS `properties` (
  `id` VARCHAR(36) NOT NULL,
  `profile_id` VARCHAR(36) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `property_type` VARCHAR(50) NOT NULL,
  `pricing_method` VARCHAR(20) NOT NULL DEFAULT 'TOTAL',
  `price` DECIMAL(18,2) NOT NULL,
  `price_type` VARCHAR(20) NOT NULL DEFAULT 'FIXED',
  `frontage_width` DOUBLE NOT NULL,
  `area` DOUBLE NOT NULL,
  `city` VARCHAR(100) NOT NULL,
  `district` VARCHAR(100) NOT NULL,
  `ward` VARCHAR(100) NOT NULL,
  `street` VARCHAR(255) NOT NULL,
  `description` TEXT,
  `bedrooms` INT DEFAULT 0,
  `bathrooms` INT DEFAULT 0,
  `direction` VARCHAR(20),
  `legal_status` VARCHAR(100) DEFAULT 'Sổ hồng riêng',
  `is_furnished` BOOLEAN DEFAULT FALSE,
  `latitude` DOUBLE,
  `longitude` DOUBLE,
  `status` VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE',
  `is_verified_by_admin` BOOLEAN DEFAULT FALSE,
  `moderation_reason` TEXT,
  `priority_until` DATETIME,
  `planning_warning` TINYINT(1) NOT NULL DEFAULT 0,
  `planning_note` VARCHAR(500),
  `matched_zone_id` VARCHAR(36),
  `expires_at` DATETIME,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_prop_search` (`city`, `district`, `property_type`, `price`, `status`),
  INDEX `idx_prop_status_created` (`status`, `created_at` DESC),
  INDEX `idx_prop_profile` (`profile_id`),
  FULLTEXT `idx_prop_title_desc` (`title`, `description`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `planning_zones` (
  `id` VARCHAR(36) NOT NULL,
  `zone_code` VARCHAR(50),
  `name` VARCHAR(255) NOT NULL,
  `zone_type` VARCHAR(50) NOT NULL DEFAULT 'GIAI_TOA_HA_TANG',
  `severity` VARCHAR(20) NOT NULL DEFAULT 'HIGH',
  `description` TEXT,
  `geojson_polygon` LONGTEXT NOT NULL,
  `active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_pzone_active` (`active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `property_images` (
  `id` VARCHAR(36) NOT NULL,
  `property_id` VARCHAR(36) NOT NULL,
  `image_url` VARCHAR(500) NOT NULL,
  `is_thumbnail` BOOLEAN NOT NULL DEFAULT FALSE,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_pimg_property` (`property_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `property_comments` (
  `id` VARCHAR(36) NOT NULL,
  `property_id` VARCHAR(36) NOT NULL,
  `profile_id` VARCHAR(36) NOT NULL,
  `content` TEXT NOT NULL,
  `rating` INT,
  `likes_count` INT DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_pcomment_prop` (`property_id`),
  INDEX `idx_pcomment_profile` (`profile_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `property_documents` (
  `id` VARCHAR(36) NOT NULL,
  `property_id` VARCHAR(36) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `document_url` VARCHAR(1000) NOT NULL,
  `content_type` VARCHAR(100) NOT NULL,
  `size` BIGINT NOT NULL,
  `position` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_pdoc_property` (`property_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. DEMAND (realestate_demand)
CREATE DATABASE IF NOT EXISTS `realestate_demand` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `realestate_demand`;

CREATE TABLE IF NOT EXISTS `demands` (
  `id` VARCHAR(36) NOT NULL,
  `profile_id` VARCHAR(36) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `description` TEXT,
  `purchase_purpose` VARCHAR(100),
  `purchase_timeframe` VARCHAR(100),
  `legal_requirement` VARCHAR(150),
  `min_frontage` DOUBLE,
  `road_access` VARCHAR(150),
  `location_note` TEXT,
  `priority_criteria` TEXT,
  `updated_at` DATETIME,
  `min_price` DECIMAL(18,2),
  `max_price` DECIMAL(18,2),
  `desired_property_type` VARCHAR(50),
  `desired_city` VARCHAR(100),
  `desired_district` VARCHAR(100),
  `desired_ward` VARCHAR(100),
  `min_area` DOUBLE,
  `max_area` DOUBLE,
  `desired_bedrooms` INT,
  `desired_bathrooms` INT,
  `status` VARCHAR(20) DEFAULT 'ACTIVE',
  `moderation_reason` TEXT,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expires_at` DATETIME,
  PRIMARY KEY (`id`),
  INDEX `idx_demand_profile` (`profile_id`),
  INDEX `idx_demand_status_expires` (`status`, `expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `demand_proposals` (
  `id` VARCHAR(36) NOT NULL,
  `demand_id` VARCHAR(36) NOT NULL,
  `seller_profile_id` VARCHAR(36) NOT NULL,
  `property_id` VARCHAR(36),
  `note` TEXT,
  `status` VARCHAR(20) DEFAULT 'PENDING',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_dprop_demand` (`demand_id`),
  INDEX `idx_dprop_seller` (`seller_profile_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `demand_saves` (
  `id` VARCHAR(36) NOT NULL,
  `account_id` VARCHAR(36) NOT NULL,
  `demand_id` VARCHAR(36) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_account_demand_save` (`account_id`, `demand_id`),
  INDEX `idx_dsave_account` (`account_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. BOOKING (realestate_booking)
CREATE DATABASE IF NOT EXISTS `realestate_booking` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `realestate_booking`;

CREATE TABLE IF NOT EXISTS `appointments` (
  `id` VARCHAR(36) NOT NULL,
  `property_id` VARCHAR(36),
  `demand_id` VARCHAR(36),
  `buyer_profile_id` VARCHAR(36) NOT NULL,
  `seller_profile_id` VARCHAR(36) NOT NULL,
  `client_request_id` VARCHAR(100),
  `appointment_time` DATETIME NOT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  `notes` TEXT,
  `meeting_location` VARCHAR(255),
  `meeting_link` VARCHAR(500),
  `result_feedback` TEXT,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_app_buyer_client_req` (`buyer_profile_id`, `client_request_id`),
  INDEX `idx_app_buyer` (`buyer_profile_id`),
  INDEX `idx_app_seller_time` (`seller_profile_id`, `appointment_time`),
  INDEX `idx_app_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `booking_notices` (
  `id` VARCHAR(36) NOT NULL,
  `account_id` VARCHAR(36) NOT NULL,
  `booking_id` VARCHAR(36) NOT NULL,
  `title` VARCHAR(255),
  `message` TEXT,
  `type` VARCHAR(40),
  `is_read` BOOLEAN NOT NULL DEFAULT FALSE,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_bnotice_acc_booking_type` (`account_id`, `booking_id`, `type`),
  INDEX `idx_booking_notice_account` (`account_id`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. PAYMENT (realestate_payment)
CREATE DATABASE IF NOT EXISTS `realestate_payment` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `realestate_payment`;

CREATE TABLE IF NOT EXISTS `wallets` (
  `id` VARCHAR(36) NOT NULL,
  `account_id` VARCHAR(36) NOT NULL,
  `balance` DECIMAL(18,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_wallet_account` (`account_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `vip_memberships` (
  `id` VARCHAR(36) NOT NULL,
  `account_id` VARCHAR(36) NOT NULL,
  `plan_code` VARCHAR(30) DEFAULT 'VIP',
  `started_at` DATETIME NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `priority_until` DATETIME,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_vip_account` (`account_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `transactions` (
  `id` VARCHAR(36) NOT NULL,
  `account_id` VARCHAR(36) NOT NULL,
  `amount` DECIMAL(18,2) NOT NULL,
  `payment_method` VARCHAR(50) NOT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  `transaction_reference` VARCHAR(100),
  `transaction_type` VARCHAR(50) NOT NULL,
  `plan_code` VARCHAR(30),
  `description` VARCHAR(255),
  `qr_payload` TEXT,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `completed_at` DATETIME,
  `expires_at` DATETIME,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_tx_reference` (`transaction_reference`),
  INDEX `idx_tx_account` (`account_id`),
  INDEX `idx_tx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. NOTIFICATION (realestate_notification)
CREATE DATABASE IF NOT EXISTS `realestate_notification` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `realestate_notification`;

CREATE TABLE IF NOT EXISTS `notifications` (
  `id` VARCHAR(36) NOT NULL,
  `account_id` VARCHAR(36) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `message` TEXT NOT NULL,
  `notification_type` VARCHAR(40) DEFAULT 'SYSTEM',
  `is_read` BOOLEAN NOT NULL DEFAULT FALSE,
  `related_id` VARCHAR(36),
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_notif_acc_read` (`account_id`, `is_read`, `created_at` DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
