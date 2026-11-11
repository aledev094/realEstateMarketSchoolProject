package realEstateMarket.booking_service.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateBookingStatusRequest {

    @NotBlank(message = "Trạng thái không được để trống")
    private String status; // CONFIRMED, ACCEPTED, REJECTED, CANCELLED, COMPLETED

    private String resultFeedback; // Lý do từ chối hoặc ghi chú sau buổi gặp
}
