-- ====================================================================
-- LANDVISTA - LOCAL CLASSROOM DATABASE SCHEMA AND CLEAN START
-- Optimized for High Score J2EE Microservices Architecture
-- ====================================================================

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET NAMES utf8mb4 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;

-- ====================================================================
-- 1. SERVICE: IDENTITY (realestate_identity) - Port 8081
-- ====================================================================
CREATE DATABASE IF NOT EXISTS `realestate_identity` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `realestate_identity`;

DROP TABLE IF EXISTS `refresh_tokens`;
DROP TABLE IF EXISTS `verification_tokens`;
DROP TABLE IF EXISTS `accounts`;

CREATE TABLE `accounts` (
  `id` VARCHAR(36) NOT NULL,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `phone_number` VARCHAR(15) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` VARCHAR(20) NOT NULL DEFAULT 'BUYER', -- 'BUYER', 'SELLER', 'ADMIN'
  `status` VARCHAR(20) NOT NULL DEFAULT 'ACTIVE', -- 'UNVERIFIED', 'ACTIVE', 'LOCKED'
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_acc_email` (`email`),
  INDEX `idx_acc_phone` (`phone_number`),
  INDEX `idx_acc_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `verification_tokens` (
  `id` VARCHAR(36) NOT NULL,
  `account_id` VARCHAR(36) NOT NULL,
  `token_code` VARCHAR(255) NOT NULL,
  `type` VARCHAR(30) NOT NULL, -- 'VERIFY_EMAIL', 'RESET_PASSWORD'
  `expires_at` DATETIME NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_vtoken_acc` (`account_id`),
  INDEX `idx_vtoken_code` (`token_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `refresh_tokens` (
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

-- Mật khẩu mặc định: 123456 (BCrypt hash)
INSERT INTO `accounts` (`id`, `email`, `phone_number`, `password_hash`, `role`, `status`) VALUES
('acc-admin-01', 'admin@landvista.com', '0901000001', '$2a$10$H9Q9yhNq5sZDLax0PY23pumEBaWjppf0bpxRiW4DU2giB8tQIlpSy', 'ADMIN', 'ACTIVE'),
('acc-seller-01', 'minhanh.nguyen@gmail.com', '0905123456', '$2a$10$H9Q9yhNq5sZDLax0PY23pumEBaWjppf0bpxRiW4DU2giB8tQIlpSy', 'SELLER', 'ACTIVE'),
('acc-seller-02', 'tranthib@gmail.com', '0903000003', '$2a$10$H9Q9yhNq5sZDLax0PY23pumEBaWjppf0bpxRiW4DU2giB8tQIlpSy', 'BUYER', 'ACTIVE'),
('acc-buyer-01', 'lequanc@gmail.com', '0904000004', '$2a$10$H9Q9yhNq5sZDLax0PY23pumEBaWjppf0bpxRiW4DU2giB8tQIlpSy', 'BUYER', 'ACTIVE');


-- ====================================================================
-- 2. SERVICE: PROFILE (realestate_profile) - Port 8082
-- ====================================================================
CREATE DATABASE IF NOT EXISTS `realestate_profile` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `realestate_profile`;

DROP TABLE IF EXISTS `reports`;
DROP TABLE IF EXISTS `reviews`;
DROP TABLE IF EXISTS `saved_properties`;
DROP TABLE IF EXISTS `seller_verifications`;
DROP TABLE IF EXISTS `profiles`;

CREATE TABLE `profiles` (
  `id` VARCHAR(36) NOT NULL,
  `account_id` VARCHAR(36) NOT NULL UNIQUE,
  `full_name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150),
  `phone_number` VARCHAR(20),
  `avatar_url` VARCHAR(500),
  `date_of_birth` DATE,
  `bio` TEXT,
  `kyc_status` VARCHAR(20) DEFAULT 'UNVERIFIED', -- 'UNVERIFIED', 'PENDING', 'VERIFIED', 'REJECTED'
  `account_tier` VARCHAR(20) DEFAULT 'FREE', -- 'FREE', 'VIP_PRO', 'ENTERPRISE'
  `max_post_limit` INT DEFAULT 5,
  `post_duration_days` INT DEFAULT 30,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_profile_account` (`account_id`),
  INDEX `idx_profile_kyc` (`kyc_status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `seller_verifications` (
  `id` VARCHAR(36) NOT NULL,
  `profile_id` VARCHAR(36) NOT NULL,
  `id_card_front_url` VARCHAR(500) NOT NULL,
  `id_card_back_url` VARCHAR(500) NOT NULL,
  `id_card_number` VARCHAR(20) NOT NULL,
  `selfie_url` VARCHAR(500) NOT NULL,
  `status` VARCHAR(20) DEFAULT 'PENDING', -- 'PENDING', 'APPROVED', 'REJECTED'
  `admin_feedback` TEXT,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_seller_verif_profile` (`profile_id`),
  INDEX `idx_seller_verif_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `saved_properties` (
  `id` VARCHAR(36) NOT NULL,
  `profile_id` VARCHAR(36) NOT NULL,
  `property_id` VARCHAR(36) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_saved_prop` (`profile_id`, `property_id`),
  INDEX `idx_saved_profile` (`profile_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `reviews` (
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

CREATE TABLE `reports` (
  `id` VARCHAR(36) NOT NULL,
  `reporter_profile_id` VARCHAR(36) NOT NULL,
  `reported_entity_id` VARCHAR(36) NOT NULL,
  `report_type` VARCHAR(50) NOT NULL, -- 'PROPERTY', 'USER'
  `reason` TEXT NOT NULL,
  `status` VARCHAR(20) DEFAULT 'PENDING', -- 'PENDING', 'RESOLVED', 'DISMISSED'
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_reporter_reported` (`reporter_profile_id`, `reported_entity_id`),
  INDEX `idx_report_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `profiles` (`id`, `account_id`, `full_name`, `email`, `phone_number`, `avatar_url`, `kyc_status`, `account_tier`, `max_post_limit`) VALUES
('prof-admin-01', 'acc-admin-01', 'Quản Trị Viên Hệ Thống', 'admin@landvista.com', '0901000001', 'pictures/profile/user-avatar.png', 'VERIFIED', 'FREE', 999),
('prof-seller-01', 'acc-seller-01', 'Nguyễn Thị Minh Anh (Chủ đất Đà Nẵng)', 'minhanh.nguyen@gmail.com', '0905123456', 'pictures/profile/user-avatar.png', 'VERIFIED', 'FREE', 3),
('prof-seller-02', 'acc-seller-02', 'Trần Thị Bình', 'tranthib@gmail.com', '0903000003', 'pictures/profile/user-avatar.png', 'UNVERIFIED', 'FREE', 3),
('prof-buyer-01', 'acc-buyer-01', 'Lê Quan Cường (Nhà Đầu Tư)', 'lequanc@gmail.com', '0904000004', 'pictures/profile/user-avatar.png', 'UNVERIFIED', 'FREE', 3);




-- ====================================================================
-- 3. SERVICE: PROPERTY (realestate_property) - Port 8083
-- ====================================================================
CREATE DATABASE IF NOT EXISTS `realestate_property` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `realestate_property`;

DROP TABLE IF EXISTS `property_documents`;
DROP TABLE IF EXISTS `property_comments`;
DROP TABLE IF EXISTS `property_images`;
DROP TABLE IF EXISTS `properties`;

CREATE TABLE `properties` (
  `id` VARCHAR(36) NOT NULL,
  `profile_id` VARCHAR(36) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `property_type` VARCHAR(50) NOT NULL, -- 'ĐẤT THỔ CƯ', 'NHÀ PHỐ', 'ĐẤT + NHÀ', 'BIỆT THỰ'
  `pricing_method` VARCHAR(20) NOT NULL DEFAULT 'TOTAL', -- 'TOTAL', 'PER_SQM'
  `price` DECIMAL(18,2) NOT NULL,
  `price_type` VARCHAR(20) NOT NULL DEFAULT 'FIXED', -- 'FIXED', 'NEGOTIABLE'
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
  `status` VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE', -- 'PENDING', 'AVAILABLE', 'SOLD', 'HIDDEN', 'REJECTED', 'REMOVED'
  `is_verified_by_admin` BOOLEAN DEFAULT FALSE,
  `moderation_reason` TEXT,
  `priority_until` DATETIME,
  `expires_at` DATETIME,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_prop_search` (`city`, `district`, `property_type`, `price`, `status`),
  INDEX `idx_prop_status_created` (`status`, `created_at` DESC),
  INDEX `idx_prop_profile` (`profile_id`),
  FULLTEXT `idx_prop_title_desc` (`title`, `description`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `property_images` (
  `id` VARCHAR(36) NOT NULL,
  `property_id` VARCHAR(36) NOT NULL,
  `image_url` VARCHAR(500) NOT NULL,
  `is_thumbnail` BOOLEAN NOT NULL DEFAULT FALSE,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_pimg_property` (`property_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `property_comments` (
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




-- ====================================================================
-- 4. SERVICE: DEMAND (realestate_demand) - Port 8084
-- ====================================================================
CREATE DATABASE IF NOT EXISTS `realestate_demand` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `realestate_demand`;

DROP TABLE IF EXISTS `demand_saves`;
DROP TABLE IF EXISTS `demand_proposals`;
DROP TABLE IF EXISTS `demands`;

CREATE TABLE `demands` (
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
  `status` VARCHAR(20) DEFAULT 'ACTIVE', -- 'ACTIVE', 'MATCHED', 'CLOSED', 'HIDDEN', 'REJECTED', 'REMOVED'
  `moderation_reason` TEXT,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expires_at` DATETIME, -- Tự động đóng bài đăng sau thời gian này (Cronjob)
  PRIMARY KEY (`id`),
  INDEX `idx_demand_profile` (`profile_id`),
  INDEX `idx_demand_status_expires` (`status`, `expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `demand_proposals` (
  `id` VARCHAR(36) NOT NULL,
  `demand_id` VARCHAR(36) NOT NULL,
  `seller_profile_id` VARCHAR(36) NOT NULL,
  `property_id` VARCHAR(36),
  `note` TEXT,
  `status` VARCHAR(20) DEFAULT 'PENDING', -- 'PENDING', 'ACCEPTED', 'REJECTED'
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




-- ====================================================================
-- 5. SERVICE: BOOKING (realestate_booking) - Port 8085
-- ====================================================================
CREATE DATABASE IF NOT EXISTS `realestate_booking` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `realestate_booking`;

DROP TABLE IF EXISTS `booking_notices`;
DROP TABLE IF EXISTS `appointments`;

CREATE TABLE `appointments` (
  `id` VARCHAR(36) NOT NULL,
  `property_id` VARCHAR(36),
  `demand_id` VARCHAR(36),
  `buyer_profile_id` VARCHAR(36) NOT NULL,
  `seller_profile_id` VARCHAR(36) NOT NULL,
  `client_request_id` VARCHAR(100),
  `appointment_time` DATETIME NOT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- 'PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED'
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

CREATE TABLE `booking_notices` (
  `id` VARCHAR(36) NOT NULL,
  `account_id` VARCHAR(36) NOT NULL,
  `booking_id` VARCHAR(36),
  `title` VARCHAR(255) NOT NULL,
  `message` TEXT NOT NULL,
  `is_read` BOOLEAN NOT NULL DEFAULT FALSE,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_bnotice_acc` (`account_id`, `is_read`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



-- ====================================================================
-- 6. SERVICE: PAYMENT (realestate_payment) - Port 8086
-- ====================================================================
CREATE DATABASE IF NOT EXISTS `realestate_payment` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `realestate_payment`;

DROP TABLE IF EXISTS `transactions`;
DROP TABLE IF EXISTS `vip_memberships`;
DROP TABLE IF EXISTS `wallets`;

CREATE TABLE `wallets` (
  `id` VARCHAR(36) NOT NULL,
  `account_id` VARCHAR(36) NOT NULL,
  `balance` DECIMAL(18,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_wallet_account` (`account_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `vip_memberships` (
  `id` VARCHAR(36) NOT NULL,
  `account_id` VARCHAR(36) NOT NULL,
  `plan_code` VARCHAR(30) DEFAULT 'VIP',
  `started_at` DATETIME NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `priority_until` DATETIME,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_vip_account` (`account_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `transactions` (
  `id` VARCHAR(36) NOT NULL,
  `account_id` VARCHAR(36) NOT NULL,
  `amount` DECIMAL(18,2) NOT NULL,
  `payment_method` VARCHAR(50) NOT NULL, -- 'DEMO_QR', 'WALLET', 'VNPAY', 'MOMO'
  `status` VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- 'PENDING', 'SUCCESS', 'FAILED'
  `transaction_reference` VARCHAR(100),
  `transaction_type` VARCHAR(50) NOT NULL, -- 'DEPOSIT', 'POST_FEE', 'VIP_UPGRADE'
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





-- ====================================================================
-- 7. SERVICE: NOTIFICATION (realestate_notification) - Port 8087
-- ====================================================================
CREATE DATABASE IF NOT EXISTS `realestate_notification` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `realestate_notification`;

DROP TABLE IF EXISTS `notifications`;

CREATE TABLE `notifications` (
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


/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;

-- CLEAN DEMO SEED (same as demo/demo-data.sql; local fresh-volume initialization only).
-- LandVista CLEAN LOCAL DEMO. No payments, VIP, interactions or pending KYC. Run via guarded reset.
SET NAMES utf8mb4;
SET SESSION sql_mode = CONCAT_WS(',', @@SESSION.sql_mode, 'NO_BACKSLASH_ESCAPES');
USE realestate_property;
START TRANSACTION;
SET @demo_hash = (SELECT password_hash FROM realestate_identity.accounts WHERE id='acc-admin-01');
DELETE FROM realestate_booking.booking_notices;
DELETE FROM realestate_booking.appointments;
DELETE FROM realestate_demand.demand_saves;
DELETE FROM realestate_demand.demand_proposals;
DELETE FROM realestate_demand.demands;
DELETE FROM realestate_profile.saved_properties;
DELETE FROM realestate_profile.reviews;
DELETE FROM realestate_profile.reports;
DELETE FROM realestate_property.property_documents;
DELETE FROM realestate_property.property_comments;
DELETE FROM realestate_property.property_images;
DELETE FROM realestate_property.properties;
DELETE FROM realestate_notification.notifications;
DELETE FROM realestate_payment.transactions;
DELETE FROM realestate_payment.vip_memberships;
DELETE FROM realestate_payment.wallets;
DELETE FROM realestate_profile.seller_verifications;
DELETE FROM realestate_identity.refresh_tokens;
DELETE FROM realestate_identity.verification_tokens;
UPDATE realestate_identity.accounts SET role='ADMIN', status='ACTIVE' WHERE id='acc-admin-01';
UPDATE realestate_profile.profiles SET full_name='Quản Trị Viên Hệ Thống', avatar_url='pictures/profile/demo-admin.png', kyc_status='VERIFIED', account_tier='FREE', max_post_limit=999, post_duration_days=15, bio=NULL, date_of_birth=NULL WHERE id='prof-admin-01';
UPDATE realestate_identity.accounts SET role='SELLER', status='ACTIVE' WHERE id='acc-seller-01';
UPDATE realestate_profile.profiles SET full_name='Nguyễn Thị Minh Anh (Chủ đất Đà Nẵng)', avatar_url='pictures/profile/demo-minh-anh.png', kyc_status='VERIFIED', account_tier='FREE', max_post_limit=3, post_duration_days=15, bio=NULL, date_of_birth=NULL WHERE id='prof-seller-01';
UPDATE realestate_identity.accounts SET role='BUYER', status='ACTIVE' WHERE id='acc-seller-02';
UPDATE realestate_profile.profiles SET full_name='Trần Thị Bình', avatar_url='pictures/profile/demo-thi-binh.png', kyc_status='UNVERIFIED', account_tier='FREE', max_post_limit=3, post_duration_days=15, bio=NULL, date_of_birth=NULL WHERE id='prof-seller-02';
UPDATE realestate_identity.accounts SET role='BUYER', status='ACTIVE' WHERE id='acc-buyer-01';
UPDATE realestate_profile.profiles SET full_name='Lê Quan Cường (Nhà Đầu Tư)', avatar_url='pictures/profile/demo-quan-cuong.png', kyc_status='UNVERIFIED', account_tier='FREE', max_post_limit=3, post_duration_days=15, bio=NULL, date_of_birth=NULL WHERE id='prof-buyer-01';
INSERT INTO realestate_identity.accounts (id,email,phone_number,password_hash,role,status) VALUES ('acc-seller-03','seller03@example.test','0908800103',@demo_hash,'SELLER','ACTIVE') ON DUPLICATE KEY UPDATE email=VALUES(email),phone_number=VALUES(phone_number),role=VALUES(role),status=VALUES(status),password_hash=VALUES(password_hash);
INSERT INTO realestate_profile.profiles (id,account_id,full_name,email,phone_number,avatar_url,kyc_status,account_tier,max_post_limit,post_duration_days) VALUES ('prof-seller-03','acc-seller-03','Phạm Hoàng Nam','seller03@example.test','0908800103','pictures/demo/lv-seller-03.svg','VERIFIED','FREE',3,15) ON DUPLICATE KEY UPDATE full_name=VALUES(full_name),email=VALUES(email),phone_number=VALUES(phone_number),avatar_url=VALUES(avatar_url),kyc_status=VALUES(kyc_status),account_tier=VALUES(account_tier),max_post_limit=VALUES(max_post_limit),post_duration_days=VALUES(post_duration_days),bio=NULL,date_of_birth=NULL;
INSERT INTO realestate_identity.accounts (id,email,phone_number,password_hash,role,status) VALUES ('acc-seller-04','seller04@example.test','0908800104',@demo_hash,'SELLER','ACTIVE') ON DUPLICATE KEY UPDATE email=VALUES(email),phone_number=VALUES(phone_number),role=VALUES(role),status=VALUES(status),password_hash=VALUES(password_hash);
INSERT INTO realestate_profile.profiles (id,account_id,full_name,email,phone_number,avatar_url,kyc_status,account_tier,max_post_limit,post_duration_days) VALUES ('prof-seller-04','acc-seller-04','Vũ Ngọc Hà','seller04@example.test','0908800104','pictures/demo/lv-seller-04.svg','VERIFIED','FREE',3,15) ON DUPLICATE KEY UPDATE full_name=VALUES(full_name),email=VALUES(email),phone_number=VALUES(phone_number),avatar_url=VALUES(avatar_url),kyc_status=VALUES(kyc_status),account_tier=VALUES(account_tier),max_post_limit=VALUES(max_post_limit),post_duration_days=VALUES(post_duration_days),bio=NULL,date_of_birth=NULL;
INSERT INTO realestate_identity.accounts (id,email,phone_number,password_hash,role,status) VALUES ('acc-seller-05','seller05@example.test','0908800105',@demo_hash,'SELLER','ACTIVE') ON DUPLICATE KEY UPDATE email=VALUES(email),phone_number=VALUES(phone_number),role=VALUES(role),status=VALUES(status),password_hash=VALUES(password_hash);
INSERT INTO realestate_profile.profiles (id,account_id,full_name,email,phone_number,avatar_url,kyc_status,account_tier,max_post_limit,post_duration_days) VALUES ('prof-seller-05','acc-seller-05','Đỗ Minh Khôi','seller05@example.test','0908800105','pictures/demo/lv-seller-05.svg','VERIFIED','FREE',3,15) ON DUPLICATE KEY UPDATE full_name=VALUES(full_name),email=VALUES(email),phone_number=VALUES(phone_number),avatar_url=VALUES(avatar_url),kyc_status=VALUES(kyc_status),account_tier=VALUES(account_tier),max_post_limit=VALUES(max_post_limit),post_duration_days=VALUES(post_duration_days),bio=NULL,date_of_birth=NULL;
INSERT INTO realestate_identity.accounts (id,email,phone_number,password_hash,role,status) VALUES ('acc-seller-06','seller06@example.test','0908800106',@demo_hash,'SELLER','ACTIVE') ON DUPLICATE KEY UPDATE email=VALUES(email),phone_number=VALUES(phone_number),role=VALUES(role),status=VALUES(status),password_hash=VALUES(password_hash);
INSERT INTO realestate_profile.profiles (id,account_id,full_name,email,phone_number,avatar_url,kyc_status,account_tier,max_post_limit,post_duration_days) VALUES ('prof-seller-06','acc-seller-06','Lương Thu Trang','seller06@example.test','0908800106','pictures/demo/lv-seller-06.svg','VERIFIED','FREE',3,15) ON DUPLICATE KEY UPDATE full_name=VALUES(full_name),email=VALUES(email),phone_number=VALUES(phone_number),avatar_url=VALUES(avatar_url),kyc_status=VALUES(kyc_status),account_tier=VALUES(account_tier),max_post_limit=VALUES(max_post_limit),post_duration_days=VALUES(post_duration_days),bio=NULL,date_of_birth=NULL;
INSERT INTO realestate_identity.accounts (id,email,phone_number,password_hash,role,status) VALUES ('acc-buyer-02','buyer02@example.test','0908800202',@demo_hash,'BUYER','ACTIVE') ON DUPLICATE KEY UPDATE email=VALUES(email),phone_number=VALUES(phone_number),role=VALUES(role),status=VALUES(status),password_hash=VALUES(password_hash);
INSERT INTO realestate_profile.profiles (id,account_id,full_name,email,phone_number,avatar_url,kyc_status,account_tier,max_post_limit,post_duration_days) VALUES ('prof-buyer-02','acc-buyer-02','Trần Bảo Ngọc','buyer02@example.test','0908800202','pictures/demo/lv-buyer-02.svg','UNVERIFIED','FREE',3,15) ON DUPLICATE KEY UPDATE full_name=VALUES(full_name),email=VALUES(email),phone_number=VALUES(phone_number),avatar_url=VALUES(avatar_url),kyc_status=VALUES(kyc_status),account_tier=VALUES(account_tier),max_post_limit=VALUES(max_post_limit),post_duration_days=VALUES(post_duration_days),bio=NULL,date_of_birth=NULL;
INSERT INTO realestate_identity.accounts (id,email,phone_number,password_hash,role,status) VALUES ('acc-buyer-03','buyer03@example.test','0908800203',@demo_hash,'BUYER','ACTIVE') ON DUPLICATE KEY UPDATE email=VALUES(email),phone_number=VALUES(phone_number),role=VALUES(role),status=VALUES(status),password_hash=VALUES(password_hash);
INSERT INTO realestate_profile.profiles (id,account_id,full_name,email,phone_number,avatar_url,kyc_status,account_tier,max_post_limit,post_duration_days) VALUES ('prof-buyer-03','acc-buyer-03','Nguyễn Đức Huy','buyer03@example.test','0908800203','pictures/demo/lv-buyer-03.svg','UNVERIFIED','FREE',3,15) ON DUPLICATE KEY UPDATE full_name=VALUES(full_name),email=VALUES(email),phone_number=VALUES(phone_number),avatar_url=VALUES(avatar_url),kyc_status=VALUES(kyc_status),account_tier=VALUES(account_tier),max_post_limit=VALUES(max_post_limit),post_duration_days=VALUES(post_duration_days),bio=NULL,date_of_birth=NULL;
INSERT INTO realestate_identity.accounts (id,email,phone_number,password_hash,role,status) VALUES ('acc-buyer-04','buyer04@example.test','0908800204',@demo_hash,'BUYER','ACTIVE') ON DUPLICATE KEY UPDATE email=VALUES(email),phone_number=VALUES(phone_number),role=VALUES(role),status=VALUES(status),password_hash=VALUES(password_hash);
INSERT INTO realestate_profile.profiles (id,account_id,full_name,email,phone_number,avatar_url,kyc_status,account_tier,max_post_limit,post_duration_days) VALUES ('prof-buyer-04','acc-buyer-04','Phan Quỳnh Mai','buyer04@example.test','0908800204','pictures/demo/lv-buyer-04.svg','UNVERIFIED','FREE',3,15) ON DUPLICATE KEY UPDATE full_name=VALUES(full_name),email=VALUES(email),phone_number=VALUES(phone_number),avatar_url=VALUES(avatar_url),kyc_status=VALUES(kyc_status),account_tier=VALUES(account_tier),max_post_limit=VALUES(max_post_limit),post_duration_days=VALUES(post_duration_days),bio=NULL,date_of_birth=NULL;
INSERT INTO realestate_identity.accounts (id,email,phone_number,password_hash,role,status) VALUES ('acc-buyer-05','buyer05@example.test','0908800205',@demo_hash,'BUYER','ACTIVE') ON DUPLICATE KEY UPDATE email=VALUES(email),phone_number=VALUES(phone_number),role=VALUES(role),status=VALUES(status),password_hash=VALUES(password_hash);
INSERT INTO realestate_profile.profiles (id,account_id,full_name,email,phone_number,avatar_url,kyc_status,account_tier,max_post_limit,post_duration_days) VALUES ('prof-buyer-05','acc-buyer-05','Hồ Quốc An','buyer05@example.test','0908800205','pictures/demo/lv-buyer-05.svg','UNVERIFIED','FREE',3,15) ON DUPLICATE KEY UPDATE full_name=VALUES(full_name),email=VALUES(email),phone_number=VALUES(phone_number),avatar_url=VALUES(avatar_url),kyc_status=VALUES(kyc_status),account_tier=VALUES(account_tier),max_post_limit=VALUES(max_post_limit),post_duration_days=VALUES(post_duration_days),bio=NULL,date_of_birth=NULL;
INSERT INTO realestate_identity.accounts (id,email,phone_number,password_hash,role,status) VALUES ('acc-applicant-02','applicant02@example.test','0908800302',@demo_hash,'BUYER','ACTIVE') ON DUPLICATE KEY UPDATE email=VALUES(email),phone_number=VALUES(phone_number),role=VALUES(role),status=VALUES(status),password_hash=VALUES(password_hash);
INSERT INTO realestate_profile.profiles (id,account_id,full_name,email,phone_number,avatar_url,kyc_status,account_tier,max_post_limit,post_duration_days) VALUES ('prof-applicant-02','acc-applicant-02','Bùi Thanh Tâm','applicant02@example.test','0908800302','pictures/demo/lv-applicant-02.svg','UNVERIFIED','FREE',3,15) ON DUPLICATE KEY UPDATE full_name=VALUES(full_name),email=VALUES(email),phone_number=VALUES(phone_number),avatar_url=VALUES(avatar_url),kyc_status=VALUES(kyc_status),account_tier=VALUES(account_tier),max_post_limit=VALUES(max_post_limit),post_duration_days=VALUES(post_duration_days),bio=NULL,date_of_birth=NULL;
INSERT INTO realestate_identity.accounts (id,email,phone_number,password_hash,role,status) VALUES ('acc-applicant-03','applicant03@example.test','0908800303',@demo_hash,'BUYER','ACTIVE') ON DUPLICATE KEY UPDATE email=VALUES(email),phone_number=VALUES(phone_number),role=VALUES(role),status=VALUES(status),password_hash=VALUES(password_hash);
INSERT INTO realestate_profile.profiles (id,account_id,full_name,email,phone_number,avatar_url,kyc_status,account_tier,max_post_limit,post_duration_days) VALUES ('prof-applicant-03','acc-applicant-03','Lê Khánh Vy','applicant03@example.test','0908800303','pictures/demo/lv-applicant-03.svg','UNVERIFIED','FREE',3,15) ON DUPLICATE KEY UPDATE full_name=VALUES(full_name),email=VALUES(email),phone_number=VALUES(phone_number),avatar_url=VALUES(avatar_url),kyc_status=VALUES(kyc_status),account_tier=VALUES(account_tier),max_post_limit=VALUES(max_post_limit),post_duration_days=VALUES(post_duration_days),bio=NULL,date_of_birth=NULL;
INSERT INTO realestate_profile.seller_verifications (`id`, `profile_id`, `id_card_front_url`, `id_card_back_url`, `id_card_number`, `selfie_url`, `status`, `admin_feedback`) VALUES
('verif-01', 'prof-seller-01', 'pictures/demo/kyc-front.svg', 'pictures/demo/kyc-back.svg', '000000000001', 'pictures/demo/kyc-selfie.svg', 'APPROVED', 'Hồ sơ giả lập phục vụ demo.'),
('lv-verif-seller-03', 'prof-seller-03', 'pictures/demo/kyc-front.svg', 'pictures/demo/kyc-back.svg', '000000000003', 'pictures/demo/kyc-selfie.svg', 'APPROVED', 'Hồ sơ giả lập phục vụ demo.'),
('lv-verif-seller-04', 'prof-seller-04', 'pictures/demo/kyc-front.svg', 'pictures/demo/kyc-back.svg', '000000000004', 'pictures/demo/kyc-selfie.svg', 'APPROVED', 'Hồ sơ giả lập phục vụ demo.'),
('lv-verif-seller-05', 'prof-seller-05', 'pictures/demo/kyc-front.svg', 'pictures/demo/kyc-back.svg', '000000000005', 'pictures/demo/kyc-selfie.svg', 'APPROVED', 'Hồ sơ giả lập phục vụ demo.'),
('lv-verif-seller-06', 'prof-seller-06', 'pictures/demo/kyc-front.svg', 'pictures/demo/kyc-back.svg', '000000000006', 'pictures/demo/kyc-selfie.svg', 'APPROVED', 'Hồ sơ giả lập phục vụ demo.');
INSERT INTO realestate_property.properties (`id`, `profile_id`, `title`, `property_type`, `pricing_method`, `price`, `price_type`, `frontage_width`, `area`, `city`, `district`, `ward`, `street`, `description`, `bedrooms`, `bathrooms`, `direction`, `legal_status`, `is_furnished`, `latitude`, `longitude`, `status`, `is_verified_by_admin`, `moderation_reason`, `priority_until`, `expires_at`, `created_at`) VALUES
('lv-prop-01', 'prof-seller-01', 'Đất thổ cư đường Võ Chí Công, Hòa Xuân', 'ĐẤT THỔ CƯ', 'TOTAL', 3120000000, 'FIXED', 6, 120, 'Đà Nẵng', 'Quận Cẩm Lệ', 'Phường Hòa Xuân', 'Đường Võ Chí Công', 'Dữ liệu giả lập LandVista: đất thổ cư đường võ chí công, hòa xuân. Diện tích 120 m², mặt tiền quy ước 6 m, hướng Nam. Đất trống, phù hợp tham khảo nhu cầu xây nhà ở; chưa có công trình. Giá, pháp lý, hình ảnh và tọa độ chỉ dùng minh họa chức năng, không phải tin rao thật. Tên địa bàn theo danh mục của ứng dụng.', 0, 0, 'Nam', 'Sổ hồng riêng (demo)', FALSE, 16.0136, 108.2247, 'AVAILABLE', TRUE, NULL, NULL, DATE_ADD(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 1 MINUTE)),
('lv-prop-02', 'prof-seller-01', 'Đất nền ven sông khu Nam Hòa Xuân', 'ĐẤT THỔ CƯ', 'TOTAL', 2450000000, 'FIXED', 5, 100, 'Đà Nẵng', 'Quận Cẩm Lệ', 'Phường Hòa Xuân', 'Khu Nam Hòa Xuân', 'Dữ liệu giả lập LandVista: đất nền ven sông khu nam hòa xuân. Diện tích 100 m², mặt tiền quy ước 5 m, hướng Đông. Đất trống, phù hợp tham khảo nhu cầu xây nhà ở; chưa có công trình. Giá, pháp lý, hình ảnh và tọa độ chỉ dùng minh họa chức năng, không phải tin rao thật. Tên địa bàn theo danh mục của ứng dụng.', 0, 0, 'Đông', 'Sổ hồng riêng (demo)', FALSE, 16.0049, 108.2204, 'AVAILABLE', TRUE, NULL, NULL, DATE_ADD(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 2 MINUTE)),
('lv-prop-03', 'prof-seller-01', 'Biệt thự sân vườn gần biển Mỹ Khê', 'BIỆT THỰ', 'TOTAL', 11800000000, 'NEGOTIABLE', 12, 240, 'Đà Nẵng', 'Quận Sơn Trà', 'Phường Phước Mỹ', 'Khu vực Mỹ Khê', 'Dữ liệu giả lập LandVista: biệt thự sân vườn gần biển mỹ khê. Diện tích 240 m², mặt tiền quy ước 12 m, hướng Tây Nam. Phương án bố trí tham khảo gồm 4 phòng ngủ và 4 phòng tắm. Giá, pháp lý, hình ảnh và tọa độ chỉ dùng minh họa chức năng, không phải tin rao thật. Tên địa bàn theo danh mục của ứng dụng.', 4, 4, 'Tây Nam', 'Sổ hồng riêng (demo)', TRUE, 16.0624, 108.2431, 'AVAILABLE', TRUE, NULL, NULL, DATE_ADD(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 3 MINUTE)),
('lv-prop-04', 'prof-seller-01', 'Nhà phố 3 tầng khu An Hải Bắc', 'NHÀ PHỐ', 'TOTAL', 6450000000, 'FIXED', 6, 96, 'Đà Nẵng', 'Quận Sơn Trà', 'Phường An Hải Bắc', 'Khu vực An Hải Bắc', 'Dữ liệu giả lập LandVista: nhà phố 3 tầng khu an hải bắc. Diện tích 96 m², mặt tiền quy ước 6 m, hướng Đông Nam. Phương án bố trí tham khảo gồm 3 phòng ngủ và 3 phòng tắm. Giá, pháp lý, hình ảnh và tọa độ chỉ dùng minh họa chức năng, không phải tin rao thật. Tên địa bàn theo danh mục của ứng dụng.', 3, 3, 'Đông Nam', 'Sổ hồng riêng (demo)', TRUE, 16.0711, 108.2325, 'AVAILABLE', TRUE, NULL, NULL, DATE_ADD(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 4 MINUTE)),
('lv-prop-05', 'prof-seller-01', 'Lô đất gần khu dân cư Hòa Quý', 'ĐẤT THỔ CƯ', 'TOTAL', 3350000000, 'FIXED', 7.5, 150, 'Đà Nẵng', 'Quận Ngũ Hành Sơn', 'Phường Hòa Quý', 'Khu vực Hòa Quý', 'Dữ liệu giả lập LandVista: lô đất gần khu dân cư hòa quý. Diện tích 150 m², mặt tiền quy ước 7.5 m, hướng Nam. Đất trống, phù hợp tham khảo nhu cầu xây nhà ở; chưa có công trình. Giá, pháp lý, hình ảnh và tọa độ chỉ dùng minh họa chức năng, không phải tin rao thật. Tên địa bàn theo danh mục của ứng dụng.', 0, 0, 'Nam', 'Sổ hồng riêng (demo)', FALSE, 15.9943, 108.2394, 'AVAILABLE', TRUE, NULL, NULL, DATE_ADD(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 5 MINUTE)),
('lv-prop-06', 'prof-seller-03', 'Đất thổ cư Long Trường, Thủ Đức', 'ĐẤT THỔ CƯ', 'TOTAL', 3250000000, 'NEGOTIABLE', 5, 85, 'Hồ Chí Minh', 'Thành phố Thủ Đức', 'Phường Long Trường', 'Khu Nguyễn Duy Trinh', 'Dữ liệu giả lập LandVista: đất thổ cư long trường, thủ đức. Diện tích 85 m², mặt tiền quy ước 5 m, hướng Đông. Đất trống, phù hợp tham khảo nhu cầu xây nhà ở; chưa có công trình. Giá, pháp lý, hình ảnh và tọa độ chỉ dùng minh họa chức năng, không phải tin rao thật. Tên địa bàn theo danh mục của ứng dụng.', 0, 0, 'Đông', 'Sổ hồng riêng (demo)', FALSE, 10.8102, 106.8194, 'AVAILABLE', TRUE, NULL, NULL, DATE_ADD(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 6 MINUTE)),
('lv-prop-07', 'prof-seller-03', 'Nhà phố 2 tầng gần công viên Phước Long B', 'NHÀ PHỐ', 'TOTAL', 5300000000, 'FIXED', 4.5, 72, 'Hồ Chí Minh', 'Thành phố Thủ Đức', 'Phường Phước Long B', 'Khu Đỗ Xuân Hợp', 'Dữ liệu giả lập LandVista: nhà phố 2 tầng gần công viên phước long b. Diện tích 72 m², mặt tiền quy ước 4.5 m, hướng Tây Nam. Phương án bố trí tham khảo gồm 3 phòng ngủ và 2 phòng tắm. Giá, pháp lý, hình ảnh và tọa độ chỉ dùng minh họa chức năng, không phải tin rao thật. Tên địa bàn theo danh mục của ứng dụng.', 3, 2, 'Tây Nam', 'Sổ hồng riêng (demo)', TRUE, 10.8272, 106.7741, 'AVAILABLE', TRUE, NULL, NULL, DATE_ADD(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 7 MINUTE)),
('lv-prop-08', 'prof-seller-03', 'Căn hộ 2 phòng ngủ khu Thảo Điền', 'CHUNG CƯ', 'TOTAL', 4950000000, 'FIXED', 8, 78, 'Hồ Chí Minh', 'Thành phố Thủ Đức', 'Phường Thảo Điền', 'Khu vực Thảo Điền', 'Dữ liệu giả lập LandVista: căn hộ 2 phòng ngủ khu thảo điền. Diện tích 78 m², mặt tiền quy ước 8 m, hướng Đông Nam. Phương án bố trí tham khảo gồm 2 phòng ngủ và 2 phòng tắm. Giá, pháp lý, hình ảnh và tọa độ chỉ dùng minh họa chức năng, không phải tin rao thật. Tên địa bàn theo danh mục của ứng dụng.', 2, 2, 'Đông Nam', 'Sổ hồng riêng (demo)', TRUE, 10.8068, 106.7315, 'AVAILABLE', TRUE, NULL, NULL, DATE_ADD(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 8 MINUTE)),
('lv-prop-09', 'prof-seller-03', 'Biệt thự vườn khu Bình Trưng Đông', 'BIỆT THỰ', 'TOTAL', 15900000000, 'NEGOTIABLE', 10, 210, 'Hồ Chí Minh', 'Thành phố Thủ Đức', 'Phường Bình Trưng Đông', 'Khu vực Bình Trưng Đông', 'Dữ liệu giả lập LandVista: biệt thự vườn khu bình trưng đông. Diện tích 210 m², mặt tiền quy ước 10 m, hướng Nam. Phương án bố trí tham khảo gồm 4 phòng ngủ và 4 phòng tắm. Giá, pháp lý, hình ảnh và tọa độ chỉ dùng minh họa chức năng, không phải tin rao thật. Tên địa bàn theo danh mục của ứng dụng.', 4, 4, 'Nam', 'Sổ hồng riêng (demo)', TRUE, 10.7885, 106.7735, 'AVAILABLE', TRUE, NULL, NULL, DATE_ADD(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 9 MINUTE)),
('lv-prop-10', 'prof-seller-03', 'Đất thổ cư khu dân cư Trường Thạnh', 'ĐẤT THỔ CƯ', 'TOTAL', 2980000000, 'FIXED', 5, 95, 'Hồ Chí Minh', 'Thành phố Thủ Đức', 'Phường Trường Thạnh', 'Khu vực Trường Thạnh', 'Dữ liệu giả lập LandVista: đất thổ cư khu dân cư trường thạnh. Diện tích 95 m², mặt tiền quy ước 5 m, hướng Đông. Đất trống, phù hợp tham khảo nhu cầu xây nhà ở; chưa có công trình. Giá, pháp lý, hình ảnh và tọa độ chỉ dùng minh họa chức năng, không phải tin rao thật. Tên địa bàn theo danh mục của ứng dụng.', 0, 0, 'Đông', 'Sổ hồng riêng (demo)', FALSE, 10.8257, 106.8237, 'AVAILABLE', TRUE, NULL, NULL, DATE_ADD(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 10 MINUTE)),
('lv-prop-11', 'prof-seller-04', 'Nhà phố gần công viên Cầu Giấy', 'NHÀ PHỐ', 'TOTAL', 8900000000, 'FIXED', 4, 65, 'Hà Nội', 'Quận Cầu Giấy', 'Phường Dịch Vọng', 'Khu vực Dịch Vọng', 'Dữ liệu giả lập LandVista: nhà phố gần công viên cầu giấy. Diện tích 65 m², mặt tiền quy ước 4 m, hướng Tây Nam. Phương án bố trí tham khảo gồm 3 phòng ngủ và 3 phòng tắm. Giá, pháp lý, hình ảnh và tọa độ chỉ dùng minh họa chức năng, không phải tin rao thật. Tên địa bàn theo danh mục của ứng dụng.', 3, 3, 'Tây Nam', 'Sổ hồng riêng (demo)', TRUE, 21.0326, 105.7914, 'AVAILABLE', TRUE, NULL, NULL, DATE_ADD(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 11 MINUTE)),
('lv-prop-12', 'prof-seller-04', 'Căn hộ 3 phòng ngủ khu Mỹ Đình', 'CHUNG CƯ', 'TOTAL', 6200000000, 'NEGOTIABLE', 10, 102, 'Hà Nội', 'Quận Nam Từ Liêm', 'Phường Mỹ Đình 1', 'Khu vực Mỹ Đình', 'Dữ liệu giả lập LandVista: căn hộ 3 phòng ngủ khu mỹ đình. Diện tích 102 m², mặt tiền quy ước 10 m, hướng Đông Nam. Phương án bố trí tham khảo gồm 3 phòng ngủ và 2 phòng tắm. Giá, pháp lý, hình ảnh và tọa độ chỉ dùng minh họa chức năng, không phải tin rao thật. Tên địa bàn theo danh mục của ứng dụng.', 3, 2, 'Đông Nam', 'Sổ hồng riêng (demo)', TRUE, 21.0245, 105.7722, 'AVAILABLE', TRUE, NULL, NULL, DATE_ADD(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 12 MINUTE)),
('lv-prop-13', 'prof-seller-04', 'Đất thổ cư khu dân cư Gia Lâm', 'ĐẤT THỔ CƯ', 'TOTAL', 4050000000, 'FIXED', 5, 90, 'Hà Nội', 'Huyện Gia Lâm', 'Xã Đa Tốn', 'Khu vực Đa Tốn', 'Dữ liệu giả lập LandVista: đất thổ cư khu dân cư gia lâm. Diện tích 90 m², mặt tiền quy ước 5 m, hướng Nam. Đất trống, phù hợp tham khảo nhu cầu xây nhà ở; chưa có công trình. Giá, pháp lý, hình ảnh và tọa độ chỉ dùng minh họa chức năng, không phải tin rao thật. Tên địa bàn theo danh mục của ứng dụng.', 0, 0, 'Nam', 'Sổ hồng riêng (demo)', FALSE, 20.9903, 105.9457, 'AVAILABLE', TRUE, NULL, NULL, DATE_ADD(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 13 MINUTE)),
('lv-prop-14', 'prof-seller-04', 'Biệt thự sân vườn khu Tây Hồ', 'BIỆT THỰ', 'TOTAL', 24900000000, 'FIXED', 12.5, 250, 'Hà Nội', 'Quận Tây Hồ', 'Phường Nhật Tân', 'Khu vực Nhật Tân', 'Dữ liệu giả lập LandVista: biệt thự sân vườn khu tây hồ. Diện tích 250 m², mặt tiền quy ước 12.5 m, hướng Đông. Phương án bố trí tham khảo gồm 5 phòng ngủ và 5 phòng tắm. Giá, pháp lý, hình ảnh và tọa độ chỉ dùng minh họa chức năng, không phải tin rao thật. Tên địa bàn theo danh mục của ứng dụng.', 5, 5, 'Đông', 'Sổ hồng riêng (demo)', TRUE, 21.0752, 105.8175, 'AVAILABLE', TRUE, NULL, NULL, DATE_ADD(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 14 MINUTE)),
('lv-prop-15', 'prof-seller-04', 'Căn hộ 2 phòng ngủ khu Long Biên', 'CHUNG CƯ', 'TOTAL', 3650000000, 'NEGOTIABLE', 7.5, 75, 'Hà Nội', 'Quận Long Biên', 'Phường Việt Hưng', 'Khu vực Việt Hưng', 'Dữ liệu giả lập LandVista: căn hộ 2 phòng ngủ khu long biên. Diện tích 75 m², mặt tiền quy ước 7.5 m, hướng Tây Nam. Phương án bố trí tham khảo gồm 2 phòng ngủ và 2 phòng tắm. Giá, pháp lý, hình ảnh và tọa độ chỉ dùng minh họa chức năng, không phải tin rao thật. Tên địa bàn theo danh mục của ứng dụng.', 2, 2, 'Tây Nam', 'Sổ hồng riêng (demo)', TRUE, 21.0629, 105.9103, 'AVAILABLE', TRUE, NULL, NULL, DATE_ADD(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 15 MINUTE)),
('lv-prop-16', 'prof-seller-05', 'Đất thổ cư khu dân cư An Phú', 'ĐẤT THỔ CƯ', 'TOTAL', 1920000000, 'FIXED', 5, 100, 'Bình Dương', 'Thành phố Thuận An', 'Phường An Phú', 'Khu vực An Phú', 'Dữ liệu giả lập LandVista: đất thổ cư khu dân cư an phú. Diện tích 100 m², mặt tiền quy ước 5 m, hướng Đông Nam. Đất trống, phù hợp tham khảo nhu cầu xây nhà ở; chưa có công trình. Giá, pháp lý, hình ảnh và tọa độ chỉ dùng minh họa chức năng, không phải tin rao thật. Tên địa bàn theo danh mục của ứng dụng.', 0, 0, 'Đông Nam', 'Sổ hồng riêng (demo)', FALSE, 10.9512, 106.7373, 'AVAILABLE', TRUE, NULL, NULL, DATE_ADD(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 16 MINUTE)),
('lv-prop-17', 'prof-seller-05', 'Nhà phố 2 tầng khu Phú Lợi', 'NHÀ PHỐ', 'TOTAL', 3850000000, 'FIXED', 5, 90, 'Bình Dương', 'Thành phố Thủ Dầu Một', 'Phường Phú Lợi', 'Khu vực Phú Lợi', 'Dữ liệu giả lập LandVista: nhà phố 2 tầng khu phú lợi. Diện tích 90 m², mặt tiền quy ước 5 m, hướng Nam. Phương án bố trí tham khảo gồm 3 phòng ngủ và 2 phòng tắm. Giá, pháp lý, hình ảnh và tọa độ chỉ dùng minh họa chức năng, không phải tin rao thật. Tên địa bàn theo danh mục của ứng dụng.', 3, 2, 'Nam', 'Sổ hồng riêng (demo)', TRUE, 10.9819, 106.6762, 'AVAILABLE', TRUE, NULL, NULL, DATE_ADD(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 17 MINUTE)),
('lv-prop-18', 'prof-seller-05', 'Căn hộ 2 phòng ngủ khu Dĩ An', 'CHUNG CƯ', 'TOTAL', 2150000000, 'NEGOTIABLE', 8, 68, 'Bình Dương', 'Thành phố Dĩ An', 'Phường Đông Hòa', 'Khu vực Đông Hòa', 'Dữ liệu giả lập LandVista: căn hộ 2 phòng ngủ khu dĩ an. Diện tích 68 m², mặt tiền quy ước 8 m, hướng Đông. Phương án bố trí tham khảo gồm 2 phòng ngủ và 2 phòng tắm. Giá, pháp lý, hình ảnh và tọa độ chỉ dùng minh họa chức năng, không phải tin rao thật. Tên địa bàn theo danh mục của ứng dụng.', 2, 2, 'Đông', 'Sổ hồng riêng (demo)', TRUE, 10.8791, 106.7908, 'AVAILABLE', TRUE, NULL, NULL, DATE_ADD(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 18 MINUTE)),
('lv-prop-19', 'prof-seller-05', 'Đất nông nghiệp khu An Tây', 'ĐẤT NÔNG NGHIỆP', 'TOTAL', 1680000000, 'FIXED', 20, 600, 'Bình Dương', 'Thành phố Bến Cát', 'Phường An Tây', 'Khu vực An Tây', 'Dữ liệu giả lập LandVista: đất nông nghiệp khu an tây. Diện tích 600 m², mặt tiền quy ước 20 m, hướng Tây Nam. Đất sử dụng mục đích nông nghiệp; không giả định được chuyển sang đất ở. Giá, pháp lý, hình ảnh và tọa độ chỉ dùng minh họa chức năng, không phải tin rao thật. Tên địa bàn theo danh mục của ứng dụng.', 0, 0, 'Tây Nam', 'Giấy chứng nhận quyền sử dụng đất (demo)', FALSE, 11.1154, 106.5495, 'AVAILABLE', TRUE, NULL, NULL, DATE_ADD(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 19 MINUTE)),
('lv-prop-20', 'prof-seller-05', 'Đất thổ cư gần khu dân cư Tân Hiệp', 'ĐẤT THỔ CƯ', 'TOTAL', 2250000000, 'FIXED', 5, 125, 'Bình Dương', 'Thành phố Tân Uyên', 'Phường Tân Hiệp', 'Khu vực Tân Hiệp', 'Dữ liệu giả lập LandVista: đất thổ cư gần khu dân cư tân hiệp. Diện tích 125 m², mặt tiền quy ước 5 m, hướng Đông Nam. Đất trống, phù hợp tham khảo nhu cầu xây nhà ở; chưa có công trình. Giá, pháp lý, hình ảnh và tọa độ chỉ dùng minh họa chức năng, không phải tin rao thật. Tên địa bàn theo danh mục của ứng dụng.', 0, 0, 'Đông Nam', 'Sổ hồng riêng (demo)', FALSE, 11.0665, 106.7766, 'AVAILABLE', TRUE, NULL, NULL, DATE_ADD(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 20 MINUTE)),
('lv-prop-21', 'prof-seller-06', 'Biệt thự sân vườn khu Cẩm Thanh', 'BIỆT THỰ', 'TOTAL', 10900000000, 'NEGOTIABLE', 15, 300, 'Quảng Nam', 'Thành phố Hội An', 'Xã Cẩm Thanh', 'Khu vực Cẩm Thanh', 'Dữ liệu giả lập LandVista: biệt thự sân vườn khu cẩm thanh. Diện tích 300 m², mặt tiền quy ước 15 m, hướng Nam. Phương án bố trí tham khảo gồm 4 phòng ngủ và 4 phòng tắm. Giá, pháp lý, hình ảnh và tọa độ chỉ dùng minh họa chức năng, không phải tin rao thật. Tên địa bàn theo danh mục của ứng dụng.', 4, 4, 'Nam', 'Sổ hồng riêng (demo)', TRUE, 15.8794, 108.36, 'AVAILABLE', TRUE, NULL, NULL, DATE_ADD(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 21 MINUTE)),
('lv-prop-22', 'prof-seller-06', 'Đất thổ cư khu Điện Ngọc', 'ĐẤT THỔ CƯ', 'TOTAL', 2050000000, 'FIXED', 5.25, 105, 'Quảng Nam', 'Thị xã Điện Bàn', 'Phường Điện Ngọc', 'Khu vực Điện Ngọc', 'Dữ liệu giả lập LandVista: đất thổ cư khu điện ngọc. Diện tích 105 m², mặt tiền quy ước 5.25 m, hướng Đông. Đất trống, phù hợp tham khảo nhu cầu xây nhà ở; chưa có công trình. Giá, pháp lý, hình ảnh và tọa độ chỉ dùng minh họa chức năng, không phải tin rao thật. Tên địa bàn theo danh mục của ứng dụng.', 0, 0, 'Đông', 'Sổ hồng riêng (demo)', FALSE, 15.9576, 108.2542, 'AVAILABLE', TRUE, NULL, NULL, DATE_ADD(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 22 MINUTE)),
('lv-prop-23', 'prof-seller-06', 'Nhà vườn 2 tầng khu Cẩm Hà', 'NHÀ PHỐ', 'TOTAL', 5400000000, 'FIXED', 8, 160, 'Quảng Nam', 'Thành phố Hội An', 'Xã Cẩm Hà', 'Khu vực Cẩm Hà', 'Dữ liệu giả lập LandVista: nhà vườn 2 tầng khu cẩm hà. Diện tích 160 m², mặt tiền quy ước 8 m, hướng Tây Nam. Phương án bố trí tham khảo gồm 3 phòng ngủ và 2 phòng tắm. Giá, pháp lý, hình ảnh và tọa độ chỉ dùng minh họa chức năng, không phải tin rao thật. Tên địa bàn theo danh mục của ứng dụng.', 3, 2, 'Tây Nam', 'Sổ hồng riêng (demo)', TRUE, 15.9041, 108.3277, 'AVAILABLE', TRUE, NULL, NULL, DATE_ADD(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 23 MINUTE)),
('lv-prop-24', 'prof-seller-06', 'Đất nông nghiệp khu Duy Phước', 'ĐẤT NÔNG NGHIỆP', 'TOTAL', 1150000000, 'NEGOTIABLE', 20, 800, 'Quảng Nam', 'Huyện Duy Xuyên', 'Xã Duy Phước', 'Khu vực Duy Phước', 'Dữ liệu giả lập LandVista: đất nông nghiệp khu duy phước. Diện tích 800 m², mặt tiền quy ước 20 m, hướng Đông Nam. Đất sử dụng mục đích nông nghiệp; không giả định được chuyển sang đất ở. Giá, pháp lý, hình ảnh và tọa độ chỉ dùng minh họa chức năng, không phải tin rao thật. Tên địa bàn theo danh mục của ứng dụng.', 0, 0, 'Đông Nam', 'Giấy chứng nhận quyền sử dụng đất (demo)', FALSE, 15.8508, 108.2868, 'AVAILABLE', TRUE, NULL, NULL, DATE_ADD(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 24 MINUTE));
INSERT INTO realestate_property.property_images (`id`, `property_id`, `image_url`, `is_thumbnail`) VALUES
('lv-img-01-1', 'lv-prop-01', 'pictures/demo/lv-property-01-1.jpg', TRUE),
('lv-img-01-2', 'lv-prop-01', 'pictures/demo/lv-property-01-2.jpg', FALSE),
('lv-img-01-3', 'lv-prop-01', 'pictures/demo/lv-property-01-3.jpg', FALSE),
('lv-img-02-1', 'lv-prop-02', 'pictures/demo/lv-property-02-1.jpg', TRUE),
('lv-img-02-2', 'lv-prop-02', 'pictures/demo/lv-property-02-2.jpg', FALSE),
('lv-img-02-3', 'lv-prop-02', 'pictures/demo/lv-property-02-3.jpg', FALSE),
('lv-img-03-1', 'lv-prop-03', 'pictures/demo/lv-property-03-1.jpg', TRUE),
('lv-img-03-2', 'lv-prop-03', 'pictures/demo/lv-property-03-2.jpg', FALSE),
('lv-img-03-3', 'lv-prop-03', 'pictures/demo/lv-property-03-3.jpg', FALSE),
('lv-img-04-1', 'lv-prop-04', 'pictures/demo/lv-property-04-1.jpg', TRUE),
('lv-img-04-2', 'lv-prop-04', 'pictures/demo/lv-property-04-2.jpg', FALSE),
('lv-img-04-3', 'lv-prop-04', 'pictures/demo/lv-property-04-3.jpg', FALSE),
('lv-img-05-1', 'lv-prop-05', 'pictures/demo/lv-property-05-1.jpg', TRUE),
('lv-img-05-2', 'lv-prop-05', 'pictures/demo/lv-property-05-2.jpg', FALSE),
('lv-img-05-3', 'lv-prop-05', 'pictures/demo/lv-property-05-3.jpg', FALSE),
('lv-img-06-1', 'lv-prop-06', 'pictures/demo/lv-property-06-1.jpg', TRUE),
('lv-img-06-2', 'lv-prop-06', 'pictures/demo/lv-property-06-2.jpg', FALSE),
('lv-img-06-3', 'lv-prop-06', 'pictures/demo/lv-property-06-3.jpg', FALSE),
('lv-img-07-1', 'lv-prop-07', 'pictures/demo/lv-property-07-1.jpg', TRUE),
('lv-img-07-2', 'lv-prop-07', 'pictures/demo/lv-property-07-2.jpg', FALSE),
('lv-img-07-3', 'lv-prop-07', 'pictures/demo/lv-property-07-3.jpg', FALSE),
('lv-img-08-1', 'lv-prop-08', 'pictures/demo/lv-property-08-1.jpg', TRUE),
('lv-img-08-2', 'lv-prop-08', 'pictures/demo/lv-property-08-2.jpg', FALSE),
('lv-img-08-3', 'lv-prop-08', 'pictures/demo/lv-property-08-3.jpg', FALSE),
('lv-img-09-1', 'lv-prop-09', 'pictures/demo/lv-property-09-1.jpg', TRUE),
('lv-img-09-2', 'lv-prop-09', 'pictures/demo/lv-property-09-2.jpg', FALSE),
('lv-img-09-3', 'lv-prop-09', 'pictures/demo/lv-property-09-3.jpg', FALSE),
('lv-img-10-1', 'lv-prop-10', 'pictures/demo/lv-property-10-1.jpg', TRUE),
('lv-img-10-2', 'lv-prop-10', 'pictures/demo/lv-property-10-2.jpg', FALSE),
('lv-img-10-3', 'lv-prop-10', 'pictures/demo/lv-property-10-3.jpg', FALSE),
('lv-img-11-1', 'lv-prop-11', 'pictures/demo/lv-property-11-1.jpg', TRUE),
('lv-img-11-2', 'lv-prop-11', 'pictures/demo/lv-property-11-2.jpg', FALSE),
('lv-img-11-3', 'lv-prop-11', 'pictures/demo/lv-property-11-3.jpg', FALSE),
('lv-img-12-1', 'lv-prop-12', 'pictures/demo/lv-property-12-1.jpg', TRUE),
('lv-img-12-2', 'lv-prop-12', 'pictures/demo/lv-property-12-2.jpg', FALSE),
('lv-img-12-3', 'lv-prop-12', 'pictures/demo/lv-property-12-3.jpg', FALSE),
('lv-img-13-1', 'lv-prop-13', 'pictures/demo/lv-property-13-1.jpg', TRUE),
('lv-img-13-2', 'lv-prop-13', 'pictures/demo/lv-property-13-2.jpg', FALSE),
('lv-img-13-3', 'lv-prop-13', 'pictures/demo/lv-property-13-3.jpg', FALSE),
('lv-img-14-1', 'lv-prop-14', 'pictures/demo/lv-property-14-1.jpg', TRUE),
('lv-img-14-2', 'lv-prop-14', 'pictures/demo/lv-property-14-2.jpg', FALSE),
('lv-img-14-3', 'lv-prop-14', 'pictures/demo/lv-property-14-3.jpg', FALSE),
('lv-img-15-1', 'lv-prop-15', 'pictures/demo/lv-property-15-1.jpg', TRUE),
('lv-img-15-2', 'lv-prop-15', 'pictures/demo/lv-property-15-2.jpg', FALSE),
('lv-img-15-3', 'lv-prop-15', 'pictures/demo/lv-property-15-3.jpg', FALSE),
('lv-img-16-1', 'lv-prop-16', 'pictures/demo/lv-property-16-1.jpg', TRUE),
('lv-img-16-2', 'lv-prop-16', 'pictures/demo/lv-property-16-2.jpg', FALSE),
('lv-img-16-3', 'lv-prop-16', 'pictures/demo/lv-property-16-3.jpg', FALSE),
('lv-img-17-1', 'lv-prop-17', 'pictures/demo/lv-property-17-1.jpg', TRUE),
('lv-img-17-2', 'lv-prop-17', 'pictures/demo/lv-property-17-2.jpg', FALSE),
('lv-img-17-3', 'lv-prop-17', 'pictures/demo/lv-property-17-3.jpg', FALSE),
('lv-img-18-1', 'lv-prop-18', 'pictures/demo/lv-property-18-1.jpg', TRUE),
('lv-img-18-2', 'lv-prop-18', 'pictures/demo/lv-property-18-2.jpg', FALSE),
('lv-img-18-3', 'lv-prop-18', 'pictures/demo/lv-property-18-3.jpg', FALSE),
('lv-img-19-1', 'lv-prop-19', 'pictures/demo/lv-property-19-1.jpg', TRUE),
('lv-img-19-2', 'lv-prop-19', 'pictures/demo/lv-property-19-2.jpg', FALSE),
('lv-img-19-3', 'lv-prop-19', 'pictures/demo/lv-property-19-3.jpg', FALSE),
('lv-img-20-1', 'lv-prop-20', 'pictures/demo/lv-property-20-1.jpg', TRUE),
('lv-img-20-2', 'lv-prop-20', 'pictures/demo/lv-property-20-2.jpg', FALSE),
('lv-img-20-3', 'lv-prop-20', 'pictures/demo/lv-property-20-3.jpg', FALSE),
('lv-img-21-1', 'lv-prop-21', 'pictures/demo/lv-property-21-1.jpg', TRUE),
('lv-img-21-2', 'lv-prop-21', 'pictures/demo/lv-property-21-2.jpg', FALSE),
('lv-img-21-3', 'lv-prop-21', 'pictures/demo/lv-property-21-3.jpg', FALSE),
('lv-img-22-1', 'lv-prop-22', 'pictures/demo/lv-property-22-1.jpg', TRUE),
('lv-img-22-2', 'lv-prop-22', 'pictures/demo/lv-property-22-2.jpg', FALSE),
('lv-img-22-3', 'lv-prop-22', 'pictures/demo/lv-property-22-3.jpg', FALSE),
('lv-img-23-1', 'lv-prop-23', 'pictures/demo/lv-property-23-1.jpg', TRUE),
('lv-img-23-2', 'lv-prop-23', 'pictures/demo/lv-property-23-2.jpg', FALSE),
('lv-img-23-3', 'lv-prop-23', 'pictures/demo/lv-property-23-3.jpg', FALSE),
('lv-img-24-1', 'lv-prop-24', 'pictures/demo/lv-property-24-1.jpg', TRUE),
('lv-img-24-2', 'lv-prop-24', 'pictures/demo/lv-property-24-2.jpg', FALSE),
('lv-img-24-3', 'lv-prop-24', 'pictures/demo/lv-property-24-3.jpg', FALSE);
INSERT INTO realestate_payment.wallets (`id`, `account_id`, `balance`) VALUES
('lv-wallet-01', 'acc-admin-01', 0),
('lv-wallet-02', 'acc-seller-01', 0),
('lv-wallet-03', 'acc-seller-02', 0),
('lv-wallet-04', 'acc-buyer-01', 0),
('lv-wallet-05', 'acc-seller-03', 0),
('lv-wallet-06', 'acc-seller-04', 0),
('lv-wallet-07', 'acc-seller-05', 0),
('lv-wallet-08', 'acc-seller-06', 0),
('lv-wallet-09', 'acc-buyer-02', 0),
('lv-wallet-10', 'acc-buyer-03', 0),
('lv-wallet-11', 'acc-buyer-04', 0),
('lv-wallet-12', 'acc-buyer-05', 0),
('lv-wallet-13', 'acc-applicant-02', 0),
('lv-wallet-14', 'acc-applicant-03', 0);
CREATE TEMPORARY TABLE lv_assert_counts (ok INT NOT NULL CHECK(ok=1));
INSERT INTO lv_assert_counts SELECT IF((SELECT COUNT(*) FROM realestate_property.properties WHERE status='AVAILABLE' AND priority_until IS NULL)=24 AND (SELECT COUNT(*) FROM realestate_property.properties)=24 AND (SELECT COUNT(*) FROM realestate_property.property_images)=72 AND (SELECT COUNT(*) FROM realestate_identity.accounts)=14 AND (SELECT COUNT(*) FROM realestate_profile.profiles)=14 AND (SELECT COUNT(*) FROM realestate_profile.profiles p JOIN realestate_identity.accounts a ON p.account_id=a.id WHERE a.role='SELLER' AND p.kyc_status='VERIFIED')=5 AND (SELECT COUNT(*) FROM realestate_profile.seller_verifications WHERE status='APPROVED')=5 AND (SELECT COUNT(*) FROM realestate_profile.seller_verifications)=5 AND (SELECT COUNT(*) FROM realestate_payment.wallets)=14 AND (SELECT COUNT(*) FROM realestate_payment.wallets WHERE balance<>0)=0 AND (SELECT COUNT(*) FROM realestate_profile.profiles WHERE COALESCE(account_tier,'')<>'FREE')=0 AND (SELECT COUNT(*) FROM realestate_property.properties p LEFT JOIN realestate_profile.profiles x ON p.profile_id=x.id LEFT JOIN realestate_identity.accounts a ON x.account_id=a.id WHERE x.id IS NULL OR a.id IS NULL OR a.role<>'SELLER' OR x.kyc_status<>'VERIFIED')=0 AND (SELECT COUNT(*) FROM realestate_property.property_images i LEFT JOIN realestate_property.properties p ON i.property_id=p.id WHERE p.id IS NULL)=0 AND (SELECT COUNT(*) FROM realestate_booking.booking_notices)=0 AND (SELECT COUNT(*) FROM realestate_booking.appointments)=0 AND (SELECT COUNT(*) FROM realestate_demand.demand_saves)=0 AND (SELECT COUNT(*) FROM realestate_demand.demand_proposals)=0 AND (SELECT COUNT(*) FROM realestate_demand.demands)=0 AND (SELECT COUNT(*) FROM realestate_profile.saved_properties)=0 AND (SELECT COUNT(*) FROM realestate_profile.reviews)=0 AND (SELECT COUNT(*) FROM realestate_profile.reports)=0 AND (SELECT COUNT(*) FROM realestate_property.property_documents)=0 AND (SELECT COUNT(*) FROM realestate_property.property_comments)=0 AND (SELECT COUNT(*) FROM realestate_notification.notifications)=0 AND (SELECT COUNT(*) FROM realestate_payment.transactions)=0 AND (SELECT COUNT(*) FROM realestate_payment.vip_memberships)=0 AND (SELECT COUNT(*) FROM realestate_identity.refresh_tokens)=0 AND (SELECT COUNT(*) FROM realestate_identity.verification_tokens)=0,1,NULL);
DROP TEMPORARY TABLE lv_assert_counts;
COMMIT;
