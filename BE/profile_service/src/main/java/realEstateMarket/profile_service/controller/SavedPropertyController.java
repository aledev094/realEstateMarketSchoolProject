package realEstateMarket.profile_service.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import realEstateMarket.profile_service.dto.request.SavedPropertyRequest;
import realEstateMarket.profile_service.dto.response.SavedPropertyResponse;
import realEstateMarket.profile_service.service.SavedPropertyService;

import java.util.List;

@CrossOrigin(originPatterns = "*")
@RestController
@RequestMapping("/api/saved-properties")
@RequiredArgsConstructor
public class SavedPropertyController {

    private final SavedPropertyService savedPropertyService;

    // Lưu bài đăng
    @PostMapping
    public ResponseEntity<SavedPropertyResponse> saveProperty(@RequestBody SavedPropertyRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(savedPropertyService.saveProperty(request));
    }

    // Xem danh sách bài đã lưu của một user
    @GetMapping("/profile/{profileId}")
    public ResponseEntity<List<SavedPropertyResponse>> getSavedProperties(@PathVariable String profileId) {
        return ResponseEntity.ok(savedPropertyService.getSavedPropertiesByProfile(profileId));
    }

    @DeleteMapping
    public ResponseEntity<Void> unsaveProperty(
            @RequestParam String profileId,
            @RequestParam String propertyId) {
        savedPropertyService.unsaveProperty(profileId, propertyId);
        return ResponseEntity.noContent().build();
    }
}