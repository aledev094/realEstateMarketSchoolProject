package realEstateMarket.demand_service.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DemandResponse {
    private String id;
    private String profileId;
    private String posterAccountId;
    private LocalDateTime updatedAt;
    private String posterName;
    private String posterAvatar;

    private String title;
    private String description;

    private String purchasePurpose;

    private String purchaseTimeframe;

    private String legalRequirement;

    private Double minFrontage;

    private String roadAccess;

    private String locationNote;

    private String priorityCriteria;



    private BigDecimal minPrice;
    private BigDecimal maxPrice;
    private String formattedPrice;

    private String desiredPropertyType;
    private String desiredCity;
    private String desiredDistrict;
    private String desiredWard;
    private String fullLocation;

    private Double minArea;
    private Double maxArea;

    private Integer desiredBedrooms;
    private Integer desiredBathrooms;

    private String status;
    private String moderationReason; // ACTIVE, MATCHED, CLOSED
    private LocalDateTime createdAt;
    private LocalDateTime expiresAt;

    private Long proposalsCount;
}
