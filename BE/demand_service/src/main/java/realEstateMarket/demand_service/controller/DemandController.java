package realEstateMarket.demand_service.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import realEstateMarket.demand_service.dto.request.CreateDemandRequest;
import realEstateMarket.demand_service.dto.request.CreateProposalRequest;
import realEstateMarket.demand_service.dto.request.UpdateDemandRequest;
import realEstateMarket.demand_service.service.DemandService;

import java.math.BigDecimal;

@CrossOrigin(originPatterns = "*")
@RestController
@RequestMapping("/api/demands")
@RequiredArgsConstructor
public class DemandController {

    private final DemandService demandService;
    private final realEstateMarket.demand_service.repository.DemandRepository demandRepository;
    @PatchMapping("/{id}/moderation")
    @org.springframework.transaction.annotation.Transactional
    public Object moderate(@PathVariable String id, @RequestParam String status, @RequestHeader("Authorization") String token, @RequestBody(required=false) java.util.Map<String,String> body) {
        var actor = org.springframework.web.client.RestClient.create("http://localhost:8081").get().uri("/api/auth/session").header("Authorization",token).retrieve().body(java.util.Map.class);
        if (actor == null || !"ADMIN".equals(actor.get("role"))) throw new org.springframework.web.server.ResponseStatusException(HttpStatus.FORBIDDEN);
        var item = demandRepository.findById(id).orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(HttpStatus.NOT_FOUND));
        String previous = item.getStatus();
        boolean allowed = status.equals(previous) || switch(status) {
            case "HIDDEN" -> "ACTIVE".equals(previous);
            case "ACTIVE" -> "HIDDEN".equals(previous) || "PENDING".equals(previous);
            case "REMOVED" -> java.util.Set.of("ACTIVE","HIDDEN","CLOSED").contains(previous);
            case "REJECTED" -> "PENDING".equals(previous);
            default -> false;
        };
        if (!allowed) throw new org.springframework.web.server.ResponseStatusException(HttpStatus.CONFLICT, "Trạng thái đã thay đổi. Hãy tải lại.");
        if (!status.equals(previous)) {
            String reason = body == null ? "" : body.getOrDefault("reason", "").trim();
            if (!"ACTIVE".equals(status) && reason.isBlank()) throw new org.springframework.web.server.ResponseStatusException(HttpStatus.BAD_REQUEST,"Vui lòng nhập lý do.");
            item.setStatus(status); item.setModerationReason(reason); demandRepository.save(item);
        }
        return demandService.getDemandById(id);
    }

    private final realEstateMarket.demand_service.service.DemandSaveService demandSaves;
    private String authenticatedAccount(String token) {
        try {
            var account = org.springframework.web.client.RestClient.create("http://localhost:8081").get().uri("/api/auth/session").header("Authorization", token).retrieve().body(java.util.Map.class);
            return account.get("id").toString();
        } catch (Exception error) { throw new org.springframework.web.server.ResponseStatusException(HttpStatus.UNAUTHORIZED, "Cần đăng nhập lại"); }
    }

    @GetMapping("/{id}/saved")
    public java.util.Map<String,Boolean> saved(@PathVariable String id,@RequestHeader("Authorization") String token){return java.util.Map.of("saved",demandSaves.saved(authenticatedAccount(token),id));}
    @PostMapping("/{id}/save")
    public java.util.Map<String,Boolean> save(@PathVariable String id,@RequestHeader("Authorization") String token){demandSaves.save(authenticatedAccount(token),id);return java.util.Map.of("saved",true);}
    @DeleteMapping("/{id}/save")
    public java.util.Map<String,Boolean> unsave(@PathVariable String id,@RequestHeader("Authorization") String token){demandSaves.remove(authenticatedAccount(token),id);return java.util.Map.of("saved",false);}

    /**
     * 1. Đăng bài tìm mua / nhu cầu bất động sản
     * Mọi người dùng đã đăng ký đều có quyền đăng
     */
    @PostMapping
    public ResponseEntity<?> createDemand(
            @Valid @RequestBody CreateDemandRequest request,
            @RequestHeader("Authorization") String token,
            @RequestHeader(value = "X-Account-Id", required = false) String accountId,
            @RequestParam(value = "profileId", required = false) String profileId) {
        String authenticatedId = authenticatedAccount(token);
        try {
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(demandService.createDemand(request, authenticatedId, null));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /**
     * 2. Xem chi tiết bài đăng tìm kiếm
     */
    @GetMapping("/{id}")
    public ResponseEntity<?> getDemandDetail(@PathVariable String id) {
        try {
            return ResponseEntity.ok(demandService.getDemandById(id));
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    /**
     * 3. Tìm kiếm, lọc và phân trang bài đăng tìm mua (hiển thị trên trang chủ và trang danh sách)
     */
    @GetMapping
    public ResponseEntity<?> filterDemands(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String district,
            @RequestParam(required = false) String ward,
            @RequestParam(required = false) String propertyType,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Double minArea,
            @RequestParam(required = false) Double maxArea,
            @RequestParam(required = false, defaultValue = "ACTIVE") String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        try {
            Pageable pageable = org.springframework.data.domain.PageRequest.of(
                    page, size, Sort.by("createdAt").descending()
            );
            return ResponseEntity.ok(demandService.filterDemands(
                    keyword, city, district, ward, propertyType, minPrice, maxPrice, minArea, maxArea, status, pageable
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /**
     * 4. Lấy danh sách các bài tìm mua của người dùng hiện tại
     */
    @GetMapping("/my-demands")
    public ResponseEntity<?> getMyDemands(
            @RequestHeader(value = "X-Account-Id", required = false) String accountId,
            @RequestParam(value = "profileId", required = false) String profileId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        try {
            Pageable pageable = org.springframework.data.domain.PageRequest.of(page, size);
            return ResponseEntity.ok(demandService.getMyDemands(accountId, profileId, pageable));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /**
     * 5. Cập nhật nội dung bài đăng tìm mua
     */
    @PutMapping("/{id}")
    public ResponseEntity<?> updateDemand(
            @PathVariable String id,
            @RequestBody UpdateDemandRequest request,
            @RequestHeader(value = "X-Account-Id", required = false) String accountId,
            @RequestParam(value = "profileId", required = false) String profileId) {
        try {
            return ResponseEntity.ok(demandService.updateDemand(id, request, accountId, profileId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /**
     * 6. Đóng bài đăng tìm mua (khi đã mua được hoặc không còn nhu cầu)
     */
    @PatchMapping("/{id}/close")
    public ResponseEntity<?> closeDemand(
            @PathVariable String id,
            @RequestHeader(value = "X-Account-Id", required = false) String accountId,
            @RequestParam(value = "profileId", required = false) String profileId) {
        try {
            return ResponseEntity.ok(demandService.closeDemand(id, accountId, profileId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /**
     * 7. Người bán gửi đề xuất BĐS cho bài tìm mua
     */
    @PostMapping("/{id}/proposals")
    public ResponseEntity<?> createProposal(
            @PathVariable("id") String demandId,
            @Valid @RequestBody CreateProposalRequest request,
            @RequestHeader(value = "X-Account-Id", required = false) String accountId,
            @RequestParam(value = "profileId", required = false) String profileId) {
        try {
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(demandService.createProposal(demandId, request, accountId, profileId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /**
     * 8. Chủ bài đăng xem danh sách đề xuất gửi tới bài đăng của mình
     */
    @GetMapping("/{id}/proposals")
    public ResponseEntity<?> getProposals(
            @PathVariable("id") String demandId,
            @RequestHeader(value = "X-Account-Id", required = false) String accountId,
            @RequestParam(value = "profileId", required = false) String profileId) {
        try {
            return ResponseEntity.ok(demandService.getProposalsByDemandId(demandId, accountId, profileId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /**
     * 9. Chủ bài đăng duyệt đề xuất (ACCEPTED / REJECTED)
     */
    @PatchMapping("/proposals/{proposalId}/status")
    public ResponseEntity<?> updateProposalStatus(
            @PathVariable String proposalId,
            @RequestParam String status,
            @RequestHeader(value = "X-Account-Id", required = false) String accountId,
            @RequestParam(value = "profileId", required = false) String profileId) {
        try {
            return ResponseEntity.ok(demandService.updateProposalStatus(proposalId, status, accountId, profileId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
