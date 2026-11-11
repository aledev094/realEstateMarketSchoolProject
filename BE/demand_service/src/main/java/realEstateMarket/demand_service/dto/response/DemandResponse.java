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
    private String posterName;
    private String posterAvatar;

    private String title;
    private String description;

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

    private String status; // ACTIVE, MATCHED, CLOSED
    private LocalDateTime createdAt;
    private LocalDateTime expiresAt;

    private Long proposalsCount;
}
