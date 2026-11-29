package realEstateMarket.identity_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import realEstateMarket.identity_service.dto.CreateProfileRequest;

@FeignClient(name = "profile-service", url = "${profile-service.url:http://localhost:8082}")
public interface ProfileServiceClient {

    @PostMapping("/api/profiles")
    void createProfile(@RequestBody CreateProfileRequest request);
}