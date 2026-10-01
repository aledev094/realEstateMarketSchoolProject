package realEstateMarket.payment_service.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "transactions")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Transaction {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(length = 36, updatable = false, nullable = false)
    private String id;

    @Column(name = "account_id", nullable = false, length = 36)
    private String accountId;

    @Column(nullable = false)
    private BigDecimal amount;

    @Column(name = "payment_method", length = 50)
    private String paymentMethod; // VNPAY, MOMO, ZALOPAY

    @Column(length = 20)
    private String status; // PENDING, SUCCESS, FAILED

    @Column(name = "transaction_reference", length = 100)
    private String transactionReference; // Mã giao dịch trả về từ cổng thanh toán

    // Bên trong Transaction.java bổ sung:
    @Column(name = "transaction_type", nullable = false, length = 50)
    private String transactionType; // DEPOSIT (Nạp tiền), POST_FEE (Trừ phí đăng bài), VIP_UPGRADE (Mua gói VIP)

    @Column(name = "description", length = 255)
    private String description; // Nội dung chuyển khoản

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.status == null) this.status = "PENDING";
    }
}