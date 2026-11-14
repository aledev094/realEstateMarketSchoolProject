package realEstateMarket.demand_service.dto.request;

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
public class UpdateDemandRequest {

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

    private String desiredPropertyType;

    private String desiredCity;

    private String desiredDistrict;

    private String desiredWard;

    private Double minArea;

    private Double maxArea;

    private Integer desiredBedrooms;

    private Integer desiredBathrooms;

    private String status; // ACTIVE, MATCHED, CLOSED

    private LocalDateTime expiresAt;
}
