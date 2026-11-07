package realEstateMarket.payment_service.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record TopupRequest(
    @NotNull @DecimalMin("10000") @DecimalMax("5000000") @Digits(integer=7, fraction=0) BigDecimal amount
) {}
