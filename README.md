# LandVista - Sàn Giao Dịch & Quản Lý Bất Động Sản (Real Estate Market)

Dự án môn học xây dựng nền tảng kết nối, kiểm duyệt pháp lý sổ đỏ và giao dịch bất động sản trực tuyến **LandVista**. Hệ thống hỗ trợ đầy đủ các vai trò: Quản trị viên (Admin), Người bán đất (Seller - đã xác minh CCCD), Người mua (Buyer) và Người dùng chờ cấp quyền.

---

## 🚀 HƯỚNG DẪN KHỞI CHẠY DỰ ÁN

Dự án hỗ trợ 2 chế độ khởi chạy:
1. **Chế độ 1: Khởi chạy nhanh Frontend (Khuyên dùng cho Giảng viên / Người chấm bài / Bạn học test nhanh UI & Nghiệp vụ)**: Không cần cài đặt bất kỳ công cụ nặng nào (không cần Java/Docker), chạy ngay trong 10 giây.
2. **Chế độ 2: Khởi chạy trọn bộ Microservices Backend (Spring Boot + MySQL + RabbitMQ)**.

---

### 🌟 CÁCH 1: KHỞI CHẠY NHANH FRONTEND (Không cần cài đặt)

Toàn bộ nghiệp vụ, phân quyền (RBAC), kiểm duyệt bài đăng, duyệt CCCD, đăng bài có upload ảnh từ máy tính, bộ lọc địa lý 3 cấp và đặt lịch hẹn đều đã được tích hợp cơ chế mô phỏng dữ liệu thông minh (**Mock & LocalStorage Sync**).

#### Các bước thực hiện:
1. Tải source code từ Git về máy.
2. Mở thư mục `FE/` và thực hiện 1 trong 2 cách:
   - **Cách đơn giản nhất**: Nhấp đúp chuột trực tiếp vào file `FE/index.html` để mở trên trình duyệt (Chrome, Edge, Firefox, Cốc Cốc).
   - **Cách chuyên nghiệp**: Mở thư mục bằng VS Code, nhấp chuột phải vào `FE/index.html` chọn **Open with Live Server** (cổng mặc định `http://127.0.0.1:5500/FE/index.html`).

#### 🔑 Danh sách tài khoản kiểm thử có sẵn:

| Vai trò | Email đăng nhập | Mật khẩu | Quyền hạn & Chức năng kiểm thử |
| :--- | :--- | :--- | :--- |
| **Quản trị viên (Admin)** | `admin@landvista.com` | `123456` | Toàn quyền Bảng điều khiển quản trị (`admin.html`): Duyệt/Từ chối cấp quyền người bán (KYC CCCD), Duyệt/Từ chối tin bán đất mới đăng, Tạm gỡ & Khôi phục tin, Quản lý tài khoản. Menu avatar có chức năng Đăng xuất theo chuẩn thiết kế. |
| **Người bán đã xác minh (Seller)** | `minhanh.nguyen@gmail.com` | `123456` | Đại diện: **Nguyễn Thị Minh Anh** (Chủ đất Đà Nẵng). Đầy đủ quyền Đăng tin bán đất (`post-property.html`), có thể tải ảnh thực từ máy tính, quản lý bài đăng, xem hồ sơ người bán. |
| **Người dùng chờ duyệt (Pending)** | `tranthib@gmail.com` | `123456` | Đại diện: **Trần Thị Bình**. Tài khoản gửi hồ sơ xác thực CCCD `XN-0105`. Được Admin duyệt hoặc từ chối trên trang Quản trị. |
| **Người mua (Buyer)** | `lequanc@gmail.com` | `123456` | Đại diện: **Lê Quân Cường**. Lọc đất theo Tỉnh/Quận/Phường, xem chi tiết bài đăng, đặt lịch gặp mặt với chủ đất, gửi yêu cầu tìm đất (`post-demand.html`). |

---

### ⚙️ CÁCH 2: KHỞI CHẠY TRỌN BỘ BACKEND MICROSERVICES

Nếu muốn chạy toàn bộ hệ thống phân tán Spring Boot phía máy chủ:

#### 1. Yêu cầu hệ thống:
- **Java**: JDK 17 trở lên.
- **Maven**: Phiên bản 3.8+.
- **Database**: MySQL Server 8.0 (hoặc Docker).

#### 2. Cài đặt Cơ sở dữ liệu:
- Chạy MySQL ở cổng **`3307`** (theo cấu hình mặc định trong file `application.yml` của các dịch vụ).
- Đăng nhập MySQL và chạy toàn bộ nội dung file script:
  ```bash
  mysql -u root -p -P 3307 < init_dbs.sql
  ```
  *(Script sẽ tự động khởi tạo các database riêng biệt: `identity_db`, `profile_db`, `property_db`, `booking_db`, `demand_db`, `notification_db`, `payment_db` cùng dữ liệu mẫu ban đầu).*

- *Nếu dùng Docker*:
  ```bash
  docker compose up -d
  ```

