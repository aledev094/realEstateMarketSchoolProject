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
    private String profileId;

    @Column(nullable = false, length = 255)
    private String title; // Tiêu đề tin đăng *

    @Column(name = "property_type", nullable = false, length = 50, updatable = false)
    private String propertyType; // Loại BĐS * # (Không thể sửa)

    // --- BẮT ĐẦU: CÁC TRƯỜNG MỚI THEO UI ---
    @Column(name = "pricing_method", nullable = false, length = 20)
    private String pricingMethod; // Cách nhập giá *: TOTAL (Tổng giá) hoặc PER_SQM (Giá/m2)

    @Column(nullable = false)
    private BigDecimal price; // Mức giá *

    @Column(name = "price_type", nullable = false, length = 20)
    private String priceType; // Hình thức giá *: FIXED (Cố định) hoặc NEGOTIABLE (Thương lượng)

    @Column(name = "frontage_width", nullable = false)
    private Double frontageWidth; // Chiều rộng mặt tiền *

    @Column(nullable = false)
    private Double area; // Tổng diện tích *
    // --- KẾT THÚC: CÁC TRƯỜNG MỚI THEO UI ---

    // VỊ TRÍ (Đánh dấu updatable = false để khóa sửa đổi theo UI #)
    @Column(name = "city", nullable = false, length = 100, updatable = false)
    private String city;

    @Column(name = "district", nullable = false, length = 100, updatable = false)
    private String district;

    @Column(name = "ward", nullable = false, length = 100, updatable = false)
    private String ward;

    @Column(name = "street", nullable = false, length = 255)
    private String street; // Địa chỉ cụ thể *

    @Column(columnDefinition = "TEXT")
    private String description; // Mô tả chi tiết (Tùy chọn)

    // CÁC TRƯỜNG TÙY CHỌN KHÁC (Giữ lại cho tương lai)
    @Column(name = "bedrooms")
    private Integer bedrooms;

    @Column(name = "bathrooms")
    private Integer bathrooms;

    @Column(name = "direction", length = 20)
    private String direction;

    @Column(name = "legal_status", length = 100)
    private String legalStatus;

    @Column(name = "is_furnished")
    private Boolean isFurnished;

    @Column(name = "latitude")
    private Double latitude;

    @Column(name = "longitude")
    private Double longitude;

    @Column(length = 20)
    private String status;

    @Column(columnDefinition = "TEXT")
    private String moderationReason; // PENDING, AVAILABLE, SOLD, HIDDEN

    @Column(name = "is_verified_by_admin")
    private Boolean isVerifiedByAdmin;

    @Column(name = "priority_until")
    private LocalDateTime priorityUntil;

    @Column(name = "planning_warning", nullable = false)
    private Boolean planningWarning = false;

    @Column(name = "planning_note", length = 500)
    private String planningNote;

    @Column(name = "matched_zone_id", length = 36)
    private String matchedZoneId;

    @Column(name = "expires_at")
    private LocalDateTime expiresAt;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
        if (this.status == null) this.status = "PENDING"; // Đợi duyệt
        if (this.isVerifiedByAdmin == null) this.isVerifiedByAdmin = false;
    }

    @PreUpdate
    protected void onUpdate() { this.updatedAt = LocalDateTime.now(); }
}