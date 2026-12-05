package realEstateMarket.profile_service.service;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import realEstateMarket.profile_service.dto.request.ReviewRequest;
import realEstateMarket.profile_service.dto.response.ReviewResponse;
import realEstateMarket.profile_service.entity.Review;
import realEstateMarket.profile_service.repository.ReviewRepository;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository reviewRepository;

    @Value("${booking-service.url:http://localhost:8085}")
    private String bookingServiceUrl = "http://localhost:8085";

    @Value("${app.internal-key:landvista-internal-secret-key}")
    private String internalKey = "landvista-internal-secret-key";

    @Transactional
    public ReviewResponse createReview(ReviewRequest request) {
        if (request.getTargetProfileId() == null || request.getTargetProfileId().isBlank()) {
            throw new IllegalArgumentException("Thiếu thông tin người được đánh giá.");
        }
        if (request.getPropertyId() == null || request.getPropertyId().isBlank()) {
            throw new IllegalArgumentException("Thiếu mã bất động sản liên quan.");
        }
        if (request.getTargetProfileId().equals(request.getReviewerProfileId())) {
            throw new IllegalArgumentException("Bạn không thể tự đánh giá chính mình!");
        }
        if (request.getRating() == null || request.getRating() < 1 || request.getRating() > 5) {
            throw new IllegalArgumentException("Số sao đánh giá phải từ 1 đến 5!");
        }
        if (request.getComment() == null || request.getComment().isBlank()) {
            throw new IllegalArgumentException("Vui lòng nhập nội dung nhận xét.");
        }

        // 1. Kiểm tra spam: Chặn nếu Buyer đã từng review Seller này rồi
        if (reviewRepository.existsByReviewerProfileIdAndTargetProfileId(
                request.getReviewerProfileId(), request.getTargetProfileId())) {
            throw new RuntimeException("Bạn đã đánh giá người dùng này rồi, không thể đánh giá lại!");
        }

        // 2. Xác thực đã có lịch hẹn được xác nhận/hoàn tất qua booking-service
        try {
            Map<?, ?> response = RestClient.create(bookingServiceUrl)
                    .get()
                    .uri(uriBuilder -> uriBuilder
                            .path("/api/bookings/can-review")
                            .queryParam("reviewerProfileId", request.getReviewerProfileId())
                            .queryParam("targetProfileId", request.getTargetProfileId())
                            .build())
                    .header("X-Internal-Key", internalKey)
                    .retrieve()
                    .body(Map.class);
            boolean canReview = response != null && Boolean.TRUE.equals(response.get("canReview"));
            if (!canReview) {
                throw new RuntimeException("Bạn chỉ được đánh giá sau khi đã có lịch hẹn gặp được xác nhận hoặc hoàn tất qua hệ thống!");
            }
        } catch (RuntimeException e) {
            if (e.getMessage() != null && e.getMessage().contains("chỉ được đánh giá")) {
                throw e;
            }
            throw new RuntimeException("Không thể xác thực điều kiện lịch hẹn từ booking-service: " + e.getMessage());
        }

        Review review = Review.builder()
                .reviewerProfileId(request.getReviewerProfileId())
                .targetProfileId(request.getTargetProfileId())
                .propertyId(request.getPropertyId())
                .rating(request.getRating())
                .comment(request.getComment().trim())
                .build();

        Review savedReview = reviewRepository.save(review);
        return mapToResponse(savedReview);
    }

    public List<ReviewResponse> getReviewsByTargetId(String targetProfileId) {
        return reviewRepository.findByTargetProfileId(targetProfileId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    private ReviewResponse mapToResponse(Review review) {
        return ReviewResponse.builder()
                .id(review.getId())
                .reviewerProfileId(review.getReviewerProfileId())
                .targetProfileId(review.getTargetProfileId())
                .propertyId(review.getPropertyId())
                .rating(review.getRating())
                .comment(review.getComment())
                .createdAt(review.getCreatedAt())
                .updatedAt(review.getUpdatedAt())
                .build();
    }
}
