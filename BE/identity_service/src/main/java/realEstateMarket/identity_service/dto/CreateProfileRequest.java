package realEstateMarket.identity_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateProfileRequest {
    private String accountId;
    private String fullName;
    private String email;
    private String phoneNumber;
    private String avatarUrl;
}