package realEstateMarket.profile_service.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "profiles")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Profile {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(length = 36, updatable = false, nullable = false)
    private String id;

    // accountId đóng vai trò lưu ID của User từ bên Identity Service
    @Column(name = "account_id", nullable = false, unique = true, length = 36)
    private String accountId;

    @Column(name = "full_name", nullable = false, length = 100)
    private String fullName;

    @Column(name = "email")
    private String email;

    @Column(length = 20)
    private String phoneNumber;

    @Column(name = "avatar_url", length = 500)
    private String avatarUrl;

    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    @Column(columnDefinition = "TEXT")
    private String bio;

    @Column(name = "kyc_status", length = 20)
    private String kycStatus;

    // Các trường phục vụ chức năng phân quyền / giới hạn đăng tin
    @Column(name = "account_tier", length = 20)
    private String accountTier;

    @Column(name = "max_post_limit")
    private Integer maxPostLimit;

    @Column(name = "post_duration_days")
    private Integer postDurationDays;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
        if (this.accountTier == null) this.accountTier = "FREE";
        if (this.maxPostLimit == null) this.maxPostLimit = 3; // Mặc định tài khoản mới được đăng 3 bài
        if (this.postDurationDays == null) this.postDurationDays = 15; // Tin tồn tại 15 ngày
        if (this.kycStatus == null) this.kycStatus = "UNVERIFIED";
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}