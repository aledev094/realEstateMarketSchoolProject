package realEstateMarket.identity_service.dto;

import lombok.Data;

@Data
public class RegisterRequest {
    private String fullName;
    private String phoneNumber;
    private String email;
    private String password;
    private String role; // Mặc định có thể truyền là "USER"
}