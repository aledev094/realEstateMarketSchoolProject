package realEstateMarket.booking_service.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CanReviewResponse {
    private boolean canReview;
    private String appointmentId;
    private String reviewerProfileId;
    private String targetProfileId;
    private String appointmentStatus;
    private LocalDateTime appointmentTime;
    private String message;
}
