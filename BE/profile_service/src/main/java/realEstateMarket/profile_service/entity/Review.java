package realEstateMarket.profile_service.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "reviews",
        uniqueConstraints = {
                // Ràng buộc "Chỉ được 1 lần": Mỗi Buyer chỉ được review một Seller duy nhất 1 lần
                @UniqueConstraint(
                        name = "uk_reviewer_target",
                        columnNames = {"reviewer_profile_id", "target_profile_id"}
                )
        }
)
@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class Review {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    @Column(length = 36, updatable = false, nullable = false)
    private String id;

    @Column(name = "reviewer_profile_id", nullable = false, length = 36)
    private String reviewerProfileId;

    @Column(name = "target_profile_id", nullable = false, length = 36)
    private String targetProfileId;

    // Bổ sung: Bắt buộc phải gắn với một Bất động sản cụ thể đã giao dịch/gặp mặt
    @Column(name = "property_id", nullable = false, length = 36)
    private String propertyId;

    @Column(nullable = false)
    private Integer rating;

    @Column(columnDefinition = "TEXT")
    private String comment;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}