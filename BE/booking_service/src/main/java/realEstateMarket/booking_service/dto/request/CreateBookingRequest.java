package realEstateMarket.booking_service.dto.request;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateBookingRequest {
    @jakarta.validation.constraints.Size(max=36)
    private String requestId;

    private String propertyId; // Có thể null nếu hẹn từ bài đăng tìm kiếm

    private String demandId;   // Có thể null nếu hẹn từ bài đăng bán BĐS

    @NotBlank(message = "Mã người nhận cuộc hẹn không được để trống")
    private String sellerProfileId;

    @NotNull(message = "Thời gian hẹn gặp không được để trống")
    @Future(message = "Thời gian hẹn phải ở tương lai")
    private LocalDateTime appointmentTime;

    private String meetingLocation; // Địa điểm gặp mặt trực tiếp

    private String meetingLink;     // Link gặp mặt online nếu có

    private String notes;           // Lời nhắn gửi kèm
}
