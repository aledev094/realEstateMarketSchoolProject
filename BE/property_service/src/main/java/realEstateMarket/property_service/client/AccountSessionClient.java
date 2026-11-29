package realEstateMarket.property_service.client;

import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

@Component
public class AccountSessionClient {
    private final RestClient client;

    @org.springframework.beans.factory.annotation.Autowired
    public AccountSessionClient(@Value("${identity-service.url:http://localhost:8081}") String identityUrl) {
        this(RestClient.builder(), identityUrl);
    }

    public AccountSessionClient(RestClient.Builder builder, String identityUrl) {
        client = builder.baseUrl(identityUrl).build();
    }

    public void requireAdmin(String authorization) {
        requireAccountId(authorization);
        Map<?,?> account = client.get().uri("/api/auth/session").header("Authorization", authorization).retrieve().body(Map.class);
        if (account == null || !"ADMIN".equals(account.get("role"))) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    }

    public boolean isAdmin(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ") || authorization.substring(7).isBlank()) {
            return false;
        }
        try {
            Map<?, ?> account = client.get().uri("/api/auth/session")
                    .header("Authorization", authorization).retrieve().body(Map.class);
            return account != null && "ADMIN".equals(account.get("role"));
        } catch (Exception ignored) {
            return false;
        }
    }

    public String requireAccountId(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ") || authorization.substring(7).isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập.");
        }
        try {
            Map<?, ?> account = client.get().uri("/api/auth/session")
                    .header("Authorization", authorization).retrieve().body(Map.class);
            if (account != null && account.get("id") instanceof String id && !id.isBlank()) return id;
        } catch (Exception ignored) {
            // Never accept a caller-supplied account ID if session validation fails.
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Phiên đăng nhập không hợp lệ.");
    }
}
