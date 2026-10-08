package realEstateMarket.profile_service.dto.request;

import lombok.Data;

@Data
public class VerificationRequest {
    private String profileId;
    private String idCardNumber;
    private String idCardFrontUrl;
    private String idCardBackUrl;
    private String selfieUrl;
}