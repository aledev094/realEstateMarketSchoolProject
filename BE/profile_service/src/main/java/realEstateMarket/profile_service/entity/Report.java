package realEstateMarket.profile_service.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "reports",
        uniqueConstraints = {
                // Ràng buộc chống spam: Một người chỉ được tố cáo một đối tượng cụ thể 1 lần duy nhất
                @UniqueConstraint(
                        name = "uk_reporter_reported",
                        columnNames = {"reporter_profile_id", "reported_entity_id"}
                )
        }
)
@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class Report {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    @Column(length = 36, updatable = false, nullable = false)
    private String id;

    @Column(name = "reporter_profile_id", nullable = false, length = 36)
    private String reporterProfileId;

    @Column(name = "reported_entity_id", nullable = false, length = 36)
    private String reportedEntityId;

    @Column(name = "report_type", nullable = false, length = 50)
    private String reportType; // PROPERTY (Tố cáo bài đăng) hoặc USER (Tố cáo người dùng)

    @Column(columnDefinition = "TEXT", nullable = false)
    private String reason;

    @Column(length = 20)
    private String status;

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
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}