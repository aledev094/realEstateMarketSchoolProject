package realEstateMarket.notification_service.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "notifications")
@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(length = 36, updatable = false, nullable = false)
    private String id;

    @Column(name = "account_id", nullable = false, length = 36)
    private String accountId; // Người nhận thông báo

    @Column(nullable = false, length = 255)
    private String title; // Ví dụ: "Có lịch hẹn xem nhà mới!"

    @Column(columnDefinition = "TEXT", nullable = false)
    private String message;

    @Column(name = "is_read", nullable = false)
    private boolean read;

    @Column(name = "related_id", length = 36)
    private String relatedId; // Chứa ID của Bất động sản hoặc Lịch hẹn để bấm vào xem chi tiết

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.read = false; // Mặc định là chưa đọc
    }
}