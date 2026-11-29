package realEstateMarket.profile_service.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import realEstateMarket.profile_service.dto.request.SavedPropertyRequest;
import realEstateMarket.profile_service.dto.response.SavedPropertyResponse;
import realEstateMarket.profile_service.service.ProfileService;
import realEstateMarket.profile_service.service.SavedPropertyService;
import realEstateMarket.profile_service.service.WorkflowSession;

import java.util.List;

@CrossOrigin(originPatterns = "*")
@RestController
@RequestMapping("/api/saved-properties")
@RequiredArgsConstructor
public class SavedPropertyController {

    private final SavedPropertyService savedPropertyService;
    private final ProfileService profileService;
    private final WorkflowSession sessions;

    private String requireOwnedProfileId(String token, String requestedProfileId) {
        var actor = sessions.account(token);
        var profile = profileService.getProfileByAccountId(String.valueOf(actor.get("id")));
        boolean isAdmin = "ADMIN".equals(actor.get("role"));
        if (!isAdmin && requestedProfileId != null && !requestedProfileId.isBlank() && !requestedProfileId.equals(profile.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Không có quyền truy cập danh sách đã lưu của người khác.");
        }
        return profile.getId();
    }

    // Lưu bài đăng
    @PostMapping
    public ResponseEntity<SavedPropertyResponse> saveProperty(
            @RequestHeader("Authorization") String token,
            @RequestBody SavedPropertyRequest request) {
        String ownProfileId = requireOwnedProfileId(token, request.getProfileId());
        request.setProfileId(ownProfileId);
        return ResponseEntity.status(HttpStatus.CREATED).body(savedPropertyService.saveProperty(request));
    }

    // Xem danh sách bài đã lưu của user hiện tại
    @GetMapping("/profile/{profileId}")
    public ResponseEntity<List<SavedPropertyResponse>> getSavedProperties(
            @PathVariable String profileId,
            @RequestHeader("Authorization") String token) {
        String ownProfileId = requireOwnedProfileId(token, profileId);
        return ResponseEntity.ok(savedPropertyService.getSavedPropertiesByProfile(ownProfileId));
    }

    @DeleteMapping
    public ResponseEntity<Void> unsaveProperty(
            @RequestHeader("Authorization") String token,
            @RequestParam(required = false) String profileId,
            @RequestParam String propertyId) {
        String ownProfileId = requireOwnedProfileId(token, profileId);
        savedPropertyService.unsaveProperty(ownProfileId, propertyId);
        return ResponseEntity.noContent().build();
    }
}
