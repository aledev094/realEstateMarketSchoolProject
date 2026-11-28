package realEstateMarket.payment_service.dto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
public record PlanPurchaseRequest(@NotBlank String planCode,
    @NotBlank @Pattern(regexp="[a-fA-F0-9\\-]{36}") String requestId) {}
