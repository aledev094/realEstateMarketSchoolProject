package realEstateMarket.profile_service.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import realEstateMarket.profile_service.dto.request.AdminVerificationRequest;
import realEstateMarket.profile_service.dto.request.VerificationRequest;
import realEstateMarket.profile_service.dto.response.VerificationResponse;
import realEstateMarket.profile_service.entity.Profile;
import realEstateMarket.profile_service.entity.SellerVerification;
import realEstateMarket.profile_service.repository.ProfileRepository;
import realEstateMarket.profile_service.repository.SellerVerificationRepository;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class SellerVerificationService {

    private final SellerVerificationRepository verificationRepository;
    private final ProfileRepository profileRepository;

    @org.springframework.beans.factory.annotation.Value("${identity-service.url:http://localhost:8081}")
    private String identityUrl = "http://localhost:8081";

    @org.springframework.beans.factory.annotation.Value("${notification-service.url:http://localhost:8087}")
    private String notificationUrl = "http://localhost:8087";

    @org.springframework.beans.factory.annotation.Value("${app.internal-key:landvista-internal-secret-key}")
    private String internalKey = "landvista-internal-secret-key";

    @Transactional
    public VerificationResponse submitVerification(VerificationRequest request) {
        if (request.getIdCardNumber() == null || !request.getIdCardNumber().matches("[0-9]{12}") || request.getIdCardFrontUrl() == null || request.getIdCardBackUrl() == null) throw new IllegalArgumentException("Cần số CCCD 12 chữ số và ảnh hai mặt.");
        Profile owner = profileRepository.findById(request.getProfileId()).orElseThrow();
        // 1. Kiểm tra xem user này đã có đơn nào đang chờ hoặc đã duyệt chưa
        Optional<SellerVerification> existingRequest = verificationRepository.findByProfileId(request.getProfileId());
        if (existingRequest.isPresent()) {
            String currentStatus = existingRequest.get().getStatus();
            if (currentStatus.equals("PENDING") || currentStatus.equals("APPROVED")) {
                throw new RuntimeException("Bạn đã gửi yêu cầu xác thực hoặc đã được duyệt rồi!");
            }
        }

        // 2. CHẶN CCCD TRÙNG LẶP: Nếu CCCD này đã có người dùng (đang PENDING hoặc đã APPROVED)
        // thì báo lỗi ngay lập tức, đơn sẽ không được gửi cho Admin.
        boolean isIdCardUsed = verificationRepository.existsByIdCardNumberAndStatusIn(
                request.getIdCardNumber(), List.of("PENDING", "APPROVED")
        );
        if (isIdCardUsed) {
            throw new RuntimeException("Số CCCD này đang chờ duyệt hoặc đã tồn tại trong hệ thống của người khác!");
        }

        // 3. Nếu qua được 2 ải trên, lưu đơn vào DB với trạng thái PENDING để Admin tự duyệt bằng mắt
        SellerVerification verification = existingRequest.orElse(new SellerVerification());

        verification.setProfileId(request.getProfileId());
        verification.setIdCardNumber(request.getIdCardNumber());
        verification.setIdCardFrontUrl(request.getIdCardFrontUrl());
        verification.setIdCardBackUrl(request.getIdCardBackUrl());
        String selfie = (request.getSelfieUrl() != null && !request.getSelfieUrl().isBlank())
                ? request.getSelfieUrl()
                : request.getIdCardFrontUrl();
        verification.setSelfieUrl(selfie);
        verification.setStatus("PENDING");
        verification.setAdminFeedback(null); // Xóa feedback cũ nếu đây là đơn nộp lại do từng bị từ chối

        owner.setKycStatus("PENDING");
        profileRepository.save(owner);
        return mapToResponse(verificationRepository.save(verification));
    }

    public VerificationResponse getVerificationByProfile(String profileId) {
        SellerVerification verification = verificationRepository.findByProfileId(profileId)
                .orElseThrow(() -> new RuntimeException("Chưa có dữ liệu xác thực cho tài khoản này!"));
        return mapToResponse(verification);
    }

    @Transactional
    public VerificationResponse reviewVerification(String verificationId, AdminVerificationRequest request) {
        SellerVerification verification = verificationRepository.findById(verificationId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn xác thực!"));

        if (!List.of("APPROVED", "REJECTED").contains(request.getStatus())) throw new IllegalArgumentException("Quyết định không hợp lệ");
        if (!"PENDING".equals(verification.getStatus())) {
            if (request.getStatus().equals(verification.getStatus())) return mapToResponse(verification);
            throw new IllegalStateException("Hồ sơ đã được xử lý");
        }
        if ("REJECTED".equals(request.getStatus()) && (request.getAdminFeedback() == null || request.getAdminFeedback().isBlank())) throw new IllegalArgumentException("Cần lý do từ chối");
        verification.setStatus(request.getStatus());
        verification.setAdminFeedback(request.getAdminFeedback());
        SellerVerification savedVerification = verificationRepository.save(verification);

        // Cập nhật trạng thái sang bảng Profile sau khi Admin duyệt + đồng bộ Role SELLER & gửi thông báo
        if (request.getStatus().equals("APPROVED")) {
            Profile profile = profileRepository.findById(verification.getProfileId())
                    .orElseThrow(() -> new RuntimeException("Lỗi: Không tìm thấy Profile liên kết!"));
            profile.setKycStatus("VERIFIED");
            profileRepository.save(profile);
            promoteAccountToSeller(profile.getAccountId());
            notifyUser(profile.getAccountId(),
                    "Yêu cầu xác thực người bán đã được duyệt!",
                    "Ban quản trị đã phê duyệt hồ sơ CCCD của bạn. Bạn đã có quyền đăng tin bán bất động sản trên LandVista.",
                    "KYC",
                    savedVerification.getId());
        } else if (request.getStatus().equals("REJECTED")) {
            Profile profile = profileRepository.findById(verification.getProfileId())
                    .orElseThrow(() -> new RuntimeException("Lỗi: Không tìm thấy Profile liên kết!"));
            profile.setKycStatus("UNVERIFIED");
            profileRepository.save(profile);
            notifyUser(profile.getAccountId(),
                    "Hồ sơ xác thực người bán bị từ chối",
                    "Lý do: " + request.getAdminFeedback() + ". Bạn có thể cập nhật ảnh và gửi lại hồ sơ mới.",
                    "KYC",
                    savedVerification.getId());
        }

        return mapToResponse(savedVerification);
    }

    private void promoteAccountToSeller(String accountId) {
        if (accountId == null || accountId.isBlank() || internalKey == null || internalKey.isBlank()) return;
        try {
            org.springframework.web.client.RestClient.create(identityUrl)
                    .patch()
                    .uri("/internal/accounts/{id}/role?role=SELLER", accountId)
                    .header("X-Internal-Key", internalKey)
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception ignored) {
            // Best-effort sync (e.g. offline/unit test)
        }
    }

    private void notifyUser(String accountId, String title, String message, String type, String relatedId) {
        if (accountId == null || accountId.isBlank() || internalKey == null || internalKey.isBlank()) return;
        try {
            org.springframework.web.client.RestClient.create(notificationUrl)
                    .post()
                    .uri("/internal/notifications")
                    .header("X-Internal-Key", internalKey)
                    .body(java.util.Map.of(
                            "accountId", accountId,
                            "title", title,
                            "message", message,
                            "notificationType", type,
                            "relatedId", relatedId == null ? "" : relatedId
                    ))
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception ignored) {
            // Best-effort notification delivery
        }
    }

    public List<VerificationResponse> all() { return verificationRepository.findAll(org.springframework.data.domain.Sort.by("createdAt").descending()).stream().map(this::mapToResponse).toList(); }
    public VerificationResponse detail(String id) { return mapToResponse(verificationRepository.findById(id).orElseThrow()); }
    private VerificationResponse mapToResponse(SellerVerification verification) {
        return VerificationResponse.builder()
                .id(verification.getId())
                .profileId(verification.getProfileId())
                .idCardNumber(verification.getIdCardNumber())
                .idCardFrontUrl(verification.getIdCardFrontUrl())
                .idCardBackUrl(verification.getIdCardBackUrl())
                .selfieUrl(verification.getSelfieUrl())
                .status(verification.getStatus())
                .adminFeedback(verification.getAdminFeedback())
                .createdAt(verification.getCreatedAt())
                .updatedAt(verification.getUpdatedAt())
                .build();
    }
}