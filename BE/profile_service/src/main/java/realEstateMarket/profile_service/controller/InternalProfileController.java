package realEstateMarket.profile_service.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import realEstateMarket.profile_service.entity.Profile;
import realEstateMarket.profile_service.repository.ProfileRepository;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Map;

@RestController
@RequestMapping("/internal/profiles")
@RequiredArgsConstructor
public class InternalProfileController {

    private final ProfileRepository profileRepository;

    @Value("${app.internal-key:landvista-internal-secret-key}")
    private String internalKey;

    @PostMapping("/account/{accountId}/tier")
    public Map<String, Object> updateTier(
            @PathVariable String accountId,
            @RequestHeader(value = "X-Internal-Key", required = false) String providedKey,
            @RequestBody Map<String, Object> body) {
        if (internalKey == null || internalKey.isBlank() || providedKey == null
                || !MessageDigest.isEqual(internalKey.getBytes(StandardCharsets.UTF_8), providedKey.getBytes(StandardCharsets.UTF_8))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Invalid internal key");
        }
        Profile profile = profileRepository.findByAccountId(accountId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ."));
        if (body.get("accountTier") instanceof String tier && !tier.isBlank()) {
            profile.setAccountTier(tier);
        }
        if (body.get("maxPostLimit") instanceof Number limit) {
            profile.setMaxPostLimit(limit.intValue());
        }
        if (body.get("postDurationDays") instanceof Number days) {
            profile.setPostDurationDays(days.intValue());
        }
        profile = profileRepository.save(profile);
        return Map.of(
                "accountId", profile.getAccountId(),
                "accountTier", profile.getAccountTier(),
                "maxPostLimit", profile.getMaxPostLimit(),
                "postDurationDays", profile.getPostDurationDays()
        );
    }
}
