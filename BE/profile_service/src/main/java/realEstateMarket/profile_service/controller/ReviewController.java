package realEstateMarket.profile_service.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import realEstateMarket.profile_service.dto.request.ReviewRequest;
import realEstateMarket.profile_service.dto.response.ReviewResponse;
import realEstateMarket.profile_service.service.ProfileService;
import realEstateMarket.profile_service.service.ReviewService;
import realEstateMarket.profile_service.service.WorkflowSession;

import java.util.List;

@CrossOrigin(originPatterns = "*")
@RestController
@RequestMapping("/api/reviews")
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;
    private final ProfileService profileService;
    private final WorkflowSession sessions;

    @PostMapping
    public ResponseEntity<ReviewResponse> createReview(
            @RequestHeader("Authorization") String token,
            @RequestBody ReviewRequest request) {
        var actor = sessions.account(token);
        var reviewer = profileService.getProfileByAccountId(String.valueOf(actor.get("id")));
        request.setReviewerProfileId(reviewer.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(reviewService.createReview(request));
    }

    @GetMapping("/target/{targetProfileId}")
    public ResponseEntity<List<ReviewResponse>> getReviewsByTarget(@PathVariable String targetProfileId) {
        return ResponseEntity.ok(reviewService.getReviewsByTargetId(targetProfileId));
    }
}
