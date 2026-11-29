package realEstateMarket.property_service.dto.response;

import lombok.Data;

@Data
public class UserProfileResponse {
    private String id;          // Đây chính là profileId ta cần
    private String accountId;
    private String fullName;
    private String kycStatus;
    private String accountTier;
    private Integer maxPostLimit;
    private Integer postDurationDays;
}
