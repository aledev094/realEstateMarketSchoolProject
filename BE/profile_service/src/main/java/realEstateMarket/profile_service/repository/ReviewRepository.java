package realEstateMarket.profile_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import realEstateMarket.profile_service.entity.Review;

import java.util.List;

@Repository
public interface ReviewRepository extends JpaRepository<Review, String> {
    List<Review> findByTargetProfileId(String targetProfileId);

    // Hỗ trợ kiểm tra xem Buyer đã từng đánh giá Seller này chưa
    boolean existsByReviewerProfileIdAndTargetProfileId(String reviewerProfileId, String targetProfileId);
}