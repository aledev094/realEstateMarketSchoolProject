package realEstateMarket.identity_service.dto;

import lombok.Data;

@Data
public class ChangeEmailRequest {
    private String currentEmail; // Email hiện tại đang đăng nhập
    private String password;     // Mật khẩu để xác minh chính chủ
    private String newEmail;     // Email mới muốn đổi
}