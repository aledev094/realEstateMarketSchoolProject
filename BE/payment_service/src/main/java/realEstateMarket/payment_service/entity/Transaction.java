package realEstateMarket.payment_service.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "transactions", indexes = @Index(name="idx_tx_account_created", columnList="account_id,created_at"))
@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class Transaction {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    @Column(length = 36, updatable = false, nullable = false)
    private String id;
    @Column(name = "account_id", nullable = false, length = 36)
    private String accountId;
    @Column(nullable = false, precision=18, scale=2)
    private BigDecimal amount;
    @Column(name = "payment_method", nullable = false, length = 50)
    private String paymentMethod; // DEMO_QR, WALLET
    @Column(nullable = false, length = 20)
    private String status; // PENDING, SUCCESS
    @Column(name = "transaction_reference", length = 100, unique=true)
    private String transactionReference;
    @Column(name = "transaction_type", nullable = false, length = 50)
    private String transactionType; // DEPOSIT, POST_FEE, VIP_UPGRADE
    @Column(name = "description", length = 255)
    private String description;
    private String planCode;
    @Column(name = "qr_payload", length = 600)
    private String qrPayload;
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
    @Column(name = "completed_at")
    private LocalDateTime completedAt;
    @Column(name = "expires_at")
    private LocalDateTime expiresAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (status == null) status = "PENDING";
    }
}
