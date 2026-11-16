package realEstateMarket.notification_service.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "notifications", indexes = @Index(name = "idx_notification_account_created", columnList = "account_id,created_at"))
@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class Notification {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    @Column(length = 36, updatable = false, nullable = false)
    private String id;
    @Column(name = "account_id", nullable = false, length = 36)
    private String accountId;
    @Column(nullable = false, length = 255)
    private String title;
    @Column(columnDefinition = "TEXT", nullable = false)
    private String message;
    @Column(name = "is_read", nullable = false)
    private boolean read;
    @Column(name = "related_id", length = 36)
    private String relatedId;
    @Column(name = "notification_type", length = 40)
    private String type;
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }
}