#### 3. Thứ tự khởi chạy các dịch vụ (Rất quan trọng):
Do kiến trúc Microservices phụ thuộc vào Service Discovery và Gateway, hãy mở từng terminal và chạy lệnh `mvn spring-boot:run` theo đúng thứ tự sau:

1. **Khởi động Eureka Service Discovery (Port 8761)**:
   ```bash
   cd BE/discovery-server
   mvn spring-boot:run
   ```
   *(Kiểm tra Eureka Dashboard tại: `http://localhost:8761`)*

2. **Khởi động API Gateway (Port 8888)**:
   ```bash
   cd BE/api-gateway
   mvn spring-boot:run
   ```

3. **Khởi động các Microservices nghiệp vụ**:
   - `BE/identity_service` (Xác thực tài khoản & JWT - Port 8081)
   - `BE/profile_service` (Hồ sơ người dùng & KYC - Port 8082)
   - `BE/property_service` (Quản lý bài đăng & Kiểm duyệt BĐS - Port 8083)
   - `BE/booking_service` (Quản lý lịch hẹn xem đất - Port 8084)
   - `BE/demand_service` (Đăng tin nhu cầu tìm đất - Port 8085)
   - `BE/payment_service` (Ví điện tử, nạp tiền, mua gói VIP & thanh toán phí đăng bài - Port 8086)
   - `BE/notification_service` (Hệ thống thông báo đẩy & thông báo nội bộ - Port 8087)

---

## 📁 CẤU TRÚC THƯ MỤC DỰ ÁN

```
realEstateMarketSchoolProject/
├── BE/                           # Mã nguồn Backend (Spring Boot Microservices)
│   ├── api-gateway/              # Cổng trung tâm định tuyến & phân giải request
│   ├── discovery-server/         # Netflix Eureka Discovery Server
│   ├── identity_service/         # Dịch vụ đăng ký, đăng nhập, cấp phát Token
│   ├── profile_service/          # Quản lý thông tin cá nhân & hồ sơ xác thực
│   ├── property_service/         # Quản lý bài đăng, media ảnh, kiểm duyệt tin bán
│   ├── booking_service/          # Đặt lịch hẹn và giao dịch xem đất thực tế
│   ├── demand_service/           # Đăng tin và khớp nối nhu cầu cần mua đất
│   ├── notification_service/     # Dịch vụ thông báo (RabbitMQ Event Driven)
│   └── payment_service/          # Cổng thanh toán (mô phỏng)
├── FE/                           # Giao diện Frontend (HTML5, Modern CSS, Vanilla JS)
│   ├── index.html                # Trang chủ sàn giao dịch LandVista
│   ├── admin.html                # Bảng điều khiển quản trị viên
│   ├── admin-kyc-detail.html     # Màn hình xét duyệt CCCD người bán của Admin
│   ├── admin-history.html        # Lịch sử kiểm duyệt
│   ├── property-detail.html      # Chi tiết bất động sản & Đặt lịch hẹn
│   ├── post-property.html        # Đăng tin bán đất (Hỗ trợ upload ảnh từ máy)
│   ├── post-demand.html          # Đăng nhu cầu cần tìm đất
│   ├── search.html               # Tìm kiếm và bộ lọc đa tiêu chí
│   ├── profile.html              # Quản lý thông tin cá nhân & tin đăng
│   ├── css/                      # Bảng màu, typography (Be Vietnam Pro), giao diện hiện đại
│   ├── js/                       # Logic xử lý, xác thực, gọi API & Mock Fallback
│   └── pictures/                 # Tài nguyên hình ảnh, avatar, banner
├── docker-compose.yml            # Khởi tạo container MySQL & RabbitMQ
├── init_dbs.sql                  # Script khởi tạo cơ sở dữ liệu và bảng mẫu
└── README.md                     # Tài liệu hướng dẫn sử dụng và khởi chạy
```

---

## 💡 ĐẶC ĐIỂM NỔI BẬT ĐÃ HOÀN THIỆN
1. **Thiết kế chuẩn Figma & UI Hiện đại**: Hệ thống thẻ bài đăng hiển thị đúng loại đất (Đất thổ cư, Nhà phố, Đất nông nghiệp...) ở góc phải thay vì hiển thị trạng thái gây nhầm lẫn.
2. **Avatar Dropdown & Đăng xuất**: Menu người dùng dạng dropdown tròn viền xanh kèm mũi tên sổ xuống theo đúng mẫu thiết kế, tích hợp đầy đủ popup xác nhận đăng xuất cho mọi tài khoản bao gồm cả Admin.
3. **Đồng bộ giao diện Admin**: Nút bấm thao tác bảng được đồng bộ theo đúng thứ tự logic (`[Gỡ tin / Duyệt tin / Lý do]` trước, `[Xem tin]` luôn ở sau cùng).
4. **Quy trình Từ chối tin & KYC chuẩn xác**: Khi Admin từ chối, trạng thái cập nhật ngay thành nhãn đỏ `Đã từ chối` / `Bị từ chối`, đồng thời hệ thống tự động ngăn chặn tình trạng bắn trùng lặp thông báo về chuông người dùng.
