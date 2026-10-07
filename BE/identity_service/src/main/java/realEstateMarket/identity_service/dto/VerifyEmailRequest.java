package realEstateMarket.identity_service.dto;

import lombok.Data;

@Data
public class VerifyEmailRequest {
    private String tokenCode;
}