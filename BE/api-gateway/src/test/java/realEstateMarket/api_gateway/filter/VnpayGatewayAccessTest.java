package realEstateMarket.api_gateway.filter;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import static org.junit.jupiter.api.Assertions.*;

class VnpayGatewayAccessTest {
    private final JwtAuthenticationFilter filter = new JwtAuthenticationFilter();
    private boolean publicEndpoint(String path, String method) {
        return Boolean.TRUE.equals(ReflectionTestUtils.invokeMethod(filter, "isPublicEndpoint", path, method));
    }
    @Test void onlyExactGetCallbacksArePublic() {
        assertTrue(publicEndpoint("/api/payments/vnpay/ipn", "GET"));
        assertTrue(publicEndpoint("/api/payments/vnpay/return", "GET"));
        assertFalse(publicEndpoint("/api/payments/vnpay/ipn", "POST"));
        assertFalse(publicEndpoint("/api/payments/vnpay/ipn/extra", "GET"));
        assertFalse(publicEndpoint("/api/payments/vnpay/topups", "POST"));
        assertFalse(publicEndpoint("/api/payments/vnpay/mode", "GET"));
        assertFalse(publicEndpoint("/api/payments/wallet", "GET"));
        assertFalse(publicEndpoint("/api/payments/topups/id/confirm-demo", "POST"));
        assertTrue(publicEndpoint("/api/properties/graphql", "POST"));
    }
}
