package realEstateMarket.api_gateway.filter;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.nio.charset.StandardCharsets;

@Component
public class JwtAuthenticationFilter implements GlobalFilter, Ordered {

    @Value("${app.jwt-secret:DayLaMotKhoaBiMatRatDaiVaAnToanChoDuAnBatDongSan}")
    private String secret;

    private boolean isPublicEndpoint(String path, String method) {
        if (path.startsWith("/api/auth")
                || path.startsWith("/oauth2")
                || path.startsWith("/login/oauth2")) {
            return true;
        }
        // Only the read-only public GraphQL schema is accessible without a JWT.
        if ("POST".equalsIgnoreCase(method) && "/api/properties/graphql".equals(path)) {
            return true;
        }
        // VNPAY server-to-server IPN and informational browser return.
        // Both endpoints verify the provider signature in Payment Service.
        if ("GET".equalsIgnoreCase(method) &&
                ("/api/payments/vnpay/ipn".equals(path) || "/api/payments/vnpay/return".equals(path))) {
            return true;
        }
        if (!"GET".equalsIgnoreCase(method)) {
            return false;
        }
        // Private GET endpoints that MUST require authentication
        if (path.equals("/api/demands/my-demands")
                || path.equals("/api/demands/saved")
                || path.matches("^/api/demands/[^/]+/proposals$")
                || path.equals("/api/properties/my-listings")) {
            return false;
        }
        return path.startsWith("/api/properties")
                || path.startsWith("/api/demands")
                || path.equals("/api/profiles/stats")
                || path.startsWith("/api/profiles/public")
                || path.startsWith("/api/reviews")
                || path.startsWith("/api/uploads")
                || path.equals("/api/payments/plans");
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest request = exchange.getRequest();
        String path = request.getURI().getPath();
        String method = request.getMethod() != null ? request.getMethod().name() : "";

        if ("OPTIONS".equalsIgnoreCase(method)) {
            return chain.filter(exchange);
        }

        // Always strip client-supplied identity headers first to prevent spoofing
        ServerHttpRequest sanitizedRequest = request.mutate()
                .headers(headers -> {
                    headers.remove("X-Account-Id");
                    headers.remove("X-Account-Role");
                })
                .build();
        ServerWebExchange sanitizedExchange = exchange.mutate().request(sanitizedRequest).build();

        boolean isPublic = isPublicEndpoint(path, method);

        String authHeader = request.getHeaders().getFirst("Authorization");
        if (authHeader == null || authHeader.isBlank()) {
            if (isPublic) {
                return chain.filter(sanitizedExchange);
            }
            exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
            return exchange.getResponse().setComplete();
        }

        if (authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7);
            try {
                Claims claims = Jwts.parserBuilder()
                        .setSigningKey(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8)))
                        .build()
                        .parseClaimsJws(token)
                        .getBody();

                String accountId = claims.get("accountId", String.class);
                String role = claims.get("role", String.class);

                ServerHttpRequest modifiedRequest = sanitizedRequest.mutate()
                        .headers(headers -> {
                            if (accountId != null) headers.set("X-Account-Id", accountId);
                            if (role != null) headers.set("X-Account-Role", role);
                        })
                        .build();

                return chain.filter(exchange.mutate().request(modifiedRequest).build());
            } catch (Exception e) {
                if (isPublic) {
                    return chain.filter(sanitizedExchange);
                }
                exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
                return exchange.getResponse().setComplete();
            }
        }

        if (isPublic) {
            return chain.filter(sanitizedExchange);
        }
        exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
        return exchange.getResponse().setComplete();
    }

    @Override
    public int getOrder() {
        return -1;
    }
}
