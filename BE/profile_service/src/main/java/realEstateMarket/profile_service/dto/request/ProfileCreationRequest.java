package realEstateMarket.profile_service.dto.request;

import lombok.*;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProfileCreationRequest {
    private String accountId;
    private String fullName;
    private String phoneNumber;
    private String email;
}