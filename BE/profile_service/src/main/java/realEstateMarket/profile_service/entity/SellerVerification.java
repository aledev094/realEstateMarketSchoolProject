package realEstateMarket.profile_service.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "seller_verifications")
@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class SellerVerification {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    @Column(length = 36, updatable = false, nullable = false)
    private String id;

    @Column(name = "profile_id", nullable = false, length = 36)
    private String profileId;

    @Column(name = "id_card_front_url", nullable = false, length = 500)
    private String idCardFrontUrl; // Ảnh CMND/CCCD mặt trước

    @Column(name = "id_card_back_url", nullable = false, length = 500)
    private String idCardBackUrl; // Ảnh CMND/CCCD mặt sau

    @Column(name = "id_card_number", nullable = false, length = 20)
    private String idCardNumber;

    @Column(name = "selfie_url", nullable = false, length = 500)
    private String selfieUrl;

    @Column(length = 20)
    private String status; // PENDING (Chờ duyệt), APPROVED (Đã duyệt), REJECTED (Từ chối)

    @Column(name = "admin_feedback", columnDefinition = "TEXT")
    private String adminFeedback; // Lời nhắn từ Admin nếu bị từ chối

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = this.createdAt;
        if (this.status == null) this.status = "PENDING";
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}