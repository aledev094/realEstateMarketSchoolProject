package realEstateMarket.demand_service.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import realEstateMarket.demand_service.client.ProfileClient;
import realEstateMarket.demand_service.dto.request.CreateDemandRequest;
import realEstateMarket.demand_service.dto.request.CreateProposalRequest;
import realEstateMarket.demand_service.dto.request.UpdateDemandRequest;
import realEstateMarket.demand_service.dto.response.DemandProposalResponse;
import realEstateMarket.demand_service.dto.response.DemandResponse;
import realEstateMarket.demand_service.dto.response.UserProfileResponse;
import realEstateMarket.demand_service.entity.Demand;
import realEstateMarket.demand_service.entity.DemandProposal;
import realEstateMarket.demand_service.repository.DemandProposalRepository;
import realEstateMarket.demand_service.repository.DemandRepository;
import realEstateMarket.demand_service.specification.DemandSpecification;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.text.DecimalFormat;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class DemandService {

    private final DemandRepository demandRepository;
    private final DemandProposalRepository demandProposalRepository;
    private final ProfileClient profileClient;
    @org.springframework.beans.factory.annotation.Value("${PROPERTY_SERVICE_URL:http://localhost:8083}")
    private String propertyUrl = "http://localhost:8083";


    @org.springframework.beans.factory.annotation.Value("${notification-service.url:http://localhost:8087}")
    private String notificationUrl = "http://localhost:8087";

    @org.springframework.beans.factory.annotation.Value("${app.internal-key:landvista-internal-secret-key}")
    private String internalKey = "landvista-internal-secret-key";

    /**
     * Tạo bài đăng tìm mua bất động sản mới.
     * Mọi người dùng đã đăng ký đều có quyền đăng tin tìm mua (tối đa 15 tin đang hoạt động).
     */
    @Transactional
    public DemandResponse createDemand(CreateDemandRequest request, String accountId, String directProfileId) {
        String profileId = resolveProfileId(accountId, directProfileId);

        if (demandRepository.countByProfileIdAndStatus(profileId, "ACTIVE") >= 15) {
            throw new IllegalStateException("Bạn đã đạt giới hạn tối đa 15 bài đăng tìm đất đang hoạt động. Vui lòng đóng bớt bài cũ trước khi đăng mới.");
        }

        validateBounds(request.getMinPrice(), request.getMaxPrice(), request.getMinArea(), request.getMaxArea(), request.getMinFrontage());
        java.time.LocalDateTime expiresAt = request.getExpiresAt() != null
                ? request.getExpiresAt()
                : java.time.LocalDateTime.now().plusDays(30);
        Demand demand = Demand.builder()
                .profileId(profileId)
                .title(request.getTitle())
                .description(request.getDescription())
                .purchasePurpose(request.getPurchasePurpose())
                .purchaseTimeframe(request.getPurchaseTimeframe())
                .legalRequirement(request.getLegalRequirement())
                .minFrontage(request.getMinFrontage())
                .roadAccess(request.getRoadAccess())
                .locationNote(request.getLocationNote())
                .priorityCriteria(request.getPriorityCriteria())
                .minPrice(request.getMinPrice())
                .maxPrice(request.getMaxPrice())
                .desiredPropertyType(request.getDesiredPropertyType())
                .desiredCity(request.getDesiredCity())
                .desiredDistrict(request.getDesiredDistrict())
                .desiredWard(request.getDesiredWard())
                .minArea(request.getMinArea())
                .maxArea(request.getMaxArea())
                .desiredBedrooms(request.getDesiredBedrooms())
                .desiredBathrooms(request.getDesiredBathrooms())
                .expiresAt(expiresAt)
                .status("ACTIVE")
                .build();

        Demand saved = demandRepository.save(demand);
        return mapToDemandResponse(saved);
    }

    @org.springframework.scheduling.annotation.Scheduled(fixedDelay = 3600000)
    @Transactional
    public void autoCloseExpiredDemands() {
        List<Demand> expired = demandRepository.findByStatusAndExpiresAtBefore("ACTIVE", java.time.LocalDateTime.now());
        for (Demand d : expired) {
            d.setStatus("CLOSED");
            demandRepository.save(d);
        }
    }

    /**
     * Lấy chi tiết bài đăng tìm mua theo ID
     */
    @Transactional(readOnly = true)
    public DemandResponse getDemandById(String id) {
        Demand demand = demandRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bài đăng tìm mua với ID: " + id));
        return mapToDemandResponse(demand);
    }

    /**
     * Tìm kiếm và lọc danh sách bài đăng tìm mua có phân trang
     */
    @Transactional(readOnly = true)
    public Page<DemandResponse> filterDemands(
            String keyword,
            String city,
            String district,
            String ward,
            String propertyType,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Double minArea,
            Double maxArea,
            String status,
            Pageable pageable) {

        Specification<Demand> spec = DemandSpecification.filterDemands(
                keyword, city, district, ward, propertyType, minPrice, maxPrice, minArea, maxArea, status
        );

        Page<Demand> demandPage = demandRepository.findAll(spec, pageable);
        List<DemandResponse> responseList = demandPage.getContent().stream()
                .map(this::mapToDemandResponse)
                .collect(Collectors.toList());

        return new PageImpl<>(responseList, pageable, demandPage.getTotalElements());
    }

    /**
     * Lấy danh sách các bài đăng tìm mua của tài khoản hiện tại
     */
    @Transactional(readOnly = true)
    public Page<DemandResponse> getMyDemands(String accountId, String directProfileId, Pageable pageable) {
        String profileId = resolveProfileId(accountId, directProfileId);
        Page<Demand> demandPage = demandRepository.findByProfileIdOrderByCreatedAtDesc(profileId, pageable);

        List<DemandResponse> responseList = demandPage.getContent().stream()
                .map(this::mapToDemandResponse)
                .collect(Collectors.toList());

        return new PageImpl<>(responseList, pageable, demandPage.getTotalElements());
    }

    /**
     * Cập nhật bài đăng tìm mua
     */
    @Transactional
    public DemandResponse updateDemand(String id, UpdateDemandRequest request, String accountId, String directProfileId) {
        Demand demand = demandRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bài đăng tìm mua với ID: " + id));

        String profileId = resolveProfileId(accountId, directProfileId);
        if (!demand.getProfileId().equals(profileId)) {
            throw new RuntimeException("Bạn không có quyền chỉnh sửa bài đăng này!");
        }

        if (request.getTitle() != null && !request.getTitle().isBlank()) {
            demand.setTitle(request.getTitle());
        }
        if (request.getDescription() != null) {
            demand.setDescription(request.getDescription());
        }
        if (request.getMinPrice() != null) {
            demand.setMinPrice(request.getMinPrice());
        }
        if (request.getMaxPrice() != null) {
            demand.setMaxPrice(request.getMaxPrice());
        }
        if (request.getDesiredPropertyType() != null) {
            demand.setDesiredPropertyType(request.getDesiredPropertyType());
        }
        if (request.getDesiredCity() != null) {
            demand.setDesiredCity(request.getDesiredCity());
        }
        if (request.getDesiredDistrict() != null) {
            demand.setDesiredDistrict(request.getDesiredDistrict());
        }
        if (request.getDesiredWard() != null) {
            demand.setDesiredWard(request.getDesiredWard());
        }
        if (request.getMinArea() != null) {
            demand.setMinArea(request.getMinArea());
        }
        if (request.getMaxArea() != null) {
            demand.setMaxArea(request.getMaxArea());
        }
        if (request.getDesiredBedrooms() != null) {
            demand.setDesiredBedrooms(request.getDesiredBedrooms());
        }
        if (request.getDesiredBathrooms() != null) {
            demand.setDesiredBathrooms(request.getDesiredBathrooms());
        }
        if (request.getStatus() != null) {
            String nextStatus = request.getStatus().trim().toUpperCase();
            if (java.util.Set.of("HIDDEN", "REMOVED", "REJECTED").contains(demand.getStatus())) {
                throw new RuntimeException("Bài đăng đang bị Quản trị viên ẩn hoặc gỡ bỏ, không thể tự mở lại!");
            }
            if (!java.util.Set.of("ACTIVE", "CLOSED", "MATCHED").contains(nextStatus)) {
                throw new IllegalArgumentException("Trạng thái cập nhật không hợp lệ.");
            }
            demand.setStatus(nextStatus);
        }
        if (request.getExpiresAt() != null) {
            demand.setExpiresAt(request.getExpiresAt());
        }

        if (request.getPurchasePurpose() != null) demand.setPurchasePurpose(request.getPurchasePurpose());
        if (request.getPurchaseTimeframe() != null) demand.setPurchaseTimeframe(request.getPurchaseTimeframe());
        if (request.getLegalRequirement() != null) demand.setLegalRequirement(request.getLegalRequirement());
        if (request.getMinFrontage() != null) demand.setMinFrontage(request.getMinFrontage());
        if (request.getRoadAccess() != null) demand.setRoadAccess(request.getRoadAccess());
        if (request.getLocationNote() != null) demand.setLocationNote(request.getLocationNote());
        if (request.getPriorityCriteria() != null) demand.setPriorityCriteria(request.getPriorityCriteria());
        validateBounds(demand.getMinPrice(), demand.getMaxPrice(), demand.getMinArea(), demand.getMaxArea(), demand.getMinFrontage());
        Demand updated = demandRepository.save(demand);
        return mapToDemandResponse(updated);
    }

    /**
     * Đóng bài đăng tìm kiếm
     */
    @Transactional
    public DemandResponse closeDemand(String id, String accountId, String directProfileId) {
        Demand demand = demandRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bài đăng tìm mua với ID: " + id));

        String profileId = resolveProfileId(accountId, directProfileId);
        if (!demand.getProfileId().equals(profileId)) {
            throw new RuntimeException("Bạn không có quyền đóng bài đăng này!");
        }

        demand.setStatus("CLOSED");
        Demand updated = demandRepository.save(demand);
        return mapToDemandResponse(updated);
    }

    /**
     * Người bán gửi đề xuất BĐS phù hợp cho bài tìm mua
     */
    @Transactional
    public DemandProposalResponse createProposal(String demandId, CreateProposalRequest request, String accountId, String directProfileId) {
        Demand demand = demandRepository.findById(demandId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bài đăng tìm mua với ID: " + demandId));

        if (!"ACTIVE".equalsIgnoreCase(demand.getStatus()) || (demand.getExpiresAt() != null && !demand.getExpiresAt().isAfter(LocalDateTime.now()))) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.CONFLICT,"Bài tìm mua đã đóng hoặc hết hạn.");
        }

        String sellerProfileId = resolveProfileId(accountId, directProfileId);

        if (demand.getProfileId().equals(sellerProfileId)) {
            throw new RuntimeException("Bạn không thể tự gửi đề xuất cho bài đăng của chính mình!");
        }

        UserProfileResponse seller = profileClient.getProfileById(sellerProfileId);
        if (seller == null || !java.util.Set.of("VERIFIED", "APPROVED").contains(java.util.Objects.toString(seller.getKycStatus(), ""))) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN,"Cần xác thực người bán trước khi gửi đề xuất.");
        }
        java.util.Map<?,?> listing;
        try {
            listing = org.springframework.web.client.RestClient.create(propertyUrl).get()
                    .uri("/api/properties/{id}", request.getPropertyId()).retrieve().body(java.util.Map.class);
        } catch (Exception e) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST,"Không tải được bất động sản đề xuất.");
        }
        if (listing == null || !sellerProfileId.equals(listing.get("profileId")) || !"AVAILABLE".equals(listing.get("status"))) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST,"Chỉ được đề xuất bài đang bán thuộc tài khoản của bạn.");
        }
        if (listing.get("expiresAt") instanceof String expiry && !LocalDateTime.parse(expiry).isAfter(LocalDateTime.now())) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.CONFLICT,"Bất động sản đã hết hạn.");
        }
        if (demandProposalRepository.existsByDemandIdAndPropertyId(demandId, request.getPropertyId())) {
            throw new RuntimeException("Bất động sản này đã được gửi đề xuất cho bài đăng này trước đó!");
        }

        DemandProposal proposal = DemandProposal.builder()
                .demandId(demandId)
                .sellerProfileId(sellerProfileId)
                .propertyId(request.getPropertyId())
                .note(request.getNote())
                .status("PENDING")
                .build();

        DemandProposal saved = demandProposalRepository.save(proposal);
        notifyProfile(demand.getProfileId(),
                "Có đề xuất bất động sản mới!",
                "Một người bán vừa gửi đề xuất bất động sản phù hợp cho bài tìm đất \"" + demand.getTitle() + "\".",
                "DEMAND_PROPOSAL",
                demand.getId());
        return mapToProposalResponse(saved);
    }

    /**
     * Lấy danh sách các đề xuất của một bài tìm mua
     */
    @Transactional(readOnly = true)
    public List<DemandProposalResponse> getProposalsByDemandId(String demandId, String accountId, String directProfileId) {
        Demand demand = demandRepository.findById(demandId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bài đăng tìm mua với ID: " + demandId));

        String profileId = resolveProfileId(accountId, directProfileId);
        if (!demand.getProfileId().equals(profileId)) {
            throw new RuntimeException("Chỉ chủ bài đăng mới có quyền xem danh sách đề xuất!");
        }

        List<DemandProposal> proposals = demandProposalRepository.findByDemandIdOrderByCreatedAtDesc(demandId);
        return proposals.stream().map(this::mapToProposalResponse).collect(Collectors.toList());
    }

    /**
     * Lấy danh sách bình luận / đề xuất công khai của một bài tìm mua (ẩn SĐT người bán).
     */
    @Transactional(readOnly = true)
    public List<DemandProposalResponse> getPublicProposalsByDemandId(String demandId) {
        Demand demand = demandRepository.findById(demandId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bài đăng tìm mua với ID: " + demandId));
        String status = demand.getStatus() == null ? "" : demand.getStatus().toUpperCase();
        if (!java.util.Set.of("ACTIVE", "CLOSED", "MATCHED").contains(status)) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.FORBIDDEN, "Bài đăng không khả dụng công khai.");
        }
        return demandProposalRepository.findByDemandIdOrderByCreatedAtDesc(demandId).stream()
                .map(this::mapToProposalResponse)
                .collect(Collectors.toList());
    }

    /**
     * Chủ bài đăng chấp nhận hoặc từ chối đề xuất
     */
    @Transactional
    public DemandProposalResponse updateProposalStatus(String proposalId, String status, String accountId, String directProfileId) {
        DemandProposal proposal = demandProposalRepository.findById(proposalId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đề xuất với ID: " + proposalId));

        Demand demand = demandRepository.findById(proposal.getDemandId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bài đăng tương ứng!"));

        String profileId = resolveProfileId(accountId, directProfileId);
        if (!demand.getProfileId().equals(profileId)) {
            throw new RuntimeException("Chỉ chủ bài đăng mới có quyền phản hồi đề xuất!");
        }

        String upperStatus = status.trim().toUpperCase();
        if (!"ACCEPTED".equals(upperStatus) && !"REJECTED".equals(upperStatus)) {
            throw new RuntimeException("Trạng thái không hợp lệ! Chỉ chấp nhận: ACCEPTED hoặc REJECTED.");
        }

        if (upperStatus.equals(proposal.getStatus())) return mapToProposalResponse(proposal);
        if (!"PENDING".equals(proposal.getStatus()) || !"ACTIVE".equals(demand.getStatus())
                || (demand.getExpiresAt() != null && !demand.getExpiresAt().isAfter(LocalDateTime.now()))) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.CONFLICT,"Đề xuất đã được xử lý hoặc bài tìm mua không còn hiệu lực.");
        }
        proposal.setStatus(upperStatus);
        DemandProposal updated = demandProposalRepository.save(proposal);

        if ("ACCEPTED".equals(upperStatus)) {
            demand.setStatus("MATCHED");
            demandRepository.save(demand);
        }

        notifyProfile(proposal.getSellerProfileId(),
                "ACCEPTED".equals(upperStatus) ? "Đề xuất BĐS của bạn đã được chấp nhận!" : "Đề xuất BĐS đã bị từ chối",
                "Chủ bài tìm đất \"" + demand.getTitle() + "\" đã phản hồi đề xuất của bạn: " + upperStatus + ".",
                "DEMAND_PROPOSAL",
                demand.getId());

        return mapToProposalResponse(updated);
    }

    public void notifyProfile(String profileId, String title, String message, String type, String relatedId) {
        if (profileId == null || internalKey == null || internalKey.isBlank()) return;
        try {
            UserProfileResponse profile = profileClient.getProfileById(profileId);
            if (profile == null || profile.getAccountId() == null) return;
            org.springframework.web.client.RestClient.create(notificationUrl)
                    .post()
                    .uri("/internal/notifications")
                    .header("X-Internal-Key", internalKey)
                    .body(java.util.Map.of(
                            "accountId", profile.getAccountId(),
                            "title", title,
                            "message", message,
                            "type", type,
                            "relatedId", relatedId == null ? "" : relatedId
                    ))
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception ignored) {
            // Best-effort notification delivery
        }
    }

    // --- Helper Methods ---

    private String resolveProfileId(String accountId, String directProfileId) {
        if (accountId != null && !accountId.isBlank()) {
            try {
                UserProfileResponse profile = profileClient.getProfileByAccountId(accountId);
                if (profile != null && profile.getId() != null) {
                    return profile.getId();
                }
            } catch (Exception e) {
                log.warn("Không thể lấy profile qua ProfileClient cho accountId: {}", accountId);
            }
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_GATEWAY,
                    "Không tải được hồ sơ tài khoản."
            );
        }
        if (directProfileId != null && !directProfileId.isBlank()) {
            return directProfileId;
        }
        throw new RuntimeException("Không xác định được thông tin người dùng (thiếu X-Account-Id hoặc profileId)!");
    }

    private void validateBounds(BigDecimal minPrice, BigDecimal maxPrice, Double minArea, Double maxArea, Double frontage) {
        if (maxPrice != null && maxPrice.signum() <= 0 || minPrice != null && minPrice.signum() < 0 || minPrice != null && maxPrice != null && minPrice.compareTo(maxPrice) > 0)
            throw new IllegalArgumentException("Khoảng tài chính không hợp lệ.");
        for (Double value : new Double[]{minArea, maxArea, frontage}) if (value != null && (!Double.isFinite(value) || value <= 0)) throw new IllegalArgumentException("Diện tích và mặt tiền phải lớn hơn 0.");
        if (minArea != null && maxArea != null && minArea > maxArea) throw new IllegalArgumentException("Diện tích tối đa phải lớn hơn hoặc bằng diện tích tối thiểu.");
    }

    private DemandResponse mapToDemandResponse(Demand demand) {
        Long proposalsCount = 0L;
        try {
            proposalsCount = demandProposalRepository.countByDemandId(demand.getId());
        } catch (Exception ignored) {}

        String posterAccountId = null;
        String posterName = null;
        String posterAvatar = null;
        try {
            UserProfileResponse profile = profileClient.getProfileById(demand.getProfileId());
            if (profile != null) {
                posterAccountId = profile.getAccountId();
                posterName = profile.getFullName();
                posterAvatar = profile.getAvatarUrl();
            }
        } catch (Exception ignored) {}

        return DemandResponse.builder()
                .id(demand.getId())
                .profileId(demand.getProfileId())
                .posterAccountId(posterAccountId)
                .updatedAt(demand.getUpdatedAt())
                .posterName(posterName)
                .posterAvatar(posterAvatar)
                .title(demand.getTitle())
                .description(demand.getDescription())
                .purchasePurpose(demand.getPurchasePurpose())
                .purchaseTimeframe(demand.getPurchaseTimeframe())
                .legalRequirement(demand.getLegalRequirement())
                .minFrontage(demand.getMinFrontage())
                .roadAccess(demand.getRoadAccess())
                .locationNote(demand.getLocationNote())
                .priorityCriteria(demand.getPriorityCriteria())
                .minPrice(demand.getMinPrice())
                .maxPrice(demand.getMaxPrice())
                .formattedPrice(formatFinancialBudget(demand.getMinPrice(), demand.getMaxPrice()))
                .desiredPropertyType(demand.getDesiredPropertyType())
                .desiredCity(demand.getDesiredCity())
                .desiredDistrict(demand.getDesiredDistrict())
                .desiredWard(demand.getDesiredWard())
                .fullLocation(buildFullLocation(demand.getDesiredWard(), demand.getDesiredDistrict(), demand.getDesiredCity()))
                .minArea(demand.getMinArea())
                .maxArea(demand.getMaxArea())
                .desiredBedrooms(demand.getDesiredBedrooms())
                .desiredBathrooms(demand.getDesiredBathrooms())
                .status(demand.getStatus()).moderationReason(demand.getModerationReason())
                .createdAt(demand.getCreatedAt())
                .expiresAt(demand.getExpiresAt())
                .proposalsCount(proposalsCount)
                .build();
    }

    private DemandProposalResponse mapToProposalResponse(DemandProposal proposal) {
        String sellerName = null;
        String sellerPhoneNumber = null;
        try {
            UserProfileResponse profile = profileClient.getProfileById(proposal.getSellerProfileId());
            if (profile != null) {
                sellerName = profile.getFullName();
                // Chỉ hiển thị số điện thoại nếu đề xuất đã được chấp nhận (ACCEPTED)
                if ("ACCEPTED".equalsIgnoreCase(proposal.getStatus())) {
                    sellerPhoneNumber = profile.getPhoneNumber();
                } else if (profile.getPhoneNumber() != null && profile.getPhoneNumber().length() >= 7) {
                    // Ẩn 3 số giữa
                    String p = profile.getPhoneNumber();
                    sellerPhoneNumber = p.substring(0, 4) + "***" + p.substring(p.length() - 3);
                }
            }
        } catch (Exception ignored) {}

        return DemandProposalResponse.builder()
                .id(proposal.getId())
                .demandId(proposal.getDemandId())
                .sellerProfileId(proposal.getSellerProfileId())
                .sellerName(sellerName)
                .sellerPhoneNumber(sellerPhoneNumber)
                .propertyId(proposal.getPropertyId())
                .note(proposal.getNote())
                .status(proposal.getStatus())
                .createdAt(proposal.getCreatedAt())
                .build();
    }

    private String formatFinancialBudget(BigDecimal minPrice, BigDecimal maxPrice) {
        if (minPrice == null && maxPrice == null) {
            return "Thương lượng";
        }
        DecimalFormat df = new DecimalFormat("#,###");
        if (minPrice == null || minPrice.compareTo(BigDecimal.ZERO) == 0) {
            if (maxPrice == null) return "Thương lượng";
            return "Tài chính: Dưới " + df.format(maxPrice) + " VND";
        }
        if (maxPrice == null) {
            return "Tài chính: Từ " + df.format(minPrice) + " VND";
        }
        return "Tài chính: " + df.format(minPrice) + " - " + df.format(maxPrice) + " VND";
    }

    private String buildFullLocation(String ward, String district, String city) {
        StringBuilder sb = new StringBuilder();
        if (ward != null && !ward.isBlank()) sb.append(ward.trim());
        if (district != null && !district.isBlank()) {
            if (!sb.isEmpty()) sb.append(", ");
            sb.append(district.trim());
        }
        if (city != null && !city.isBlank()) {
            if (!sb.isEmpty()) sb.append(", ");
            sb.append(city.trim());
        }
        return sb.toString();
    }
}
