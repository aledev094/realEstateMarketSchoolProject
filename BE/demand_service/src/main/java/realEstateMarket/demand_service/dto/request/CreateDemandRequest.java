package realEstateMarket.demand_service.dto.request;

import jakarta.validation.constraints.NotBlank;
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
public class CreateDemandRequest {

    @NotBlank(message = "Tiêu đề không được để trống")
    private String title;

    private String description;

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

    private LocalDateTime expiresAt;
}
