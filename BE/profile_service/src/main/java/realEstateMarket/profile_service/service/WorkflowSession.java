package realEstateMarket.profile_service.service;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import java.util.Map;
@Service
public class WorkflowSession {
    @Value("${identity-service.url:http://localhost:8081}") private String identityUrl;
    public Map account(String token) {
        try { return RestClient.create(identityUrl).get().uri("/api/auth/session").header("Authorization", token).retrieve().body(Map.class); }
        catch (Exception e) { throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Cần đăng nhập lại", e); }
    }
    public void admin(String token) { if (!"ADMIN".equals(account(token).get("role"))) throw new ResponseStatusException(HttpStatus.FORBIDDEN); }
}
