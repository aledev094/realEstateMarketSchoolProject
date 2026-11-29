package realEstateMarket.identity_service.security;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import java.security.Key;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;

@Service
public class JwtService {
    @org.springframework.beans.factory.annotation.Value("${app.jwt-secret:DayLaMotKhoaBiMatRatDaiVaAnToanChoDuAnBatDongSan}")
    private String secret = "DayLaMotKhoaBiMatRatDaiVaAnToanChoDuAnBatDongSan";
    private static final long EXPIRATION_TIME = 86400000; // 1 ngày (tính bằng milliseconds)

    private Key getSignKey() {
        return Keys.hmacShaKeyFor(secret.getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }

    public String accountId(String authorization) {
        try {
            return Jwts.parserBuilder().setSigningKey(getSignKey()).build()
                .parseClaimsJws(authorization.substring(7)).getBody().get("accountId", String.class);
        } catch (Exception e) { throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.UNAUTHORIZED, "Phiên đăng nhập không hợp lệ"); }
    }
    public String generateToken(String phoneNumber, String email, String role, String accountId) {
        Map<String, Object> claims = new HashMap<>();
        claims.put("role", role);
        claims.put("accountId", accountId);
        claims.put("phoneNumber", phoneNumber);

        return Jwts.builder()
                .setClaims(claims)
                .setSubject(email)
                .setIssuedAt(new Date(System.currentTimeMillis()))
                .setExpiration(new Date(System.currentTimeMillis() + EXPIRATION_TIME))
                .signWith(getSignKey(), SignatureAlgorithm.HS256)
                .compact();
    }
}