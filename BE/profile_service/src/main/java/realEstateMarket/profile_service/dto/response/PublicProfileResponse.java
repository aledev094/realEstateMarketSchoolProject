package realEstateMarket.profile_service.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PublicProfileResponse {
    private String id;
    private String accountId;
    private String fullName;
    private String avatarUrl;
    private String bio;
    private String accountTier;
    private String kycStatus;
    private LocalDateTime createdAt;
}
