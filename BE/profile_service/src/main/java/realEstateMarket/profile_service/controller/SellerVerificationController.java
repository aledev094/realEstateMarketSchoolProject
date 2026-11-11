package realEstateMarket.profile_service.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import realEstateMarket.profile_service.dto.request.AdminVerificationRequest;
import realEstateMarket.profile_service.dto.request.VerificationRequest;
import realEstateMarket.profile_service.dto.response.VerificationResponse;
import realEstateMarket.profile_service.service.SellerVerificationService;

@CrossOrigin(originPatterns = "*")
@RestController
@RequestMapping("/api/verifications")
@RequiredArgsConstructor
public class SellerVerificationController {

    private final SellerVerificationService verificationService;
    private final realEstateMarket.profile_service.service.WorkflowSession sessions;
    private final realEstateMarket.profile_service.repository.ProfileRepository profiles;
    @GetMapping
    public java.util.List<VerificationResponse> all(@RequestHeader("Authorization") String token) { sessions.admin(token); return verificationService.all(); }
    @GetMapping("/{id}")
    public VerificationResponse detail(@PathVariable String id, @RequestHeader("Authorization") String token) { sessions.admin(token); return verificationService.detail(id); }

    // User: Nộp đơn KYC
    @PostMapping
    public ResponseEntity<VerificationResponse> submitVerification(@RequestBody VerificationRequest request, @RequestHeader("Authorization") String token) {
        String accountId = sessions.account(token).get("id").toString();
        var profile = profiles.findByAccountId(accountId).orElseThrow();
        request.setProfileId(profile.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(verificationService.submitVerification(request));
    }

    // User: Xem trạng thái hồ sơ của mình
    @GetMapping("/profile/{profileId}")
    public ResponseEntity<VerificationResponse> getVerificationStatus(@PathVariable String profileId, @RequestHeader("Authorization") String token) {
        var account = sessions.account(token);
        if (!"ADMIN".equals(account.get("role")) && !profiles.findById(profileId).orElseThrow().getAccountId().equals(account.get("id"))) throw new org.springframework.web.server.ResponseStatusException(HttpStatus.FORBIDDEN);
        return ResponseEntity.ok(verificationService.getVerificationByProfile(profileId));
    }

    // Admin: Duyệt hoặc từ chối hồ sơ
    @PutMapping("/{id}/review")
    public ResponseEntity<VerificationResponse> reviewVerification(
            @PathVariable("id") String id,
            @RequestBody AdminVerificationRequest request, @RequestHeader("Authorization") String token) {
        sessions.admin(token);
        return ResponseEntity.ok(verificationService.reviewVerification(id, request));
    }
}