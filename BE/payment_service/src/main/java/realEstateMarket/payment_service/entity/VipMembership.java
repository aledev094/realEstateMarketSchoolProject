package realEstateMarket.payment_service.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name="vip_memberships", uniqueConstraints = @UniqueConstraint(columnNames="account_id"))
@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class VipMembership {
    @Id @GeneratedValue(strategy=GenerationType.UUID)
    @Column(length=36, nullable=false, updatable=false)
    private String id;
    @Column(name="account_id", length=36, nullable=false, unique=true)
    private String accountId;
    @Column(name="started_at", nullable=false)
    private LocalDateTime startedAt;
    @Column(name="expires_at", nullable=false)
    private LocalDateTime expiresAt;
    private String planCode;
    private LocalDateTime priorityUntil;
}
