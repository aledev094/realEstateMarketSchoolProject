package realEstateMarket.profile_service.dto.response;

import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProfileResponse {
    private String id;
    private String accountId;
    private String email;
    private String fullName;
    private String phone;
    private String avatarUrl;
    private LocalDate dateOfBirth;
    private String bio;
    private String accountTier;
    private Integer maxPostLimit;
    private Integer postDurationDays;
    private String kycStatus;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}