package realEstateMarket.payment_service.repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import realEstateMarket.payment_service.entity.VipMembership;
import java.util.Optional;

public interface VipMembershipRepository extends JpaRepository<VipMembership,String> {
    Optional<VipMembership> findByAccountId(String accountId);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select v from VipMembership v where v.accountId = :accountId")
    Optional<VipMembership> lockByAccountId(@Param("accountId") String accountId);
}
