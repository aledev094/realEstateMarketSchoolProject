package realEstateMarket.property_service.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "property_comments")
@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class PropertyComment {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(length = 36, updatable = false, nullable = false)
    private String id;

    @Column(name = "property_id", nullable = false, length = 36)
    private String propertyId; // ID của bài đăng bất động sản

    @Column(name = "profile_id", nullable = false, length = 36)
    private String profileId; // ID của người để lại bình luận (Buyer/User)

    @Column(columnDefinition = "TEXT", nullable = false)
    private String content; // Nội dung bình luận

    @Column(name = "rating")
    private Integer rating; // (Tùy chọn) Đánh giá số sao từ 1-5 cho bài đăng

    // Phục vụ cho "tương tác cảm xúc"
    @Column(name = "likes_count")
    private Integer likesCount;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
        if (this.likesCount == null) this.likesCount = 0;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}