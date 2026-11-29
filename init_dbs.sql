-- ====================================================================
-- REAL ESTATE MARKETPLACE - COMPLETE DATABASE DEFINITION & SEED DATA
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
('acc-seller-02', 'tranthib@gmail.com', '0903000003', '$2a$10$H9Q9yhNq5sZDLax0PY23pumEBaWjppf0bpxRiW4DU2giB8tQIlpSy', 'SELLER', 'ACTIVE'),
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
('prof-admin-01', 'acc-admin-01', 'Quản Trị Viên Hệ Thống', 'admin@landvista.com', '0901000001', 'pictures/profile/user-avatar.png', 'VERIFIED', 'DIAMOND', 999),
('prof-seller-01', 'acc-seller-01', 'Nguyễn Thị Minh Anh (Chủ đất Đà Nẵng)', 'minhanh.nguyen@gmail.com', '0905123456', 'pictures/profile/user-avatar.png', 'VERIFIED', 'DIAMOND', 50),
('prof-seller-02', 'acc-seller-02', 'Trần Thị Bình', 'tranthib@gmail.com', '0903000003', 'pictures/profile/user-avatar.png', 'PENDING', 'FREE', 5),
('prof-buyer-01', 'acc-buyer-01', 'Lê Quan Cường (Nhà Đầu Tư)', 'lequanc@gmail.com', '0904000004', 'pictures/profile/user-avatar.png', 'UNVERIFIED', 'FREE', 3);

