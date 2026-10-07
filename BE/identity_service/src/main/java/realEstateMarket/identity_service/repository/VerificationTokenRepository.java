package realEstateMarket.identity_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import realEstateMarket.identity_service.entity.VerificationToken;

import java.util.Optional;

@Repository
public interface VerificationTokenRepository extends JpaRepository<VerificationToken, String> {

    // Tìm chính xác mã và loại mã
    Optional<VerificationToken> findByTokenCodeAndType(String tokenCode, String type);

    // Xóa mã cũ theo accountId và loại mã
    @Transactional
    void deleteByAccountIdAndType(String accountId, String type);
}