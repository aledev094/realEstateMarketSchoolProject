package realEstateMarket.notification_service.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import java.nio.charset.StandardCharsets;

@Component
public class TokenAccount {
    private final String jwtSecret;
    private final org.springframework.web.client.RestClient identity;

    public TokenAccount(@Value("${app.jwt-secret}") String jwtSecret,
            @Value("${IDENTITY_SERVICE_URL:http://localhost:8081}") String identityUrl) {
        this.jwtSecret = jwtSecret;
        var factory = new org.springframework.http.client.JdkClientHttpRequestFactory(
            java.net.http.HttpClient.newBuilder().connectTimeout(java.time.Duration.ofSeconds(3)).build());
        factory.setReadTimeout(java.time.Duration.ofSeconds(5));
        this.identity = org.springframework.web.client.RestClient.builder().baseUrl(identityUrl).requestFactory(factory).build();
    }

    public String requireAccount(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Bearer token required");
        }
        String accountId;
        try {
            Claims claims = Jwts.parserBuilder()
                .setSigningKey(Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8)))
                .build().parseClaimsJws(authorization.substring(7)).getBody();
            accountId = claims.get("accountId", String.class);
            if (accountId == null || accountId.isBlank()) throw new IllegalArgumentException("Missing accountId");
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired JWT");
        }
        try {
            java.util.Map<?,?> session = identity.get().uri("/api/auth/session")
                .header("Authorization", authorization).retrieve().body(java.util.Map.class);
            if (session == null || !accountId.equals(session.get("id")) || !"ACTIVE".equals(session.get("status"))) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Tài khoản không còn hoạt động.");
            }
            return accountId;
        } catch (org.springframework.web.client.RestClientResponseException ex) {
            if (ex.getStatusCode().value() == 401 || ex.getStatusCode().value() == 403)
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Phiên đăng nhập không còn hiệu lực.");
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Chưa kiểm tra được phiên đăng nhập.");
        } catch (org.springframework.web.client.RestClientException ex) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Chưa kết nối được Identity Service.");
        }
    }
}
