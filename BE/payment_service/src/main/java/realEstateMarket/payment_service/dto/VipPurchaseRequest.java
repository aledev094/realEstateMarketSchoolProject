package realEstateMarket.payment_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record VipPurchaseRequest(
    @NotBlank @Pattern(regexp="WALLET|DEMO_QR") String paymentMethod
) {}
