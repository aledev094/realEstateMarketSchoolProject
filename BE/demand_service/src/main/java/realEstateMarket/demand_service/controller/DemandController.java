package realEstateMarket.demand_service.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
import realEstateMarket.demand_service.dto.request.CreateDemandRequest;
import realEstateMarket.demand_service.dto.request.CreateProposalRequest;
import realEstateMarket.demand_service.dto.request.UpdateDemandRequest;
import realEstateMarket.demand_service.dto.response.DemandResponse;
import realEstateMarket.demand_service.repository.DemandRepository;
import realEstateMarket.demand_service.service.DemandSaveService;
import realEstateMarket.demand_service.service.DemandService;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Set;

@CrossOrigin(originPatterns = "*")
@RestController
@RequestMapping("/api/demands")
@RequiredArgsConstructor
public class DemandController {

    private final DemandService demandService;
    private final DemandRepository demandRepository;
    private final DemandSaveService demandSaves;

    @Value("${identity-service.url:http://localhost:8081}")
    private String identityServiceUrl = "http://localhost:8081";

    private Map<?, ?> authenticatedSession(String token) {
        if (token == null || !token.startsWith("Bearer ") || token.substring(7).isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Cần đăng nhập lại");
        }
        try {
            Map<?, ?> account = RestClient.create(identityServiceUrl)
                    .get()
                    .uri("/api/auth/session")
                    .header("Authorization", token)
                    .retrieve()
                    .body(Map.class);
            if (account == null || account.get("id") == null) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Phiên đăng nhập không hợp lệ");
            }
            return account;
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception error) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Cần đăng nhập lại");
        }
    }

    private String authenticatedAccount(String token) {
        return authenticatedSession(token).get("id").toString();
    }

    @PatchMapping("/{id}/moderation")
    @Transactional
    public Object moderate(
            @PathVariable String id,
            @RequestParam String status,
            @RequestHeader("Authorization") String token,
            @RequestBody(required = false) Map<String, String> body) {
        Map<?, ?> actor = authenticatedSession(token);
        if (!"ADMIN".equals(actor.get("role"))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        var item = demandRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        String previous = item.getStatus();
        boolean allowed = status.equals(previous) || switch (status) {
            case "HIDDEN" -> "ACTIVE".equals(previous);
            case "ACTIVE" -> "HIDDEN".equals(previous) || "PENDING".equals(previous);
            case "REMOVED" -> Set.of("ACTIVE", "HIDDEN", "CLOSED").contains(previous);
            case "REJECTED" -> "PENDING".equals(previous);
            default -> false;
        };
        if (!allowed) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Trạng thái đã thay đổi. Hãy tải lại.");
        }
        if (!status.equals(previous)) {
            String reason = body == null ? "" : body.getOrDefault("reason", "").trim();
            if (!"ACTIVE".equals(status) && reason.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vui lòng nhập lý do.");
            }
            item.setStatus(status);
            item.setModerationReason(reason);
            demandRepository.save(item);
            demandService.notifyProfile(
                    item.getProfileId(),
                    "Tin tìm đất đã được cập nhật trạng thái: " + status,
                    "Bài tìm đất \"" + item.getTitle() + "\" đã chuyển sang " + status + (reason.isBlank() ? "." : ". Lý do: " + reason),
                    "DEMAND",
                    item.getId()
            );
        }
        return demandService.getDemandById(id);
    }

    @GetMapping("/saved")
    public List<DemandResponse> listSaved(@RequestHeader("Authorization") String token) {
        String accountId = authenticatedAccount(token);
        return demandSaves.savedDemandIds(accountId).stream()
                .map(id -> {
                    try { return demandService.getDemandById(id); }
                    catch (Exception ignored) { return null; }
                })
                .filter(java.util.Objects::nonNull)
                .toList();
    }

    @GetMapping("/{id}/saved")
    public Map<String, Boolean> saved(@PathVariable String id, @RequestHeader("Authorization") String token) {
        return Map.of("saved", demandSaves.saved(authenticatedAccount(token), id));
    }

    @PostMapping("/{id}/save")
    public Map<String, Boolean> save(@PathVariable String id, @RequestHeader("Authorization") String token) {
        demandSaves.save(authenticatedAccount(token), id);
        return Map.of("saved", true);
    }

    @DeleteMapping("/{id}/save")
    public Map<String, Boolean> unsave(@PathVariable String id, @RequestHeader("Authorization") String token) {
        demandSaves.remove(authenticatedAccount(token), id);
        return Map.of("saved", false);
    }

    @PostMapping
    public ResponseEntity<?> createDemand(
            @Valid @RequestBody CreateDemandRequest request,
            @RequestHeader("Authorization") String token) {
        String authenticatedId = authenticatedAccount(token);
        try {
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(demandService.createDemand(request, authenticatedId, null));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getDemandDetail(
            @PathVariable String id,
            @RequestHeader(value = "Authorization", required = false) String token) {
        try {
            var demand = demandService.getDemandById(id);
            String status = demand.getStatus() == null ? "" : demand.getStatus().toUpperCase();
            if (!Set.of("ACTIVE", "CLOSED", "MATCHED").contains(status)) {
                Map<?, ?> actor = authenticatedSession(token);
                String actorId = String.valueOf(actor.get("id"));
                boolean isAdmin = "ADMIN".equals(actor.get("role"));
                if (!isAdmin && !actorId.equals(demand.getPosterAccountId())) {
                    return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Tin tìm mua này không khả dụng công khai.");
                }
            }
            return ResponseEntity.ok(demand);
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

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
            @RequestParam(defaultValue = "10") int size,
            @RequestHeader(value = "Authorization", required = false) String token) {
        try {
            String effectiveStatus = status;
            if ((status == null || status.isBlank() || !"ACTIVE".equalsIgnoreCase(status))) {
                boolean isAdmin = false;
                if (token != null && token.startsWith("Bearer ")) {
                    try { isAdmin = "ADMIN".equals(authenticatedSession(token).get("role")); }
                    catch (Exception ignored) {}
                }
                if (!isAdmin) effectiveStatus = "ACTIVE";
            }
            int safePage = Math.max(0, page);
            int safeSize = Math.min(Math.max(1, size), 50);
            Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by("createdAt").descending());
            return ResponseEntity.ok(demandService.filterDemands(
                    keyword, city, district, ward, propertyType, minPrice, maxPrice, minArea, maxArea, effectiveStatus, pageable
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/my-demands")
    public ResponseEntity<?> getMyDemands(
            @RequestHeader("Authorization") String token,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        String accountId = authenticatedAccount(token);
        try {
            Pageable pageable = PageRequest.of(page, size);
            return ResponseEntity.ok(demandService.getMyDemands(accountId, null, pageable));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateDemand(
            @PathVariable String id,
            @RequestBody UpdateDemandRequest request,
            @RequestHeader("Authorization") String token) {
        String accountId = authenticatedAccount(token);
        try {
            return ResponseEntity.ok(demandService.updateDemand(id, request, accountId, null));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PatchMapping("/{id}/close")
    public ResponseEntity<?> closeDemand(
            @PathVariable String id,
            @RequestHeader("Authorization") String token) {
        String accountId = authenticatedAccount(token);
        try {
            return ResponseEntity.ok(demandService.closeDemand(id, accountId, null));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/{id}/proposals/public")
    public ResponseEntity<?> getPublicProposals(@PathVariable("id") String demandId) {
        try {
            return ResponseEntity.ok(demandService.getPublicProposalsByDemandId(demandId));
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/{id}/proposals")
    public ResponseEntity<?> createProposal(
            @PathVariable("id") String demandId,
            @Valid @RequestBody CreateProposalRequest request,
            @RequestHeader("Authorization") String token) {
        String accountId = authenticatedAccount(token);
        try {
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(demandService.createProposal(demandId, request, accountId, null));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/{id}/proposals")
    public ResponseEntity<?> getProposals(
            @PathVariable("id") String demandId,
            @RequestHeader("Authorization") String token) {
        String accountId = authenticatedAccount(token);
        try {
            return ResponseEntity.ok(demandService.getProposalsByDemandId(demandId, accountId, null));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PatchMapping("/proposals/{proposalId}/status")
    public ResponseEntity<?> updateProposalStatus(
            @PathVariable String proposalId,
            @RequestParam String status,
            @RequestHeader("Authorization") String token) {
        String accountId = authenticatedAccount(token);
        try {
            return ResponseEntity.ok(demandService.updateProposalStatus(proposalId, status, accountId, null));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
