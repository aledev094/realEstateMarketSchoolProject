package realEstateMarket.property_service.dto.request;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class UpdatePropertyRequest {
    // Không có propertyType, city, district, ward vì UI khóa không cho sửa
    private String title;
    private String pricingMethod;
    private BigDecimal price;
    private String priceType;
    private Double frontageWidth;
    private Double area;
    private String street;
    private Double latitude;
    private Double longitude;
    private String description;
    private String status; // Cho phép đổi trạng thái (ví dụ: từ AVAILABLE sang SOLD)
}