package realEstateMarket.demand_service.dto.response;

import com.fasterxml.jackson.annotation.JsonAlias;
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
    @JsonAlias("phone")
    private String phoneNumber;
    private String avatarUrl;
    private String kycStatus;
}
