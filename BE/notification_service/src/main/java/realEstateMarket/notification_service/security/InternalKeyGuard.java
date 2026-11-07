package realEstateMarket.notification_service.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@Component
public class InternalKeyGuard {
    private final String secret;
    public InternalKeyGuard(@Value("${app.internal-key:}") String secret) { this.secret = secret; }

    public void require(String supplied) {
        if (secret == null || secret.isBlank() || supplied == null ||
                !MessageDigest.isEqual(secret.getBytes(StandardCharsets.UTF_8),
                                       supplied.getBytes(StandardCharsets.UTF_8))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Internal key required");
        }
    }
}
