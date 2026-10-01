package realEstateMarket.demand_service.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "demands")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DemandProposal {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(name = "demand_id", nullable = false)
    private String demandId;

    @Column(name = "seller_profile_id", nullable = false)
    private String sellerProfileId;

    @Column(name = "property_id") // BĐS mà seller đề xuất cho bài tìm kiếm này
    private String propertyId;

    @Column(name = "status") // PENDING, ACCEPTED, REJECTED
    private String status;
}