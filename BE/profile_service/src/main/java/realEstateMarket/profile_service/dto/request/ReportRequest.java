package realEstateMarket.profile_service.dto.request;

import lombok.Data;

@Data
public class ReportRequest {
    private String reporterProfileId;
    private String reportedEntityId;
    private String reportType; // PROPERTY hoặc USER
    private String reason;
}