package realEstateMarket.profile_service.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "reports")
@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class Report {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    @Column(length = 36, updatable = false, nullable = false)
    private String id;

    @Column(name = "reporter_profile_id", nullable = false, length = 36)
    private String reporterProfileId; // Người gửi đơn tố cáo

    @Column(name = "reported_entity_id", nullable = false, length = 36)
    private String reportedEntityId; // ID của đối tượng bị tố cáo

    @Column(name = "report_type", nullable = false, length = 50)
    private String reportType; // PROPERTY (Tố cáo bài đăng ảo) hoặc USER (Tố cáo người dùng lừa đảo)

    @Column(columnDefinition = "TEXT", nullable = false)
    private String reason; // Lý do tố cáo

    @Column(length = 20)
    private String status; // PENDING (Chờ xử lý), RESOLVED (Đã giải quyết), DISMISSED (Bỏ qua)

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.status == null) this.status = "PENDING";
    }
}