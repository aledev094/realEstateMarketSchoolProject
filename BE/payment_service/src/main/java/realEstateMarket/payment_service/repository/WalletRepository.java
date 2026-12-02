package realEstateMarket.payment_service.repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import realEstateMarket.payment_service.entity.Wallet;
import java.util.Optional;

public interface WalletRepository extends JpaRepository<Wallet,String> {
    Optional<Wallet> findByAccountId(String accountId);
    @org.springframework.data.jpa.repository.Modifying
    @Query(value="INSERT INTO wallets(id,account_id,balance) VALUES (:id,:accountId,0) ON DUPLICATE KEY UPDATE balance=balance",nativeQuery=true)
    int ensureWallet(@Param("id") String id,@Param("accountId") String accountId);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select w from Wallet w where w.accountId = :accountId")
    Optional<Wallet> lockByAccountId(@Param("accountId") String accountId);
}
