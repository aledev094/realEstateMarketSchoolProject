package realEstateMarket.demand_service.entity;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
@Entity @Table(name="demand_saves",uniqueConstraints=@UniqueConstraint(columnNames={"account_id","demand_id"}))
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class DemandSave {
 @Id @GeneratedValue(strategy=GenerationType.UUID) @Column(length=36) private String id;
 @Column(name="account_id",nullable=false,length=36) private String accountId;
 @Column(name="demand_id",nullable=false,length=36) private String demandId;
 @Column(name="created_at",nullable=false) private LocalDateTime createdAt;
 @PrePersist void onCreate(){createdAt=LocalDateTime.now();}
}
