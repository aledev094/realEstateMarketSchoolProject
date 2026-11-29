package realEstateMarket.api_gateway.filter;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

@Component
public class JwtAuthenticationFilter implements GlobalFilter, Ordered {

    // COPY Y HỆT KHÓA BÍ MẬT TỪ JwtService.java CỦA IDENTITY SANG ĐÂY
    private static final String SECRET = "DayLaMotKhoaBiMatRatDaiVaAnToanChoDuAnBatDongSan";

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest request = exchange.getRequest();
        String path = request.getURI().getPath();
        String method = request.getMethod() != null ? request.getMethod().name() : "";

        if ("OPTIONS".equalsIgnoreCase(method)) {
            return chain.filter(exchange);
        }

        boolean isPublic = path.startsWith("/api/auth")
                || path.startsWith("/oauth2")
                || path.startsWith("/login/oauth2")
                || path.startsWith("/internal")
                || ("GET".equalsIgnoreCase(method) && (
                        path.startsWith("/api/properties")
                        || path.startsWith("/api/demands")
                        || path.startsWith("/api/profiles")
                        || path.startsWith("/api/reviews")
                        || path.startsWith("/api/uploads")
                        || path.equals("/api/payments/plans")
                   ));

        if (!request.getHeaders().containsKey("Authorization")) {
            if (isPublic) {
                return chain.filter(exchange);
            }
            exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
            return exchange.getResponse().setComplete();
        }

        String token = request.getHeaders().getOrEmpty("Authorization").get(0);
        if (token != null && token.startsWith("Bearer ")) {
            token = token.substring(7);
            try {
                // 3. Giải mã Token
                Claims claims = Jwts.parserBuilder()
                        .setSigningKey(Keys.hmacShaKeyFor(SECRET.getBytes()))
                        .build()
                        .parseClaimsJws(token)
                        .getBody();

                // 4. Lấy Role và AccountId từ Token ra
                String accountId = claims.get("accountId", String.class);
                String role = claims.get("role", String.class);

                // 5. Gắn Role và AccountId vào Header rồi mới cho đi tiếp vào các Service con
                ServerHttpRequest modifiedRequest = exchange.getRequest().mutate()
                        .headers(headers -> {
                            headers.remove("X-Account-Id");
                            headers.remove("X-Account-Role");
                            if (accountId != null) headers.set("X-Account-Id", accountId);
                            if (role != null) headers.set("X-Account-Role", role);
                        })
                        .build();

                return chain.filter(exchange.mutate().request(modifiedRequest).build());

            } catch (Exception e) {
                if (isPublic) {
                    return chain.filter(exchange);
                }
                exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
                return exchange.getResponse().setComplete();
            }
        }

        if (isPublic) {
            return chain.filter(exchange);
        }
        exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
        return exchange.getResponse().setComplete();
    }

    @Override
    public int getOrder() {
        return -1; // Đảm bảo Filter này chạy đầu tiên
    }
}