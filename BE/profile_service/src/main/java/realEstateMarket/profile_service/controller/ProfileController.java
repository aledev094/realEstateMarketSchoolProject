package realEstateMarket.profile_service.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import realEstateMarket.profile_service.dto.request.ProfileCreationRequest;
import realEstateMarket.profile_service.dto.request.ProfileUpdateRequest;
import realEstateMarket.profile_service.dto.response.ProfileResponse;
import realEstateMarket.profile_service.service.ProfileService;

@CrossOrigin(originPatterns = "*")
@RestController
@RequestMapping("/api/profiles")
@RequiredArgsConstructor
public class ProfileController {

    private final ProfileService profileService;
    private final realEstateMarket.profile_service.service.WorkflowSession sessions;
    @GetMapping
    public java.util.List<ProfileResponse> all(@RequestHeader("Authorization") String token) { sessions.admin(token); return profileService.all(); }

    @PostMapping
    public ResponseEntity<ProfileResponse> createProfile(@RequestBody ProfileCreationRequest request) {
        ProfileResponse response = profileService.createProfile(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/account/{accountId}")
    public ResponseEntity<ProfileResponse> getProfileByAccountId(@PathVariable String accountId) {
        ProfileResponse response = profileService.getProfileByAccountId(accountId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProfileResponse> getProfileById(@PathVariable String id) {
        ProfileResponse response = profileService.getProfileById(id);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/account/{accountId}")
    public ResponseEntity<ProfileResponse> updateProfile(
            @PathVariable String accountId,
            @RequestBody ProfileUpdateRequest request) {
        ProfileResponse response = profileService.updateProfile(accountId, request);
        return ResponseEntity.ok(response);
    }
}