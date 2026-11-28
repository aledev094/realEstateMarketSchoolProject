package realEstateMarket.property_service.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import realEstateMarket.property_service.dto.request.CommentRequest;
import realEstateMarket.property_service.dto.request.CreatePropertyRequest;
import realEstateMarket.property_service.dto.request.UpdatePropertyRequest;
import realEstateMarket.property_service.service.PropertyService;
import org.springframework.data.domain.Sort;
import java.math.BigDecimal;

import java.util.List;

@RestController
@RequestMapping("/api/properties")
@RequiredArgsConstructor
public class PropertyController {

    private final PropertyService propertyService;
    private final realEstateMarket.property_service.client.AccountSessionClient accountSessionClient;

    // Dùng @ModelAttribute để có thể nhận cả JSON/Text và List<File> trong cùng 1 request form-data
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> createProperty(
            @ModelAttribute CreatePropertyRequest request,
            @RequestParam(value = "images", required = false) List<MultipartFile> images,
            @RequestParam(value = "documents", required = false) List<MultipartFile> documents,
            // Hứng accountId từ Gateway (hoặc trích xuất từ JWT)
            @RequestHeader("X-Account-Id") String accountId) {
        try {
            // Truyền accountId vào Service
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(propertyService.createProperty(request, images, documents, accountId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getPropertyDetail(@PathVariable String id) {
        try {
            return ResponseEntity.ok(propertyService.getPropertyDetail(id));
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    // Lấy danh sách phân trang (Ví dụ: GET /api/properties?page=0&size=10)
    @GetMapping
    public ResponseEntity<?> getAllProperties(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        try {
            org.springframework.data.domain.Pageable pageable = org.springframework.data.domain.PageRequest.of(page, size);
            return ResponseEntity.ok(propertyService.getAllProperties(pageable));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/seller/{profileId}")
    public java.util.List<realEstateMarket.property_service.dto.response.PropertyResponse> sellerProperties(@PathVariable String profileId) {
        return propertyService.publicSellerProperties(profileId);
    }

    @GetMapping("/my-listings")
    public java.util.List<realEstateMarket.property_service.dto.response.PropertyResponse> myListings(@RequestHeader("Authorization") String token) {
        return propertyService.ownProperties(accountSessionClient.requireAccountId(token));
    }
    // Cập nhật BĐS
    @PutMapping("/{id}")
    public ResponseEntity<?> updateProperty(
            @PathVariable String id,
            @RequestBody UpdatePropertyRequest request,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        String accountId = accountSessionClient.requireAccountId(authorization);
        try {
            return ResponseEntity.ok(propertyService.updateProperty(id, request, accountId));
        } catch (org.springframework.web.server.ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }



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
            @RequestParam(required = false) String status, // Bạn có thể để null để lấy tất cả, hoặc set "AVAILABLE"
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        try {
            // Sắp xếp bài đăng mới nhất lên đầu tiên
            org.springframework.data.domain.Pageable pageable =
                    org.springframework.data.domain.PageRequest.of(page, size, Sort.by("createdAt").descending());

            return ResponseEntity.ok(propertyService.filterProperties(
                    city, district, ward, propertyType, minPrice, maxPrice, minArea, maxArea, status, pageable));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 1. Dành cho Admin duyệt bài
    @PatchMapping("/{id}/approve")
    public ResponseEntity<?> approveProperty(@PathVariable String id) {
        try {
            // (Thực tế sau này sẽ có check Role Admin thông qua Gateway/JWT)
            return ResponseEntity.ok(propertyService.approveProperty(id));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PatchMapping("/{id}/moderation")
    public ResponseEntity<?> moderateProperty(@PathVariable String id, @RequestParam String status,
            @RequestHeader("Authorization") String token,
            @RequestBody(required = false) java.util.Map<String,String> body) {
        accountSessionClient.requireAdmin(token);
        String reason = body == null ? "" : body.getOrDefault("reason", "");
        if (java.util.Set.of("REJECTED","HIDDEN","REMOVED").contains(status) && reason.isBlank())
            return ResponseEntity.badRequest().body("Vui lòng nhập lý do.");
        try { return ResponseEntity.ok(propertyService.moderateProperty(id, status, reason)); }
        catch (IllegalArgumentException | IllegalStateException e) { return ResponseEntity.badRequest().body(e.getMessage()); }
    }

    // 2. Dành cho Seller đổi trạng thái bài (VD: truyền chuỗi "SOLD" vào param)
    @PatchMapping("/{id}/status")
    public ResponseEntity<?> changeStatus(
            @PathVariable String id,
            @RequestParam String status,
            @RequestHeader("X-Account-Id") String accountId) {
        try {
            return ResponseEntity.ok(propertyService.changePropertyStatus(id, status, accountId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 3. User thêm bình luận vào bài đăng
    @PostMapping("/{id}/comments")
    public ResponseEntity<?> addComment(
            @PathVariable String id,
            @RequestBody CommentRequest request,
            @RequestHeader("X-Account-Id") String accountId) {
        try {
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(propertyService.addComment(id, request, accountId));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // 4. Lấy danh sách bình luận của bài đăng
    @GetMapping("/{id}/comments")
    public ResponseEntity<?> getComments(@PathVariable String id) {
        return ResponseEntity.ok(propertyService.getComments(id));
    }
}
