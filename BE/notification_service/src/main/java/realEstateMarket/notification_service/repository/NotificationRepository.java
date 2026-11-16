package realEstateMarket.notification_service.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import realEstateMarket.notification_service.entity.Notification;
import java.util.Optional;

public interface NotificationRepository extends JpaRepository<Notification, String> {
    Page<Notification> findByAccountIdOrderByCreatedAtDesc(String accountId, Pageable pageable);
    Optional<Notification> findByIdAndAccountId(String id, String accountId);
    long countByAccountIdAndReadFalse(String accountId);
    @Modifying
    @Query("update Notification n set n.read = true where n.accountId = :accountId and n.read = false")
    int markAllAsRead(String accountId);
}
