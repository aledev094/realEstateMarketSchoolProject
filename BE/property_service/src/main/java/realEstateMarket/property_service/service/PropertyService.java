package realEstateMarket.property_service.service;



import lombok.RequiredArgsConstructor;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import realEstateMarket.property_service.client.ProfileClient;
import realEstateMarket.property_service.dto.request.CommentRequest;
import realEstateMarket.property_service.dto.request.CreatePropertyRequest;
import realEstateMarket.property_service.dto.request.UpdatePropertyRequest;
import realEstateMarket.property_service.dto.response.PropertyResponse;
import realEstateMarket.property_service.dto.response.UserProfileResponse;
import realEstateMarket.property_service.entity.Property;
import realEstateMarket.property_service.entity.PropertyComment;
import realEstateMarket.property_service.entity.PropertyImage;
import realEstateMarket.property_service.entity.PropertyDocument;
import realEstateMarket.property_service.repository.PropertyDocumentRepository;
import realEstateMarket.property_service.repository.PropertyCommentRepository;
import realEstateMarket.property_service.repository.PropertyImageRepository;
import realEstateMarket.property_service.repository.PropertyRepository;
import realEstateMarket.property_service.specification.PropertySpecification;

import java.math.BigDecimal;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PropertyService {

    private final PropertyRepository propertyRepository;
    private final PropertyImageRepository propertyImageRepository;
    private final PropertyUploadService uploadService;
    private final PropertyDocumentRepository documentRepository;
    private final ProfileClient profileClient;
    private final PropertyCommentRepository propertyCommentRepository;
    private final PlanningZoneService planningZoneService;

    @org.springframework.beans.factory.annotation.Value("${notification-service.url:http://localhost:8087}")
    private String notificationUrl = "http://localhost:8087";

    @org.springframework.beans.factory.annotation.Value("${app.internal-key:landvista-internal-secret-key}")
    private String internalKey = "landvista-internal-secret-key";

    @Transactional
    public PropertyResponse createProperty(CreatePropertyRequest request, List<MultipartFile> files, List<MultipartFile> documents, String accountId) {

        UserProfileResponse userProfile = profileClient.getProfileByAccountId(accountId);
        if (userProfile == null || userProfile.getId() == null) {
            throw new RuntimeException("Không tìm thấy hồ sơ người dùng hợp lệ!");
        }

        if (!"VERIFIED".equals(userProfile.getKycStatus()) && !"APPROVED".equals(userProfile.getKycStatus())) {
            throw new RuntimeException("Tài khoản của bạn chưa được Admin phê duyệt. Không thể đăng tin!");
        }

        if (userProfile.getMaxPostLimit() != null && userProfile.getMaxPostLimit() > 0) {
            long activeCount = propertyRepository.countByProfileIdAndStatusIn(
                    userProfile.getId(), List.of("PENDING", "AVAILABLE"));
            if (activeCount >= userProfile.getMaxPostLimit()) {
                throw new IllegalStateException("Bạn đã đạt giới hạn " + userProfile.getMaxPostLimit() + " tin đang hoạt động. Vui lòng nâng cấp gói VIP để đăng thêm!");
            }
        }

        if (files == null || files.isEmpty()) throw new IllegalArgumentException("Vui lòng tải lên ít nhất 1 ảnh bất động sản.");
        uploadService.validate(files, false);
        uploadService.validate(documents, true);

        int durationDays = (userProfile.getPostDurationDays() != null && userProfile.getPostDurationDays() > 0)
                ? userProfile.getPostDurationDays() : 30;
        java.time.LocalDateTime now = java.time.LocalDateTime.now();
        java.time.LocalDateTime priorityUntil = null;
        if ("SILVER".equalsIgnoreCase(userProfile.getAccountTier())) priorityUntil = now.plusDays(7);
        else if ("GOLD".equalsIgnoreCase(userProfile.getAccountTier())) priorityUntil = now.plusDays(30);
        else if ("DIAMOND".equalsIgnoreCase(userProfile.getAccountTier()) || "VIP_PRO".equalsIgnoreCase(userProfile.getAccountTier())) priorityUntil = now.plusDays(60);

        validateCoordinates(request.getLatitude(), request.getLongitude(), true);
        if (request.getPrice() == null || request.getPrice().signum() <= 0 || request.getArea() == null || !Double.isFinite(request.getArea()) || request.getArea() <= 0 || request.getFrontageWidth() == null || !Double.isFinite(request.getFrontageWidth()) || request.getFrontageWidth() < 0)
            throw new IllegalArgumentException("Giá, diện tích và mặt tiền không hợp lệ.");
        // 1. Lưu thông tin text vào bảng properties
        Property property = Property.builder()
                .profileId(userProfile.getId())
                .title(request.getTitle())
                .propertyType(request.getPropertyType())
                .pricingMethod(request.getPricingMethod())
                .price(request.getPrice())
                .priceType(request.getPriceType())
                .frontageWidth(request.getFrontageWidth())
                .area(request.getArea())
                .city(request.getCity())
                .district(request.getDistrict())
                .ward(request.getWard())
                .street(request.getStreet())
                .latitude(request.getLatitude()).longitude(request.getLongitude())
                .description(request.getDescription())
                .direction(request.getDirection())
                .legalStatus(request.getLegalStatus())
                .bedrooms(request.getBedrooms())
                .bathrooms(request.getBathrooms())
                .priorityUntil(priorityUntil)
                .expiresAt(now.plusDays(durationDays))
                .build();
        planningZoneService.checkSingleProperty(property);
        Property savedProperty = propertyRepository.save(property);

        List<PropertyImage> savedImages = new ArrayList<>();
        for (int index = 0; index < files.size(); index++) {
            String url = uploadService.upload(files.get(index), false);
            savedImages.add(propertyImageRepository.save(PropertyImage.builder()
                    .propertyId(savedProperty.getId()).imageUrl(url).isThumbnail(index == 0).build()));
        }
        if (documents != null) for (int index = 0; index < documents.size(); index++) {
            MultipartFile file = documents.get(index);
            documentRepository.save(PropertyDocument.builder()
                    .propertyId(savedProperty.getId()).name(PropertyUploadService.filename(file))
                    .documentUrl(uploadService.upload(file, true)).contentType(file.getContentType())
                    .size(file.getSize()).position(index).build());
        }

        return mapToResponse(savedProperty, savedImages);
    }

    public boolean ownsListing(String accountId,String profileId) {
        var profile=profileClient.getProfileByAccountId(accountId);
        return profile!=null && profileId!=null && profileId.equals(profile.getId());
    }

    public PropertyResponse getPropertyDetail(String id) {
        Property property = propertyRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bất động sản với ID: " + id));

        List<PropertyImage> images = propertyImageRepository.findByPropertyId(id);

        return mapToResponse(property, images);
    }

    @Transactional(readOnly = true)
    public List<PropertyResponse> publicSellerProperties(String profileId) {
        java.time.LocalDateTime now = java.time.LocalDateTime.now();
        return propertyRepository.findByProfileIdAndStatusInOrderByCreatedAtDesc(profileId, List.of("AVAILABLE", "APPROVED", "SOLD")).stream()
            .filter(p -> "SOLD".equals(p.getStatus()) || p.getExpiresAt() == null || p.getExpiresAt().isAfter(now))
            .map(p -> mapToResponse(p, propertyImageRepository.findByPropertyId(p.getId()))).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<PropertyResponse> ownProperties(String accountId) {
        var owner = profileClient.getProfileByAccountId(accountId);
        if (owner == null) throw new IllegalArgumentException("Không tìm thấy hồ sơ");
        return propertyRepository.findByProfileIdOrderByCreatedAtDesc(owner.getId()).stream()
            .map(p -> mapToResponse(p, propertyImageRepository.findByPropertyId(p.getId()))).collect(Collectors.toList());
    }
    private PropertyResponse mapToResponse(Property property, List<PropertyImage> images) {
        List<PropertyResponse.ImageResponse> imageResponses = images.stream()
                .map(img -> PropertyResponse.ImageResponse.builder()
                        .id(img.getId())
                        .imageUrl(img.getImageUrl())
                        .isThumbnail(img.isThumbnail())
                        .build())
                .collect(Collectors.toList());

        return PropertyResponse.builder()
                .id(property.getId())
                .profileId(property.getProfileId())
                .title(property.getTitle())
                .propertyType(property.getPropertyType())
                .pricingMethod(property.getPricingMethod())
                .price(property.getPrice())
                .priceType(property.getPriceType())
                .frontageWidth(property.getFrontageWidth())
                .area(property.getArea())
                .city(property.getCity())
                .district(property.getDistrict())
                .ward(property.getWard())
                .street(property.getStreet())
                .latitude(property.getLatitude()).longitude(property.getLongitude())
                .description(property.getDescription())
                .direction(property.getDirection())
                .legalStatus(property.getLegalStatus())
                .bedrooms(property.getBedrooms())
                .bathrooms(property.getBathrooms())
                .status(property.getStatus()).moderationReason(property.getModerationReason())
                .isVerifiedByAdmin(property.getIsVerifiedByAdmin())
                .priorityUntil(property.getPriorityUntil())
                .expiresAt(property.getExpiresAt())
                .createdAt(property.getCreatedAt())
                .updatedAt(property.getUpdatedAt())
                .documents(documentRepository.findByPropertyIdOrderByPositionAsc(property.getId()).stream()
                        .map(doc -> PropertyResponse.DocumentResponse.builder()
                                .id(doc.getId()).name(doc.getName()).documentUrl(doc.getDocumentUrl())
                                .contentType(doc.getContentType()).size(doc.getSize()).build())
                        .collect(Collectors.toList()))
                .images(imageResponses)
                .build();
    }

    // 1. Hàm cập nhật BĐS (Có kiểm tra quyền sở hữu)
    @Transactional
    public PropertyResponse updateProperty(String id, UpdatePropertyRequest request, String accountId) {
        Property property = propertyRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bất động sản với ID: " + id));

        // Bảo mật: Kiểm tra người đang sửa có phải chủ bài đăng không
        UserProfileResponse userProfile = profileClient.getProfileByAccountId(accountId);
        if(userProfile == null || !property.getProfileId().equals(userProfile.getId())) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN, "Bạn không có quyền chỉnh sửa bài đăng này!");
        }

        // Cập nhật các trường được phép
        if (request.getTitle() != null) property.setTitle(request.getTitle());
        if (request.getPricingMethod() != null) property.setPricingMethod(request.getPricingMethod());
        if (request.getPrice() != null) property.setPrice(request.getPrice());
        if (request.getPriceType() != null) property.setPriceType(request.getPriceType());
        if (request.getFrontageWidth() != null) property.setFrontageWidth(request.getFrontageWidth());
        if (request.getArea() != null) property.setArea(request.getArea());
        if (request.getStreet() != null && !java.util.Objects.equals(request.getStreet(), property.getStreet()))
            throw new IllegalArgumentException("Không thể thay đổi địa chỉ đã đăng; hãy tạo bài đăng mới nếu địa chỉ khác.");
        if (request.getPrice() != null && request.getPrice().signum() <= 0) throw new IllegalArgumentException("Giá phải lớn hơn 0.");
        if (request.getArea() != null && (!Double.isFinite(request.getArea()) || request.getArea() <= 0)) throw new IllegalArgumentException("Diện tích không hợp lệ.");
        if (request.getFrontageWidth() != null && (!Double.isFinite(request.getFrontageWidth()) || request.getFrontageWidth() < 0)) throw new IllegalArgumentException("Mặt tiền không hợp lệ.");
        if (request.getLatitude() != null || request.getLongitude() != null) {
            validateCoordinates(request.getLatitude(), request.getLongitude(), true);
            if (property.getLatitude() != null && property.getLongitude() != null && Boolean.TRUE.equals(property.getIsVerifiedByAdmin()) && (!java.util.Objects.equals(property.getLatitude(), request.getLatitude()) || !java.util.Objects.equals(property.getLongitude(), request.getLongitude())))
                throw new IllegalArgumentException("Tọa độ đã xác nhận không thể thay đổi trên bài đã duyệt.");
            property.setLatitude(request.getLatitude()); property.setLongitude(request.getLongitude());
        }
        if (request.getDescription() != null) property.setDescription(request.getDescription());
        if (request.getStatus() != null) {
            validateSellerStatusTransition(property, request.getStatus());
            property.setStatus(request.getStatus());
        }

        Property updatedProperty = propertyRepository.save(property);
        List<PropertyImage> images = propertyImageRepository.findByPropertyId(id);

        return mapToResponse(updatedProperty, images);
    }

    private static void validateCoordinates(Double latitude, Double longitude, boolean required) {
        if (!required && latitude == null && longitude == null) return;
        if (latitude == null || longitude == null || !Double.isFinite(latitude) || !Double.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180)
            throw new IllegalArgumentException("Vui lòng xác nhận tọa độ hợp lệ trên bản đồ.");
    }

    private void validateSellerStatusTransition(Property property, String newStatus) {
        if (!java.util.Set.of("SOLD", "HIDDEN", "AVAILABLE").contains(newStatus)) {
            throw new IllegalArgumentException("Người bán chỉ được chuyển trạng thái sang SOLD, HIDDEN hoặc AVAILABLE (nếu bài đã được duyệt).");
        }
        if ("AVAILABLE".equals(newStatus) && !Boolean.TRUE.equals(property.getIsVerifiedByAdmin())) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN,
                    "Bài đăng chưa được Quản trị viên phê duyệt, không thể tự mở hiển thị!");
        }
        if (java.util.Set.of("REJECTED", "REMOVED").contains(property.getStatus())) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN,
                    "Bài đăng đã bị Quản trị viên từ chối hoặc gỡ bỏ!");
        }
    }

    // 2. Hàm lấy danh sách BĐS công khai (Chỉ AVAILABLE, ưu tiên VIP lên đầu)
    public org.springframework.data.domain.Page<PropertyResponse> getPublicProperties(org.springframework.data.domain.Pageable pageable) {
        org.springframework.data.domain.Pageable sorted = org.springframework.data.domain.PageRequest.of(
                pageable.getPageNumber(),
                pageable.getPageSize(),
                org.springframework.data.domain.Sort.by(
                        org.springframework.data.domain.Sort.Order.desc("priorityUntil"),
                        org.springframework.data.domain.Sort.Order.desc("createdAt")
                )
        );
        return propertyRepository.findPublicAvailable(java.time.LocalDateTime.now(), sorted).map(property -> {
            List<PropertyImage> images = propertyImageRepository.findByPropertyId(property.getId());
            return mapToResponse(property, images);
        });
    }

    // Hàm lấy tất cả BĐS cho Admin kiểm duyệt
    public org.springframework.data.domain.Page<PropertyResponse> getAllProperties(org.springframework.data.domain.Pageable pageable) {
        return propertyRepository.findAll(pageable).map(property -> {
            List<PropertyImage> images = propertyImageRepository.findByPropertyId(property.getId());
            return mapToResponse(property, images);
        });
    }

    public org.springframework.data.domain.Page<PropertyResponse> filterProperties(
            String city, String district, String ward, String propertyType,
            BigDecimal minPrice, BigDecimal maxPrice, Double minArea, Double maxArea, String status,
            org.springframework.data.domain.Pageable pageable) {

        // 1. Khởi tạo bộ lọc
        Specification<Property> spec = PropertySpecification.filterProperties(
                city, district, ward, propertyType, minPrice, maxPrice, minArea, maxArea, status
        );

        // 2. Chạy truy vấn kèm phân trang
        return propertyRepository.findAll(spec, pageable).map(property -> {
            List<PropertyImage> images = propertyImageRepository.findByPropertyId(property.getId());
            return mapToResponse(property, images);
        });
    }

    // --- 1. HÀM CHO ADMIN: DUYỆT BÀI ĐĂNG ---
    @Transactional
    public PropertyResponse approveProperty(String id) {
        return moderateProperty(id, "AVAILABLE", "");
    }

    @Transactional
    public PropertyResponse moderateProperty(String id, String status) { return moderateProperty(id, status, ""); }

    @Transactional
    public PropertyResponse moderateProperty(String id, String status, String reason) {
        Property property = propertyRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy bài đăng!"));
        String previous = property.getStatus();
        if (!java.util.Set.of("AVAILABLE", "REJECTED", "HIDDEN", "REMOVED").contains(status))
            throw new IllegalArgumentException("Trạng thái kiểm duyệt không hợp lệ.");
        if (!status.equals(previous)) {
            boolean allowed = switch (status) {
                case "REMOVED" -> java.util.Set.of("AVAILABLE","HIDDEN","SOLD").contains(previous);
                case "REJECTED" -> "PENDING".equals(previous);
                case "HIDDEN" -> "AVAILABLE".equals(previous);
                default -> "PENDING".equals(previous) || "HIDDEN".equals(previous);
            };
            if (!allowed) throw new IllegalStateException("Bài đăng đã được xử lý. Hãy tải lại trang.");
            property.setModerationReason(reason == null ? "" : reason.trim());
            property.setStatus(status);
            property.setIsVerifiedByAdmin("AVAILABLE".equals(status));
            propertyRepository.save(property);
            notifyModeration(property, status, reason);
        }
        return mapToResponse(property, propertyImageRepository.findByPropertyId(id));
    }

    private void notifyModeration(Property property, String status, String reason) {
        if (internalKey == null || internalKey.isBlank()) return;
        try {
            UserProfileResponse owner = profileClient.getProfileById(property.getProfileId());
            if (owner == null || owner.getAccountId() == null) return;
            String title = switch (status) {
                case "AVAILABLE" -> "Tin bán đất đã được duyệt!";
                case "REJECTED" -> "Tin bán đất bị từ chối";
                case "HIDDEN" -> "Tin bán đất tạm thời bị ẩn";
                default -> "Tin bán đất đã bị gỡ bỏ";
            };
            String msg = "Bài đăng \"" + property.getTitle() + "\" đã chuyển trạng thái sang " + status
                    + (reason != null && !reason.isBlank() ? (". Lý do: " + reason.trim()) : ".");
            org.springframework.web.client.RestClient.create(notificationUrl)
                    .post()
                    .uri("/internal/notifications")
                    .header("X-Internal-Key", internalKey)
                    .body(Map.of(
                            "accountId", owner.getAccountId(),
                            "title", title,
                            "message", msg,
                            "type", "PROPERTY",
                            "relatedId", property.getId()
                    ))
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception ignored) {
            // Best-effort notification delivery
        }
    }

    // --- 2. HÀM CHO SELLER: THAY ĐỔI TRẠNG THÁI (SOLD / HIDDEN) ---
    @Transactional
    public PropertyResponse changePropertyStatus(String id, String newStatus, String accountId) {
        Property property = propertyRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bài đăng!"));

        UserProfileResponse userProfile = profileClient.getProfileByAccountId(accountId);
        if(userProfile == null || !property.getProfileId().equals(userProfile.getId())) {
            throw new RuntimeException("Bạn không có quyền đổi trạng thái bài đăng này!");
        }

        validateSellerStatusTransition(property, newStatus);
        property.setStatus(newStatus);
        Property saved = propertyRepository.save(property);

        return mapToResponse(saved, propertyImageRepository.findByPropertyId(id));
    }

    // --- 3. HÀM CHO BUYER: THÊM BÌNH LUẬN ---
    @Transactional
    public PropertyComment addComment(String propertyId, CommentRequest request, String accountId) {
        Property property = propertyRepository.findById(propertyId)
                .orElseThrow(() -> new RuntimeException("Bài đăng không tồn tại!"));
        if (!java.util.Set.of("AVAILABLE", "APPROVED").contains(property.getStatus())) {
            throw new IllegalStateException("Chỉ có thể bình luận trên bài đăng đang hiển thị công khai.");
        }
        if (request.getRating() != null && (request.getRating() < 1 || request.getRating() > 5)) {
            throw new IllegalArgumentException("Đánh giá phải từ 1 đến 5 sao.");
        }

        // Lấy thông tin người đang bình luận
        UserProfileResponse userProfile = profileClient.getProfileByAccountId(accountId);
        if (userProfile == null || userProfile.getId() == null) {
            throw new RuntimeException("Không tìm thấy hồ sơ người dùng!");
        }

        PropertyComment comment = PropertyComment.builder()
                .propertyId(propertyId)
                .profileId(userProfile.getId())
                .content(request.getContent().trim())
                .rating(request.getRating())
                .likesCount(0)
                .build();

        return propertyCommentRepository.save(comment);
    }

    // --- 4. HÀM LẤY DANH SÁCH BÌNH LUẬN ---
    public List<PropertyComment> getComments(String propertyId) {
        return propertyCommentRepository.findByPropertyIdOrderByCreatedAtDesc(propertyId);
    }
}
