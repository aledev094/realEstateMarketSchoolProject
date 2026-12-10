package realEstateMarket.payment_service.dto;

import realEstateMarket.payment_service.entity.Transaction;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record TransactionResponse(String id, String reference, String transactionType,
                                  String paymentMethod, String status, BigDecimal amount,
                                  String description, LocalDateTime createdAt,
                                  LocalDateTime completedAt, LocalDateTime expiresAt,
                                  String qrPayload) {
    public static TransactionResponse of(Transaction transaction) {
        return new TransactionResponse(transaction.getId(), transaction.getTransactionReference(),
            transaction.getTransactionType(), transaction.getPaymentMethod(), transaction.getStatus(),
            transaction.getAmount(), transaction.getDescription(), transaction.getCreatedAt(),
            transaction.getCompletedAt(), transaction.getExpiresAt(), "VNPAY_SANDBOX".equals(transaction.getPaymentMethod()) ? null : transaction.getQrPayload());
    }
}
