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
        if ("OPTIONS".equals(request.getMethod().name())) return chain.filter(exchange);

        // 1. Cho phép đi qua tự do đối với API Đăng nhập/Đăng ký hoặc API xem danh sách chung
        if (path.contains("/api/auth") || (path.contains("/api/properties") && request.getMethod().name().equals("GET"))) {
            return chain.filter(exchange);
        }

        // 2. Kiểm tra xem request có gửi kèm Token không
        if (!request.getHeaders().containsKey("Authorization")) {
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

                // 5. TUYỆT CHIÊU: Gắn Role và AccountId vào Header rồi mới cho đi tiếp vào các Service con
                ServerHttpRequest modifiedRequest = exchange.getRequest().mutate()
                        .headers(headers -> {
                            headers.remove("X-Account-Id");
                            headers.remove("X-Account-Role");
                            headers.set("X-Account-Id", accountId);
                            headers.set("X-Account-Role", role);
                        })
                        .build();

                return chain.filter(exchange.mutate().request(modifiedRequest).build());

            } catch (Exception e) {
                // Token hết hạn hoặc bị làm giả
                exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
                return exchange.getResponse().setComplete();
            }
        }

        exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
        return exchange.getResponse().setComplete();
    }

    @Override
    public int getOrder() {
        return -1; // Đảm bảo Filter này chạy đầu tiên
    }
}