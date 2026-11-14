package realEstateMarket.demand_service.dto.request;

import jakarta.validation.constraints.*;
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
    @Size(max = 255)
    private String title;

    @NotBlank(message = "Vui lòng điền đầy đủ thông tin bắt buộc")
    private String description;

    @NotBlank(message = "Vui lòng điền đầy đủ thông tin bắt buộc")
    private String purchasePurpose;

    @NotBlank(message = "Vui lòng điền đầy đủ thông tin bắt buộc")
    private String purchaseTimeframe;

    private String legalRequirement;

    @Positive(message = "Diện tích/mặt tiền phải lớn hơn 0")
    private Double minFrontage;

    private String roadAccess;

    private String locationNote;

    private String priorityCriteria;



    private BigDecimal minPrice;

    @NotNull(message = "Vui lòng nhập tài chính tối đa")
    @DecimalMin(value = "0", inclusive = false, message = "Tài chính phải lớn hơn 0")
    private BigDecimal maxPrice;

    @NotBlank(message = "Vui lòng điền đầy đủ thông tin bắt buộc")
    private String desiredPropertyType;

    @NotBlank(message = "Vui lòng điền đầy đủ thông tin bắt buộc")
    private String desiredCity;

    private String desiredDistrict;

    private String desiredWard;

    @Positive(message = "Diện tích/mặt tiền phải lớn hơn 0")
    private Double minArea;

    @Positive(message = "Diện tích/mặt tiền phải lớn hơn 0")
    private Double maxArea;

    private Integer desiredBedrooms;

    private Integer desiredBathrooms;

    private LocalDateTime expiresAt;
}
