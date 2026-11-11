package realEstateMarket.booking_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import realEstateMarket.booking_service.dto.response.UserProfileResponse;

@FeignClient(name = "profile-service", url = "${profile-service.url:http://localhost:8082}")
public interface ProfileClient {

    @GetMapping("/api/profiles/account/{accountId}")
    UserProfileResponse getProfileByAccountId(@PathVariable("accountId") String accountId);

    @GetMapping("/api/profiles/{id}")
    UserProfileResponse getProfileById(@PathVariable("id") String id);
}
