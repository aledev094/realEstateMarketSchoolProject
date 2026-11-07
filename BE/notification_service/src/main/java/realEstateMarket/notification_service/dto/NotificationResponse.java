package realEstateMarket.notification_service.dto;

import realEstateMarket.notification_service.entity.Notification;
import java.time.LocalDateTime;

public record NotificationResponse(String id, String title, String message, String relatedId,
                                   String type, boolean read, LocalDateTime createdAt) {
    public static NotificationResponse of(Notification n) {
        return new NotificationResponse(n.getId(), n.getTitle(), n.getMessage(), n.getRelatedId(),
            n.getType(), n.isRead(), n.getCreatedAt());
    }
}
