package realEstateMarket.booking_service.repository;
import java.util.Optional;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import realEstateMarket.booking_service.entity.BookingNotice;
public interface BookingNoticeRepository extends JpaRepository<BookingNotice,String> {
 Page<BookingNotice> findByAccountIdOrderByCreatedAtDesc(String accountId,Pageable pageable);
 Optional<BookingNotice> findByIdAndAccountId(String id,String accountId);
 long countByAccountIdAndReadFalse(String accountId);
 boolean existsByAccountIdAndBookingIdAndType(String accountId,String bookingId,String type);
 @Modifying @Query("update BookingNotice n set n.read=true where n.accountId=:accountId and n.read=false")
 int markAllRead(@org.springframework.data.repository.query.Param("accountId") String accountId);
}
