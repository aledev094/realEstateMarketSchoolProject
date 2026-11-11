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
public class BookingResponse {
    private String id;
    private String propertyId;
    private String demandId;

    private String buyerProfileId;
    private String buyerName;
    private String buyerPhoneNumber;
    private String buyerAvatar;

    private String sellerProfileId;
    private String sellerName;
    private String sellerPhoneNumber;
    private String sellerAvatar;

    private LocalDateTime appointmentTime;
    private String status; // PENDING, CONFIRMED (ACCEPTED), REJECTED, CANCELLED, COMPLETED
    private String notes;
    private String meetingLink;
    private String meetingLocation;
    private String resultFeedback;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
