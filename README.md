# LandVista - Sàn Giao Dịch & Quản Lý Bất Động Sản (Real Estate Market)

Nền tảng kết nối, kiểm duyệt pháp lý sổ đỏ và giao dịch bất động sản trực tuyến **LandVista**, xây dựng theo kiến trúc **Spring Boot Microservices** + **Frontend HTML5/CSS3/Vanilla JS**.

---

## Kiến Trúc & Danh Sách Dịch Vụ

| Dịch vụ | Thư mục | Cổng | Database (`MySQL :3307`) | Vai trò |
| :--- | :--- | :---: | :--- | :--- |
| Discovery Server | `BE/discovery_server` | `8761` | — | Netflix Eureka Service Registry |
| API Gateway | `BE/api-gateway` | `8080` | — | Định tuyến, xác thực JWT, chống giả mạo header, CORS |
| Identity Service | `BE/identity_service` | `8081` | `realestate_identity` | Đăng ký, Đăng nhập, Google OAuth2, Quên/Đổi mật khẩu, JWT |
| Profile Service | `BE/profile_service` | `8082` | `realestate_profile` | Hồ sơ cá nhân, KYC CCCD, Đánh giá, Tố cáo, Tin đã lưu, Upload |
| Property Service | `BE/property_service` | `8083` | `realestate_property` | Tin bán BĐS, Upload ảnh/sổ đỏ, Kiểm duyệt, Bình luận, Ưu tiên VIP |
| Demand Service | `BE/demand_service` | `8084` | `realestate_demand` | Tin tìm mua BĐS, Đề xuất BĐS, Lưu tin tìm đất, Tự đóng khi hết hạn |
| Booking Service | `BE/booking_service` | `8085` | `realestate_booking` | Đặt lịch hẹn gặp mặt, Quy trình xác nhận/hủy, Điều kiện đánh giá |
| Payment Service | `BE/payment_service` | `8086` | `realestate_payment` | Ví điện tử, Nạp tiền QR, 3 gói VIP (`SILVER`/`GOLD`/`DIAMOND`), Lịch sử GD |
| Notification Service | `BE/notification_service` | `8087` | `realestate_notification` | Trung tâm thông báo hợp nhất cho toàn hệ thống |

---

## Hướng Dẫn Chạy Local

### 1. Yêu cầu hệ thống
- **Java:** JDK 25 LTS (khuyên dùng)
- **Maven:** 3.9+
- **Database:** Docker Desktop (chạy MySQL 8.0 ở cổng `3307`)

### 2. Cấu hình Biến Môi Trường (`.env`)
Copy file `.env.example` thành `.env` ở thư mục gốc dự án và điền các key thật (Google OAuth2, Gmail App Password, Cloudinary):
```bash
cp .env.example .env
```
> File `.env` đã nằm trong `.gitignore` nên không bao giờ bị đẩy lên GitHub.

### 3. Khởi động Database & Backend
- Khởi động MySQL (tự chạy `init_dbs.sql`):
  ```bash
  docker compose up -d
  ```
- Chạy nhanh tất cả các service bằng script PowerShell:
  ```powershell
  # Chạy trực tiếp 7 service nghiệp vụ (chế độ local)
  .\Start-LocalBackend.ps1

  # Hoặc chạy đầy đủ cả Eureka (8761) + API Gateway (8080) + 7 service
  .\Start-LocalBackend.ps1 -WithGateway
  ```

### 4. Chạy Frontend
Mở thư mục `FE/` bằng **VS Code Live Server** (khuyến nghị mở trực tiếp thư mục `FE` hoặc mở `http://127.0.0.1:5500/FE/index.html`).

### Tài Khoản Kiểm Thử Có Sẵn (Mật khẩu: `123456`)

| Vai trò | Email | Quyền hạn |
| :--- | :--- | :--- |
| **Admin** | `admin@landvista.com` | Quản trị tài khoản, duyệt KYC, kiểm duyệt tin bán/tìm đất, xử lý tố cáo |
| **Seller (Đã KYC)** | `minhanh.nguyen@gmail.com` | Đăng tin bán đất, gửi đề xuất BĐS, quản lý lịch hẹn, ví & gói VIP |
| **User chưa xác minh** | `tranthib@gmail.com` | Chưa nộp hồ sơ KYC; dùng để demo cấp quyền người bán |
| **Buyer** | `lequanc@gmail.com` | Tìm kiếm, lưu tin, đặt lịch hẹn, đăng tin tìm đất, đánh giá sau khi gặp mặt |

---

## Hướng Dẫn Deploy Production (Vercel + Cloud VPS)

1. **Frontend (`FE/`) lên Vercel:**
   - Import repo vào Vercel, chọn **Root Directory** = `FE`, **Framework Preset** = `Other`.
   - Sửa `PROD_API_BASE` trong `FE/js/config.js` (hoặc thẻ `<meta name="landvista-api-base">`) thành domain HTTPS của API Gateway.
2. **Backend (`BE/`) lên VPS / Cloud Docker:**
   - Điền biến production trong `.env` (`CORS_ALLOWED_ORIGIN`, `FRONTEND_OAUTH2_REDIRECT_URL`, `JWT_SECRET`, `INTERNAL_API_KEY`, `DB_PASSWORD`, Google/Mail/Cloudinary keys).
   - Chạy:
     ```bash
     docker compose -f docker-compose.prod.yml up -d --build
     ```
3. **Google Cloud Console:**
   - Thêm domain Vercel vào *Authorized JavaScript origins* và `https://<api-domain>/login/oauth2/code/google` vào *Authorized redirect URIs*.


<!-- LANDVISTA_CLEAN_BASELINE -->
## Clean classroom release
Fresh local Docker volumes start with 24 illustrative available listings, 14 demo accounts, zero wallet balances, no VIP purchases or user interactions. Existing volumes are not overwritten at startup. See RELEASE-NOTES.md and demo/README.md.
