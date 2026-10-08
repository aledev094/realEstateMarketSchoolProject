package realEstateMarket.profile_service.dto.response;

import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Builder
public class VerificationResponse {
    private String id;
    private String profileId;
    private String idCardNumber;
    private String idCardFrontUrl;
    private String idCardBackUrl;
    private String selfieUrl;
    private String status;
    private String adminFeedback;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}