package realEstateMarket.booking_service.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "appointments")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Appointment {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(length = 36, updatable = false, nullable = false)
    private String id;

    @Column(name = "property_id", nullable = false, length = 36)
    private String propertyId;

    @Column(name = "buyer_profile_id", nullable = false, length = 36)
    private String buyerProfileId;

    @Column(name = "seller_profile_id", nullable = false, length = 36)
    private String sellerProfileId;

    @Column(name = "appointment_time", nullable = false)
    private LocalDateTime appointmentTime;

    @Column(length = 20)
    private String status; // PENDING, CONFIRMED, CANCELLED, COMPLETED

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "meeting_link", length = 500)
    private String meetingLink; // Cho trường hợp xem nhà online qua Zoom/Meet

    @Column(columnDefinition = "TEXT")
    private String result_feedback; // Ghi chú lại sau khi đã xem xong
    // Thêm trường vị trí hẹn gặp
    @Column(name = "meeting_location", length = 255)
    private String meetingLocation;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.status == null) this.status = "PENDING";
    }
}