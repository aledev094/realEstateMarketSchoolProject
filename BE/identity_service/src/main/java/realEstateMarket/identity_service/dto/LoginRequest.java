package realEstateMarket.identity_service.dto;

import lombok.Data;

@Data
public class LoginRequest {
    private String loginIdentifier;
    private String password;
}