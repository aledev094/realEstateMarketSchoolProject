package realEstateMarket.demand_service.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "demands")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Demand {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(length = 36, updatable = false, nullable = false)
    private String id;

    @Column(name = "profile_id", nullable = false, length = 36)
    private String profileId;

    @Column(name = "title", length = 255)
    private String title;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "min_price")
    private BigDecimal minPrice;

    @Column(name = "max_price")
    private BigDecimal maxPrice;

    @Column(name = "desired_property_type", length = 50)
    private String desiredPropertyType; // ĐẤT THỔ CƯ, NHÀ PHỐ, BIỆT THỰ, CĂN HỘ...

    @Column(name = "desired_city", length = 100)
    private String desiredCity; // Tỉnh/Thành phố kỳ vọng

    @Column(name = "desired_district", length = 100)
    private String desiredDistrict; // Quận/Huyện kỳ vọng

    @Column(name = "desired_ward", length = 100)
    private String desiredWard; // Phường/Xã kỳ vọng

    @Column(name = "min_area")
    private Double minArea;

    @Column(name = "max_area")
    private Double maxArea;

    @Column(name = "desired_bedrooms")
    private Integer desiredBedrooms;

    @Column(name = "desired_bathrooms")
    private Integer desiredBathrooms;

    @Column(length = 20)
    private String status; // ACTIVE, MATCHED, CLOSED

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "expires_at")
    private LocalDateTime expiresAt; // Hệ thống sẽ check trường này để tự đóng bài

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.status == null) this.status = "ACTIVE";
    }
}
