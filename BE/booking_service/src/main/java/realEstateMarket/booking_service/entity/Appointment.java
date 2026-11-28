package realEstateMarket.booking_service.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "appointments",uniqueConstraints=@UniqueConstraint(columnNames={"buyer_profile_id","client_request_id"}))
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Appointment {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(length = 36, updatable = false, nullable = false)
    private String id;

    @Column(name = "property_id", length = 36)
    private String propertyId;

    @Column(name = "demand_id", length = 36)
    private String demandId;
    @Column(name="client_request_id",length=36)
    private String clientRequestId;

    @Column(name = "buyer_profile_id", nullable = false, length = 36)
    private String buyerProfileId; // Người gửi yêu cầu gặp mặt

    @Column(name = "seller_profile_id", nullable = false, length = 36)
    private String sellerProfileId; // Người nhận yêu cầu gặp mặt (chủ BĐS hoặc người bán)

    @Column(name = "appointment_time", nullable = false)
    private LocalDateTime appointmentTime;

    @Column(length = 20)
    private String status; // PENDING, CONFIRMED (ACCEPTED), REJECTED, CANCELLED, COMPLETED

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "meeting_link", length = 500)
    private String meetingLink; // Trường hợp hẹn online (Zoom/Google Meet)

    @Column(name = "meeting_location", length = 255)
    private String meetingLocation; // Địa điểm gặp mặt trực tiếp

    @Column(name = "result_feedback", columnDefinition = "TEXT")
    private String resultFeedback; // Ghi chú phản hồi sau buổi gặp

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
        if (this.status == null) this.status = "PENDING";
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
