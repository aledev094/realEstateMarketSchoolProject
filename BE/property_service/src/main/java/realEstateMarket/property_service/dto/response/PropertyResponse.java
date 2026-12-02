package realEstateMarket.property_service.dto.response;

import lombok.Builder;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class PropertyResponse {
    private String id;
    private String profileId;
    private String title;
    private String propertyType;
    private String pricingMethod;
    private BigDecimal price;
    private String priceType;
    private Double frontageWidth;
    private Double area;
    private String city;
    private String district;
    private String ward;
    private String street;
    private Double latitude;
    private Double longitude;
    private String description;
    private String direction;
    private String legalStatus;
    private Integer bedrooms;
    private Integer bathrooms;
    private String status;
    private String moderationReason;
    private Boolean isVerifiedByAdmin;
    private LocalDateTime priorityUntil;
    private LocalDateTime expiresAt;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    // Danh sách ảnh đi kèm bài đăng
    private List<ImageResponse> images;
    private List<DocumentResponse> documents;

    @Data
    @Builder
    public static class DocumentResponse {
        private String id;
        private String name;
        private String documentUrl;
        private String contentType;
        private long size;
    }

    @Data
    @Builder
    public static class ImageResponse {
        private String id;
        private String imageUrl;
        private boolean isThumbnail;
    }
}
