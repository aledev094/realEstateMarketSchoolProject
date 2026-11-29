package realEstateMarket.booking_service.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import realEstateMarket.booking_service.entity.Appointment;

import java.util.List;

@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, String> {
    java.util.Optional<Appointment> findByBuyerProfileIdAndClientRequestId(String profileId,String requestId);
    List<Appointment> findBySellerProfileIdAndStatus(String profileId,String status);
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Appointment a where a.id=:id")
    java.util.Optional<Appointment> findForUpdate(@Param("id")String id);

    Page<Appointment> findByBuyerProfileIdOrderByCreatedAtDesc(String buyerProfileId, Pageable pageable);

    Page<Appointment> findByBuyerProfileIdAndStatusOrderByCreatedAtDesc(String buyerProfileId, String status, Pageable pageable);

    Page<Appointment> findBySellerProfileIdOrderByCreatedAtDesc(String sellerProfileId, Pageable pageable);

    Page<Appointment> findBySellerProfileIdAndStatusOrderByCreatedAtDesc(String sellerProfileId, String status, Pageable pageable);

    @Query("SELECT a FROM Appointment a WHERE a.buyerProfileId = :profileId OR a.sellerProfileId = :profileId ORDER BY a.createdAt DESC")
    Page<Appointment> findByProfileId(@Param("profileId") String profileId, Pageable pageable);

    @Query("SELECT a FROM Appointment a WHERE (a.buyerProfileId = :profileId OR a.sellerProfileId = :profileId) AND a.status = :status ORDER BY a.createdAt DESC")
    Page<Appointment> findByProfileIdAndStatus(@Param("profileId") String profileId, @Param("status") String status, Pageable pageable);

    /**
     * Tìm các cuộc hẹn mà người đánh giá (reviewer/người gửi lời mời) và người bán (target)
     * đã chấp thuận gặp mặt (CONFIRMED, ACCEPTED hoặc COMPLETED)
     */
    @Query("SELECT a FROM Appointment a WHERE a.buyerProfileId = :reviewerProfileId AND a.sellerProfileId = :targetProfileId AND a.status IN ('CONFIRMED', 'ACCEPTED', 'COMPLETED') ORDER BY a.createdAt DESC")
    List<Appointment> findAcceptedAppointmentsBetween(
            @Param("reviewerProfileId") String reviewerProfileId,
            @Param("targetProfileId") String targetProfileId
    );

    /**
     * Tìm tất cả cuộc hẹn hai chiều đã được chấp thuận giữa 2 bên
     */
    @Query("SELECT a FROM Appointment a WHERE ((a.buyerProfileId = :profile1 AND a.sellerProfileId = :profile2) OR (a.buyerProfileId = :profile2 AND a.sellerProfileId = :profile1)) AND a.status IN ('CONFIRMED', 'ACCEPTED', 'COMPLETED') ORDER BY a.createdAt DESC")
    List<Appointment> findAllAcceptedAppointmentsBetween(
            @Param("profile1") String profile1,
            @Param("profile2") String profile2
    );
}
