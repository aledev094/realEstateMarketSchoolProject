package realEstateMarket.payment_service.repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import realEstateMarket.payment_service.entity.Transaction;
import java.util.Optional;

public interface TransactionRepository extends JpaRepository<Transaction,String> {
    Page<Transaction> findByAccountIdOrderByCreatedAtDesc(String accountId, Pageable pageable);
    Optional<Transaction> findByIdAndAccountId(String id, String accountId);
    Optional<Transaction> findByTransactionReference(String reference);
    @org.springframework.data.jpa.repository.Modifying(clearAutomatically=true, flushAutomatically=true)
    @Query("update Transaction t set t.status = 'EXPIRED', t.completedAt = :now where t.accountId = :accountId and t.status = 'PENDING' and t.paymentMethod = 'DEMO_QR' and t.expiresAt <= :now")
    int expireOwned(@Param("accountId") String accountId, @Param("now") java.time.LocalDateTime now);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from Transaction t where t.id = :id")
    Optional<Transaction> lockById(@Param("id") String id);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from Transaction t where t.transactionReference = :reference")
    Optional<Transaction> lockByTransactionReference(@Param("reference") String reference);
}
