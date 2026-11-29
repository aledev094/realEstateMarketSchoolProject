package realEstateMarket.property_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import realEstateMarket.property_service.dto.response.UserProfileResponse;

// Gọi sang service có tên "profile-service" đã đăng ký trên Eureka
@FeignClient(name = "profile-service", url = "${profile-service.url:http://localhost:8082}")
public interface ProfileClient {

    // Giả định bên profile-service bạn đã có API GET /api/profiles/account/{accountId}
    @GetMapping("/api/profiles/account/{accountId}")
    UserProfileResponse getProfileByAccountId(@PathVariable("accountId") String accountId);

    @GetMapping("/api/profiles/{id}")
    UserProfileResponse getProfileById(@PathVariable("id") String id);
}