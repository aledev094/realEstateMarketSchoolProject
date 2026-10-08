package realEstateMarket.profile_service.dto.request;

import lombok.Data;

@Data
public class AdminVerificationRequest {
    private String status; // Lên Frontend sẽ truyền "APPROVED" hoặc "REJECTED"
    private String adminFeedback; // Lý do từ chối (nếu có)
}