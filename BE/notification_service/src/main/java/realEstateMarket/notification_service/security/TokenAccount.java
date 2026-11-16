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

    public TokenAccount(@Value("${app.jwt-secret}") String jwtSecret) { this.jwtSecret = jwtSecret; }

    public String requireAccount(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Bearer token required");
        }
        try {
            Claims claims = Jwts.parserBuilder()
                .setSigningKey(Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8)))
                .build().parseClaimsJws(authorization.substring(7)).getBody();
            String accountId = claims.get("accountId", String.class);
            if (accountId == null || accountId.isBlank()) throw new IllegalArgumentException("Missing accountId");
            return accountId;
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired JWT");
        }
    }
}
