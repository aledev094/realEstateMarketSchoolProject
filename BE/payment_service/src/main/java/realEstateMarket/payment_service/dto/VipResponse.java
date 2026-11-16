package realEstateMarket.payment_service.dto;

import java.time.LocalDateTime;
public record VipResponse(boolean active, LocalDateTime startedAt, LocalDateTime expiresAt) {}
