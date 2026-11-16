package realEstateMarket.payment_service.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;

@Entity
@Table(name="wallets", uniqueConstraints = @UniqueConstraint(columnNames="account_id"))
@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class Wallet {
    @Id @GeneratedValue(strategy=GenerationType.UUID)
    @Column(length=36, nullable=false, updatable=false)
    private String id;
    @Column(name="account_id", length=36, nullable=false, unique=true)
    private String accountId;
    @Column(nullable=false, precision=18, scale=2)
    private BigDecimal balance;
}
