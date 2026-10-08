package realEstateMarket.profile_service.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import realEstateMarket.profile_service.dto.request.ReviewRequest;
import realEstateMarket.profile_service.dto.response.ReviewResponse;
import realEstateMarket.profile_service.entity.Review;
import realEstateMarket.profile_service.repository.ReviewRepository;
import realEstateMarket.profile_service.client.PropertyServiceClient;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final PropertyServiceClient propertyServiceClient;

    @Transactional
    public ReviewResponse createReview(ReviewRequest request) {
        // 1. Kiểm tra spam: Chặn nếu Buyer đã từng review Seller này rồi
        if (reviewRepository.existsByReviewerProfileIdAndTargetProfileId(
                request.getReviewerProfileId(), request.getTargetProfileId())) {
            throw new RuntimeException("Bạn đã đánh giá người dùng này rồi, không thể đánh giá lại!");
        }

        try {
            boolean hasMet = true;
//            boolean hasMet = propertyServiceClient.checkMeetingStatus(
//                    request.getReviewerProfileId(),
//                    request.getPropertyId()
//            );
            if (!hasMet) {
                throw new RuntimeException("Bạn chỉ được đánh giá sau khi đã có lịch hẹn gặp thành công qua hệ thống!");
            }
        } catch (Exception e) {
            // Đề phòng trường hợp property-service bị sập mạng không phản hồi
            throw new RuntimeException("Không thể xác thực lịch hẹn. Lỗi từ hệ thống kết nối: " + e.getMessage());
        }

        Review review = Review.builder()
                .reviewerProfileId(request.getReviewerProfileId())
                .targetProfileId(request.getTargetProfileId())
                .propertyId(request.getPropertyId())
                .rating(request.getRating())
                .comment(request.getComment())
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