INSERT INTO `seller_verifications` (`id`, `profile_id`, `id_card_front_url`, `id_card_back_url`, `id_card_number`, `selfie_url`, `status`, `admin_feedback`) VALUES
('verif-01', 'prof-seller-01', 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=400', 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=400', '079201009988', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300', 'APPROVED', 'Hồ sơ đầy đủ, thông tin trùng khớp.'),
('verif-02', 'prof-seller-02', 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=400', 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=400', '079201007766', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300', 'PENDING', NULL);

INSERT INTO `saved_properties` (`id`, `profile_id`, `property_id`) VALUES
('saved-01', 'prof-buyer-01', 'prop-01'),
('saved-02', 'prof-buyer-01', 'prop-02');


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

INSERT INTO `properties` (`id`, `profile_id`, `title`, `property_type`, `pricing_method`, `price`, `price_type`, `frontage_width`, `area`, `city`, `district`, `ward`, `street`, `description`, `bedrooms`, `bathrooms`, `status`, `is_verified_by_admin`) VALUES
('prop-01', 'prof-seller-01', 'Đất nền 150 m² tại Hòa Xuân, Cẩm Lệ, Đà Nẵng', 'ĐẤT THỔ CƯ', 'TOTAL', 3450000000.00, 'FIXED', 10.0, 150.0, 'Đà Nẵng', 'Quận Cẩm Lệ', 'Phường Hòa Xuân', 'Đường Nguyễn Phước Lan', 'Đất thổ cư Hòa Xuân vị trí đắc địa, hướng Đông Nam mát mẻ, đường 7,5m vỉa hè 3m, gần trường học và trung tâm thương mại. Sổ đỏ cá nhân chính chủ.', 0, 0, 'AVAILABLE', TRUE),
('prop-02', 'prof-seller-01', 'Lô đất góc 2 mặt tiền khu sinh thái Cẩm Lệ', 'ĐẤT THỔ CƯ', 'TOTAL', 4200000000.00, 'FIXED', 12.0, 180.0, 'Đà Nẵng', 'Quận Cẩm Lệ', 'Phường Hòa Xuân', 'KĐT Sinh Thái Cẩm Lệ', 'Lô góc hai mặt tiền đường thông thoáng, diện tích 180m2, pháp lý sổ hồng riêng, thích hợp xây dựng biệt thự vườn hoặc kinh doanh cafe.', 0, 0, 'AVAILABLE', TRUE),
('prop-03', 'prof-seller-01', 'Đất thổ cư Hòa Xuân gần sông Cẩm Lệ (100 m²)', 'ĐẤT THỔ CƯ', 'TOTAL', 2150000000.00, 'NEGOTIABLE', 5.0, 100.0, 'Đà Nẵng', 'Quận Cẩm Lệ', 'Phường Hòa Xuân', 'Đường Nguyễn Phước Lan', 'Đất vuông vắn gần bờ sông thoáng mát, an ninh tốt, đã hoàn tất thủ tục sang tên sổ đỏ.', 0, 0, 'SOLD', TRUE),
('prop-04', 'prof-seller-01', 'Nhà cấp 4 có gác lửng giá rẻ đường Nguyễn Duy Trinh', 'ĐẤT + NHÀ', 'TOTAL', 2650000000.00, 'FIXED', 4.0, 60.0, 'Hồ Chí Minh', 'Thành phố Thủ Đức', 'Long Trường', 'Hẻm Nguyễn Duy Trinh', 'Phù hợp cho gia đình trẻ an cư lạc nghiệp, khu vực không ngập nước.', 2, 1, 'AVAILABLE', TRUE);

INSERT INTO `property_images` (`id`, `property_id`, `image_url`, `is_thumbnail`) VALUES
('img-01', 'prop-01', 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=800', TRUE),
('img-02', 'prop-01', 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800', FALSE),
('img-03', 'prop-02', 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800', TRUE),
('img-04', 'prop-03', 'https://images.unsplash.com/photo-1613977257363-707ba9348227?w=800', TRUE),
('img-05', 'prop-04', 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=800', TRUE);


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

INSERT INTO `demands` (`id`, `profile_id`, `title`, `description`, `min_price`, `max_price`, `desired_property_type`, `desired_city`, `desired_district`, `min_area`, `max_area`, `status`, `expires_at`) VALUES
('demand-01', 'prof-buyer-01', 'Cần mua đất thổ cư tầm giá 3 - 3.5 tỷ tại Quận 9 cũ hoặc Thủ Đức', 'Yêu cầu đường hẻm xe hơi, sổ đỏ pháp lý rõ ràng, không dính quy hoạch lộ giới.', 3000000000.00, 3500000000.00, 'ĐẤT THỔ CƯ', 'Hồ Chí Minh', 'Thành phố Thủ Đức', 70.0, 100.0, 'ACTIVE', DATE_ADD(NOW(), INTERVAL 15 DAY)),
('demand-02', 'prof-seller-01', 'Cần tìm mua đất thổ cư tại Đà Nẵng tài chính dưới 2 tỷ', 'Tìm lô đất diện tích từ 80 - 120m2, khu vực Hòa Xuân hoặc Cẩm Lệ, đường quy hoạch 5.5m trở lên, sổ đỏ chính chủ.', 1500000000.00, 2000000000.00, 'ĐẤT THỔ CƯ', 'Đà Nẵng', 'Cẩm Lệ', 80.0, 120.0, 'ACTIVE', DATE_ADD(NOW(), INTERVAL 20 DAY));

INSERT INTO `demand_proposals` (`id`, `demand_id`, `seller_profile_id`, `property_id`, `note`, `status`) VALUES
('prop-submit-01', 'demand-01', 'prof-seller-01', 'prop-02', 'Em có lô đất 85m2 hẻm 44 đường Làng Tăng Phú giá 3.2 tỷ đúng như yêu cầu của anh. Anh xem qua nhé!', 'PENDING');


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

INSERT INTO `appointments` (`id`, `property_id`, `buyer_profile_id`, `seller_profile_id`, `appointment_time`, `status`, `meeting_location`, `notes`) VALUES
('app-01', 'prop-01', 'prof-buyer-01', 'prof-seller-01', DATE_ADD(NOW(), INTERVAL 2 DAY), 'CONFIRMED', 'Tại cổng căn nhà 128 Đỗ Xuân Hợp, Phước Long B', 'Khách muốn xem trực tiếp vị trí tầng 2 và sổ hồng gốc.');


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

INSERT INTO `wallets` (`id`, `account_id`, `balance`) VALUES
('w-01', 'acc-seller-01', 500000.00),
('w-02', 'acc-buyer-01', 1000000.00);

INSERT INTO `vip_memberships` (`id`, `account_id`, `plan_code`, `started_at`, `expires_at`, `priority_until`) VALUES
('vip-01', 'acc-seller-01', 'DIAMOND', NOW(), DATE_ADD(NOW(), INTERVAL 6 MONTH), DATE_ADD(NOW(), INTERVAL 60 DAY));

INSERT INTO `transactions` (`id`, `account_id`, `amount`, `payment_method`, `status`, `transaction_reference`, `transaction_type`, `plan_code`, `description`, `completed_at`) VALUES
('tx-01', 'acc-seller-01', 500000.00, 'WALLET', 'SUCCESS', 'PLAN-SEED-DIAMOND-01', 'VIP_UPGRADE', 'DIAMOND', 'Nâng cấp Gói Kim cương 6 tháng', NOW());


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

INSERT INTO `notifications` (`id`, `account_id`, `title`, `message`, `notification_type`, `is_read`, `related_id`) VALUES
('notif-01', 'acc-seller-01', 'Lịch hẹn xem nhà mới!', 'Khách hàng Lê Quan Cường đã đặt lịch hẹn xem căn nhà Đỗ Xuân Hợp.', 'BOOKING', FALSE, 'app-01'),
('notif-02', 'acc-seller-01', 'Hồ sơ môi giới đã được duyệt!', 'Ban quản trị đã phê duyệt hồ sơ xác thực của bạn. Bạn đã có quyền đăng tin.', 'KYC', TRUE, 'verif-01');

/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
