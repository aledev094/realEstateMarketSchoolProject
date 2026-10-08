package realEstateMarket.profile_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import realEstateMarket.profile_service.entity.SellerVerification;

import java.util.List;
import java.util.Optional;

@Repository
public interface SellerVerificationRepository extends JpaRepository<SellerVerification, String> {
    Optional<SellerVerification> findByProfileId(String profileId);

    // Dùng để check xem số CCCD đã tồn tại và đang ở trạng thái nào (APPROVED, PENDING)
    boolean existsByIdCardNumberAndStatusIn(String idCardNumber, List<String> statuses);
}