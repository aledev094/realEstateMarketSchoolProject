package realEstateMarket.identity_service.dto;

import lombok.Data;

@Data
public class ResetPasswordRequest {
    private String tokenCode;
    private String newPassword;
}