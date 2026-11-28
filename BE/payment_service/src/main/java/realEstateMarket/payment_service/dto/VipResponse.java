package realEstateMarket.payment_service.dto;

import java.time.LocalDateTime;
public record VipResponse(boolean active, LocalDateTime startedAt, LocalDateTime expiresAt, String planCode, LocalDateTime priorityUntil) {
    public VipResponse(boolean active, LocalDateTime startedAt, LocalDateTime expiresAt) { this(active,startedAt,expiresAt,active?"VIP":"FREE",null); }
}
