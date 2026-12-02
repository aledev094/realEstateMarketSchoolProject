package realEstateMarket.property_service.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class CreatePropertyRequest {

    @NotBlank(message = "Tiêu đề không được để trống")
    private String title;

    @NotBlank(message = "Loại bất động sản không được để trống")
    private String propertyType;

    @NotBlank(message = "Cách nhập giá không được để trống")
    private String pricingMethod;

    @NotNull(message = "Mức giá không được để trống")
    private BigDecimal price;

    @NotBlank(message = "Hình thức giá không được để trống")
    private String priceType;

    @NotNull(message = "Chiều rộng mặt tiền không được để trống")
    private Double frontageWidth;

    @NotNull(message = "Tổng diện tích không được để trống")
    private Double area;

    @NotBlank(message = "Tỉnh/Thành phố không được để trống")
    private String city;

    @NotBlank(message = "Quận/Huyện không được để trống")
    private String district;

    @NotBlank(message = "Phường/Xã không được để trống")
    private String ward;

    @NotBlank(message = "Địa chỉ cụ thể không được để trống")
    private String street;
    private Double latitude;
    private Double longitude;

    private String description;
    private String direction;
    private String legalStatus;
    private Integer bedrooms;
    private Integer bathrooms;
}