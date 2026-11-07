package realEstateMarket.payment_service.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record PostFeeRequest(
    @NotBlank String accountId,
    @NotNull @DecimalMin("1.00") BigDecimal amount,
    @NotBlank @Size(max=80) String idempotencyKey,
    @Size(max=255) String description
) {}
