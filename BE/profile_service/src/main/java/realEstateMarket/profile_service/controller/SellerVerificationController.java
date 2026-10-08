package realEstateMarket.profile_service.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import realEstateMarket.profile_service.dto.request.AdminVerificationRequest;
import realEstateMarket.profile_service.dto.request.VerificationRequest;
import realEstateMarket.profile_service.dto.response.VerificationResponse;
import realEstateMarket.profile_service.service.SellerVerificationService;

@RestController
@RequestMapping("/api/verifications")
@RequiredArgsConstructor
public class SellerVerificationController {

    private final SellerVerificationService verificationService;

    // User: Nộp đơn KYC
    @PostMapping
    public ResponseEntity<VerificationResponse> submitVerification(@RequestBody VerificationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(verificationService.submitVerification(request));
    }

    // User: Xem trạng thái hồ sơ của mình
    @GetMapping("/profile/{profileId}")
    public ResponseEntity<VerificationResponse> getVerificationStatus(@PathVariable String profileId) {
        return ResponseEntity.ok(verificationService.getVerificationByProfile(profileId));
    }

    // Admin: Duyệt hoặc từ chối hồ sơ
    @PutMapping("/{id}/review")
    public ResponseEntity<VerificationResponse> reviewVerification(
            @PathVariable("id") String id,
            @RequestBody AdminVerificationRequest request) {
        return ResponseEntity.ok(verificationService.reviewVerification(id, request));
    }
}