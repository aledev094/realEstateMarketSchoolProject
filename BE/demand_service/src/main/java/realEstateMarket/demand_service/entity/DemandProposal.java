package realEstateMarket.demand_service.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "demand_proposals")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DemandProposal {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(length = 36, updatable = false, nullable = false)
    private String id;

    @Column(name = "demand_id", nullable = false, length = 36)
    private String demandId;

    @Column(name = "seller_profile_id", nullable = false, length = 36)
    private String sellerProfileId;

    @Column(name = "property_id", length = 36) // BĐS mà seller đề xuất cho bài tìm kiếm này
    private String propertyId;

    @Column(name = "note", columnDefinition = "TEXT")
    private String note;

    @Column(name = "status", length = 20) // PENDING, ACCEPTED, REJECTED
    private String status;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.status == null) this.status = "PENDING";
    }
}
