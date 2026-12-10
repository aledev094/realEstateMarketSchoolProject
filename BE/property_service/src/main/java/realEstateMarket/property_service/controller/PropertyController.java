package realEstateMarket.property_service.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import realEstateMarket.property_service.client.AccountSessionClient;
import realEstateMarket.property_service.dto.request.CommentRequest;
import realEstateMarket.property_service.dto.request.CreatePropertyRequest;
import realEstateMarket.property_service.dto.request.UpdatePropertyRequest;
import realEstateMarket.property_service.dto.response.PropertyResponse;
import realEstateMarket.property_service.service.PropertyService;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/properties")
@RequiredArgsConstructor
public class PropertyController {

    private final PropertyService propertyService;
    private final AccountSessionClient accountSessionClient;

    // 1. TẠO BÀI ĐĂNG (Xác thực bằng JWT, kiểm tra KYC VERIFIED trong PropertyService)
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> createProperty(
            @jakarta.validation.Valid @ModelAttribute CreatePropertyRequest request,
            @RequestParam(value = "images", required = false) List<MultipartFile> images,
            @RequestParam(value = "documents", required = false) List<MultipartFile> documents,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        String accountId = accountSessionClient.requireAccountId(authorization);
        try {
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(propertyService.createProperty(request, images, documents, accountId));
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 2. LẤY CHI TIẾT BĐS
    @GetMapping("/{id}")
    public ResponseEntity<?> getPropertyDetail(@PathVariable String id,
            @RequestHeader(value="Authorization", required=false) String authorization) {
        try {
            PropertyResponse item = propertyService.getPropertyDetail(id);
            if (!Set.of("AVAILABLE", "APPROVED", "SOLD").contains(item.getStatus()) && !accountSessionClient.isAdmin(authorization)) {
                String owner = accountSessionClient.requireAccountId(authorization);
                boolean owns = propertyService.ownsListing(owner,item.getProfileId());
                if (!owns) return ResponseEntity.notFound().build();
            }
            return ResponseEntity.ok(item);
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    // 3. LẤY DANH SÁCH BĐS (Admin xem toàn bộ trạng thái; Public chỉ xem AVAILABLE ưu tiên VIP)
    @GetMapping
    public ResponseEntity<?> getAllProperties(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        try {
            Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
            if (accountSessionClient.isAdmin(authorization)) {
                return ResponseEntity.ok(propertyService.getAllProperties(pageable));
            }
            return ResponseEntity.ok(propertyService.getPublicProperties(pageable));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/seller/{profileId}")
    public List<PropertyResponse> sellerProperties(@PathVariable String profileId) {
        return propertyService.publicSellerProperties(profileId);
    }

    @GetMapping("/my-listings")
    public List<PropertyResponse> myListings(@RequestHeader("Authorization") String token) {
        return propertyService.ownProperties(accountSessionClient.requireAccountId(token));
    }

    // 4. CẬP NHẬT BÀI ĐĂNG (Chủ bài đăng xác thực qua JWT)
    @PutMapping("/{id}")
    public ResponseEntity<?> updateProperty(
            @PathVariable String id,
            @RequestBody UpdatePropertyRequest request,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        String accountId = accountSessionClient.requireAccountId(authorization);
        try {
            return ResponseEntity.ok(propertyService.updateProperty(id, request, accountId));
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 5. LỌC BẤT ĐỘNG SẢN (Ưu tiên VIP, mặc định AVAILABLE nếu không phải Admin)
    @GetMapping("/filter")
    public ResponseEntity<?> filterProperties(
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String district,
            @RequestParam(required = false) String ward,
            @RequestParam(required = false) String propertyType,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Double minArea,
            @RequestParam(required = false) Double maxArea,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        try {
            String effectiveStatus = (status != null && !status.isBlank() && accountSessionClient.isAdmin(authorization))
                    ? status
                    : "AVAILABLE";
            Pageable pageable = PageRequest.of(page, size, Sort.by(
                    Sort.Order.desc("priorityUntil"),
                    Sort.Order.desc("createdAt")
            ));
            return ResponseEntity.ok(propertyService.filterProperties(
                    city, district, ward, propertyType, minPrice, maxPrice, minArea, maxArea, effectiveStatus, pageable));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 6. DUYỆT BÀI ĐĂNG (Chỉ ADMIN qua JWT)
    @PatchMapping("/{id}/approve")
    public ResponseEntity<?> approveProperty(
            @PathVariable String id,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        accountSessionClient.requireAdmin(authorization);
        try {
            return ResponseEntity.ok(propertyService.approveProperty(id));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PatchMapping("/{id}/moderation")
    public ResponseEntity<?> moderateProperty(
            @PathVariable String id,
            @RequestParam String status,
            @RequestHeader("Authorization") String token,
            @RequestBody(required = false) Map<String, String> body) {
        accountSessionClient.requireAdmin(token);
        String reason = body == null ? "" : body.getOrDefault("reason", "");
        if (Set.of("REJECTED", "HIDDEN", "REMOVED").contains(status) && reason.isBlank()) {
            return ResponseEntity.badRequest().body("Vui lòng nhập lý do.");
        }
        try {
            return ResponseEntity.ok(propertyService.moderateProperty(id, status, reason));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 7. THAY ĐỔI TRẠNG THÁI (SOLD/HIDDEN/AVAILABLE đã duyệt) - Chủ bài đăng xác thực qua JWT
    @PatchMapping("/{id}/status")
    public ResponseEntity<?> changeStatus(
            @PathVariable String id,
            @RequestParam String status,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        String accountId = accountSessionClient.requireAccountId(authorization);
        try {
            return ResponseEntity.ok(propertyService.changePropertyStatus(id, status, accountId));
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 8. THÊM BÌNH LUẬN (Bắt buộc đăng nhập qua JWT)
    @PostMapping("/{id}/comments")
    public ResponseEntity<?> addComment(
            @PathVariable String id,
            @Valid @RequestBody CommentRequest request,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        String accountId = accountSessionClient.requireAccountId(authorization);
        try {
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(propertyService.addComment(id, request, accountId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 9. LẤY DANH SÁCH BÌNH LUẬN (Ai cũng xem được)
    @GetMapping("/{id}/comments")
    public ResponseEntity<?> getComments(@PathVariable String id) {
        return ResponseEntity.ok(propertyService.getComments(id));
    }
}
