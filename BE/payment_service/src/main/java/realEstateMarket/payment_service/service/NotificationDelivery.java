package realEstateMarket.payment_service.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.client.RestClient;
import java.util.Map;

@Component
public class NotificationDelivery {
    private static final Logger log=LoggerFactory.getLogger(NotificationDelivery.class);
    private final RestClient client;
    private final String internalKey;

    public NotificationDelivery(RestClient.Builder builder,
            @Value("${app.notification.url:http://localhost:8087}") String notificationUrl,
            @Value("${app.internal-key:}") String internalKey) {
        this.client=builder.baseUrl(notificationUrl).build();
        this.internalKey=internalKey;
    }

    // Best effort after commit: notification failure never reverses a successful payment.
    @TransactionalEventListener(phase=TransactionPhase.AFTER_COMMIT)
    public void send(PaymentEvent event) {
        if (internalKey == null || internalKey.isBlank()) {
            log.warn("Skipping notification: INTERNAL_API_KEY not configured"); return;
        }
        try {
            client.post().uri("/internal/notifications")
                .header("X-Internal-Key", internalKey)
                .body(Map.of("accountId",event.accountId(),"title",event.title(),
                    "message",event.message(),"relatedId",event.transactionId(),"type",event.type()))
                .retrieve().toBodilessEntity();
        } catch (Exception ex) {
            log.warn("Payment committed, but notification delivery failed: {}",ex.getMessage());
        }
    }
}
