package realEstateMarket.profile_service.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import realEstateMarket.profile_service.dto.request.ProfileCreationRequest;
import realEstateMarket.profile_service.dto.request.ProfileUpdateRequest;
import realEstateMarket.profile_service.dto.response.ProfileResponse;
import realEstateMarket.profile_service.dto.response.PublicProfileResponse;
import realEstateMarket.profile_service.service.ProfileService;
import realEstateMarket.profile_service.service.WorkflowSession;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.List;
import java.util.Map;

@CrossOrigin(originPatterns = "*")
@RestController
@RequestMapping("/api/profiles")
@RequiredArgsConstructor
public class ProfileController {

    private final ProfileService profileService;
    private final WorkflowSession sessions;

    @Value("${app.internal-key:landvista-internal-secret-key}")
    private String internalKey;

    private boolean isValidInternalKey(String key) {
        return internalKey != null && !internalKey.isBlank() && key != null
                && MessageDigest.isEqual(internalKey.getBytes(StandardCharsets.UTF_8), key.getBytes(StandardCharsets.UTF_8));
    }

    @GetMapping
    public List<ProfileResponse> all(@RequestHeader("Authorization") String token) {
        sessions.admin(token);
        return profileService.all();
    }

    @GetMapping("/stats")
    public Map<String, Object> stats() {
        var list = profileService.all();
        long verified = list.stream()
                .filter(p -> "VERIFIED".equalsIgnoreCase(p.getKycStatus()) || "APPROVED".equalsIgnoreCase(p.getKycStatus()))
                .count();
        return Map.of("totalProfiles", list.size(), "verifiedSellers", verified);
    }

    @PostMapping
    public ResponseEntity<ProfileResponse> createProfile(
            @RequestHeader(value = "X-Internal-Key", required = false) String reqInternalKey,
            @RequestBody ProfileCreationRequest request) {
        if (!isValidInternalKey(reqInternalKey)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Chỉ dịch vụ nội bộ mới được phép tạo hồ sơ.");
        }
        ProfileResponse response = profileService.createProfile(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/public/account/{accountId}")
    public ResponseEntity<PublicProfileResponse> getPublicProfileByAccountId(@PathVariable String accountId) {
        return ResponseEntity.ok(profileService.getPublicProfileByAccountId(accountId));
    }

    @GetMapping("/public/{id}")
    public ResponseEntity<PublicProfileResponse> getPublicProfileById(@PathVariable String id) {
        return ResponseEntity.ok(profileService.getPublicProfileById(id));
    }

    @GetMapping("/account/{accountId}")
    public ResponseEntity<ProfileResponse> getProfileByAccountId(
            @PathVariable String accountId,
            @RequestHeader(value = "Authorization", required = false) String token,
            @RequestHeader(value = "X-Internal-Key", required = false) String reqInternalKey) {
        if (!isValidInternalKey(reqInternalKey)) {
            var actor = sessions.account(token);
            String actorId = String.valueOf(actor.get("id"));
            boolean isAdmin = "ADMIN".equals(actor.get("role"));
            if (!isAdmin && !accountId.equals(actorId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Không có quyền xem hồ sơ người khác.");
            }
        }
        ProfileResponse response = profileService.getProfileByAccountId(accountId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProfileResponse> getProfileById(
            @PathVariable String id,
            @RequestHeader(value = "Authorization", required = false) String token,
            @RequestHeader(value = "X-Internal-Key", required = false) String reqInternalKey) {
        ProfileResponse response = profileService.getProfileById(id);
        if (!isValidInternalKey(reqInternalKey)) {
            var actor = sessions.account(token);
            String actorId = String.valueOf(actor.get("id"));
            boolean isAdmin = "ADMIN".equals(actor.get("role"));
            if (!isAdmin && !actorId.equals(response.getAccountId())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Không có quyền xem hồ sơ người khác.");
            }
        }
        return ResponseEntity.ok(response);
    }

    @PutMapping("/account/{accountId}")
    public ResponseEntity<ProfileResponse> updateProfile(
            @PathVariable String accountId,
            @RequestHeader("Authorization") String token,
            @RequestBody ProfileUpdateRequest request) {
        var actor = sessions.account(token);
        String actorId = String.valueOf(actor.get("id"));
        boolean isAdmin = "ADMIN".equals(actor.get("role"));
        if (!isAdmin && !accountId.equals(actorId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Không có quyền chỉnh sửa hồ sơ người khác.");
        }
        ProfileResponse response = profileService.updateProfile(accountId, request);
        return ResponseEntity.ok(response);
    }

    @PatchMapping("/internal/account/{accountId}/email")
    public ResponseEntity syncEmail(
            @PathVariable String accountId,
            @RequestHeader(value = "X-Internal-Key", required = false) String reqInternalKey,
            @RequestBody Map body) {
        if (!isValidInternalKey(reqInternalKey)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Invalid internal key");
        }
        Object email = body == null ? null : body.get("email");
        profileService.syncEmail(accountId, email == null ? null : String.valueOf(email));
        return ResponseEntity.ok().build();
    }
}