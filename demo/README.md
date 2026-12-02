# LandVista - dữ liệu phát hành sạch

Chỉ dùng cho MySQL Docker nội bộ của đồ án. `init_dbs.sql` khởi tạo volume mới với cùng dữ liệu sạch như `demo/demo-data.sql`. Không chạy SQL khởi tạo trực tiếp trên database đang dùng.

- 24 tin mô phỏng đang bán, 72 hình minh họa, 14 tài khoản demo. Giữ 5 người bán đã xác minh cùng 5 hồ sơ KYC giả lập tối thiểu để các tin có chủ đăng hợp lệ. Không có hồ sơ KYC chờ duyệt; các ứng viên bắt đầu chưa xác minh.
- Tất cả ví 0 VND; tất cả tài khoản FREE (ADMIN vẫn có quyền quản trị); không có VIP, giao dịch, lịch hẹn, thông báo, yêu thích, đánh giá, bình luận, tố cáo, nhu cầu mua hoặc đề xuất. Không có ưu tiên VIP trên các tin mẫu. Tin mẫu được tạo sẵn, không tính là thao tác người dùng; nếu người bán đã vượt hạn mức FREE, cần nâng cấp hoặc giảm số tin trước khi đăng thêm.
- Tài khoản và mật khẩu demo gốc giữ nguyên khi reset; tài khoản mới dùng hash admin demo. Khi cài volume mới, dùng mật khẩu demo của init SQL gốc. Danh sách tài khoản: `demo-accounts.csv`.
- Hình ảnh và tọa độ chỉ minh họa, không phải tin rao hoặc giấy tờ thật. Tên địa bàn theo danh mục ứng dụng.
- Dừng thao tác trên web và điện thoại, đăng xuất trước reset. Script từ chối tài khoản ngoài whitelist, sao lưu 7 schema vào `~/LVBackups/Demo-*/database-before.sql` trước khi thay đổi. Không commit hoặc chia sẻ backup. Không reset database thật.
- Từ thư mục gốc, chạy `powershell -NoProfile -ExecutionPolicy Bypass -File .\Reset-LandVistaDemo.ps1 -ResetDemo` để reset. Bỏ `-ResetDemo` để kiểm tra preflight; dùng `-VerifyClean` để kiểm tra baseline không ghi dữ liệu. Sau reset hãy xóa dữ liệu website local trên trình duyệt hoặc dùng cửa sổ InPrivate, đăng nhập lại. Không thao tác trước khi kiểm tra baseline và chuẩn bị Git.
- Kết quả báo cáo là ảnh và kết quả kiểm thử trước reset, không phải trạng thái phát hành.
