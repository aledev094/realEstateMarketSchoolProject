package realEstateMarket.notification_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record NotificationCreateRequest(
    @NotBlank String accountId,
    @NotBlank @Size(max=255) String title,
    @NotBlank String message,
    @Size(max=36) String relatedId,
    @Size(max=40) String type
) {}
