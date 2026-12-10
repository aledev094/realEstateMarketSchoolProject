# Hướng dẫn chạy dự án LandVista (Local & Production)

> **Lưu ý chung:** Luôn mở **Docker Desktop** trước khi chạy dù ở chế độ Local hay Production.  
> Không chạy song song cả 2 chế độ cùng lúc vì đều dùng cổng `8080` của API Gateway.

---

## 1. Chạy môi trường LOCAL (phát triển / test dữ liệu mẫu)

### Bước 1: Nếu trước đó đang bật cụm Docker Production thì tắt đi trước
```powershell
docker compose --env-file .env.prod -f docker-compose.prod.yml down
```

### Bước 2: Tắt các tiến trình Java Backend cũ (nếu có)
```powershell
Get-CimInstance Win32_Process -Filter "Name='java.exe'" | Where-Object { $_.CommandLine -match 'realEstateMarket|spring-boot|eureka|gateway' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
```

### Bước 3: Khởi động Backend Local + API Gateway
```powershell
.\Start-LocalBackend.ps1 -WithGateway
```

### Bước 4: Mở Frontend
- Mở `FE/index.html` bằng **Live Server** (`http://127.0.0.1:5500/FE/index.html`).

---

## 2. Chạy môi trường PRODUCTION (Docker Compose + `.env.prod`)

### Bước 1: Tắt các tiến trình Java Local (nếu đang chạy)
```powershell
Get-CimInstance Win32_Process -Filter "Name='java.exe'" | Where-Object { $_.CommandLine -match 'realEstateMarket|spring-boot|eureka|gateway' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
```

### Bước 2: Khởi động cụm Docker Production
- Chạy bình thường (khi đã build image sẵn):
```powershell
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d
```
- Nếu có sửa code Backend và cần build lại image:
```powershell
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build
```
- Kiểm tra trạng thái các container:
```powershell
docker ps
```

### Bước 3: Nâng quyền tài khoản Admin lần đầu (vì DB Production ban đầu trống)
1. Mở web (`http://127.0.0.1:5500/FE/index.html`) → **Đăng ký** 1 tài khoản bằng email thật của bạn.
2. Chạy lệnh nâng quyền `ADMIN` (thay `email_cua_ban@gmail.com` bằng email vừa đăng ký, và nhập `DB_ROOT_PASSWORD` trong file `.env.prod` khi được hỏi):
```powershell
docker exec -it landvista-mysql mysql -uroot -p -e "UPDATE realestate_identity.accounts SET role = 'ADMIN', status = 'ACTIVE' WHERE email = 'email_cua_ban@gmail.com';"
```
3. **Đăng xuất → Đăng nhập lại** trên web để nhận token quyền `ADMIN`.

### Bước 4: Mở link online lúc báo cáo (tùy chọn, dùng Cloudflare Tunnel + Vercel)
1. Mở tunnel public trỏ vào API Gateway cổng `8080`:
```powershell
cloudflared tunnel --url http://localhost:8080
```
2. Copy URL `https://...trycloudflare.com` nhận được:
   - Điền vào `CORS_ALLOWED_ORIGIN` trong `.env.prod` (là URL Vercel của FE) rồi chạy lại `docker compose --env-file .env.prod -f docker-compose.prod.yml up -d api-gateway`.
   - Điền URL tunnel vào `PROD_API_BASE` trong `FE/js/config.js` khi deploy thư mục `FE/` lên Vercel.

---

## 3. Lưu ý về dữ liệu & file môi trường
- **Dữ liệu Local** lưu trong volume `mysql-data`; **Dữ liệu Production** lưu riêng trong volume `mysql-prod-data` (không đè lên nhau).
- File `.env` (local) và `.env.prod` (production) đã được `.gitignore` chặn, **không bao giờ bị push lên GitHub**.
- Khi xóa bài lưu tạm cũ trên trình duyệt (nếu cần đồng bộ với DB), mở **F12 → Console** trên trình duyệt và chạy:
```js
localStorage.removeItem('landvista_custom_properties');
location.reload();
```
