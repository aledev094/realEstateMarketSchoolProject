package realEstateMarket.identity_service.dto;

import lombok.Data;

@Data
public class TokenRefreshRequest {
    private String refreshToken;
}