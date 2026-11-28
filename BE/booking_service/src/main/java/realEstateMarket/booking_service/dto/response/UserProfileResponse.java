package realEstateMarket.booking_service.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserProfileResponse {
    private String id;
    private String accountId;
    private String fullName;
    @com.fasterxml.jackson.annotation.JsonAlias("phone")
    private String phoneNumber;
    private String avatarUrl;
    private String kycStatus;
}
