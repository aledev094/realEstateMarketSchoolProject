package realEstateMarket.booking_service.entity;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
@Entity @Table(name="booking_notices",indexes=@Index(name="idx_booking_notice_account",columnList="account_id,created_at"),uniqueConstraints=@UniqueConstraint(columnNames={"account_id","booking_id","type"}))
@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class BookingNotice {
 @Id @GeneratedValue(strategy=GenerationType.UUID) private String id;
 @Column(name="account_id",nullable=false,length=36) private String accountId;
 @Column(name="booking_id",nullable=false,length=36) private String bookingId;
 private String title;
 @Column(columnDefinition="TEXT") private String message;
 @Column(length=40) private String type;
 @Column(name="is_read",nullable=false) private boolean read;
 @Column(name="created_at") private LocalDateTime createdAt;
 @PrePersist void created(){if(createdAt==null)createdAt=LocalDateTime.now();}
}
