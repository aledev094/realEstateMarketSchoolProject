package realEstateMarket.property_service.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "properties")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Property {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(length = 36, updatable = false, nullable = false)
    private String id;

    @Column(name = "profile_id", nullable = false, length = 36)
    private String profileId; // Liên kết với người đăng bài (bên Profile Service)

    @Column(nullable = false, length = 255)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false)
    private BigDecimal price;

    @Column(nullable = false)
    private Double area; // Diện tích (m2)

    @Column(name = "property_type", length = 50)
    private String propertyType; // APARTMENT, HOUSE, LAND...

    @Column(name = "bedrooms")
    private Integer bedrooms;

    @Column(name = "bathrooms")
    private Integer bathrooms;

    @Column(name = "direction", length = 20)
    private String direction; // Đông, Tây, Nam, Bắc...

    @Column(name = "legal_status", length = 100)
    private String legalStatus; // Sổ đỏ, Sổ hồng, Hợp đồng...

    @Column(name = "is_furnished")
    private Boolean isFurnished;

    @Column(name = "city", length = 100)
    private String city;

    @Column(name = "district", length = 100)
    private String district;

    @Column(name = "ward", length = 100)
    private String ward;

    @Column(name = "street", length = 255)
    private String street;

    @Column(name = "latitude")
    private Double latitude; // Tọa độ Google Maps

    @Column(name = "longitude")
    private Double longitude;

    @Column(length = 20)
    private String status; // PENDING, AVAILABLE, SOLD, HIDDEN
    // Thêm trường "Tóm tắt mô tả"
    @Column(name = "summary_description", length = 500)
    private String summaryDescription;

    @Column(name = "is_verified_by_admin")
    private Boolean isVerifiedByAdmin; // true/false

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
        if (this.status == null) this.status = "PENDING";
    }

    @PreUpdate
    protected void onUpdate() { this.updatedAt = LocalDateTime.now(); }
}