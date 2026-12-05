package realEstateMarket.booking_service.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import realEstateMarket.booking_service.dto.request.CreateBookingRequest;
import realEstateMarket.booking_service.dto.request.UpdateBookingStatusRequest;
import realEstateMarket.booking_service.service.BookingService;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@CrossOrigin(originPatterns = "*")
@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;
    private final realEstateMarket.booking_service.client.BookingSession sessions;

    @Value("${app.internal-key:landvista-internal-secret-key}")
    private String internalKey;

    private boolean isValidInternalKey(String providedKey) {
        return internalKey != null && !internalKey.isBlank() && providedKey != null
                && MessageDigest.isEqual(internalKey.getBytes(StandardCharsets.UTF_8), providedKey.getBytes(StandardCharsets.UTF_8));
    }

    /**
     * 1. Gửi yêu cầu hẹn gặp mặt (từ bài đăng bán BĐS hoặc bài đăng tìm mua)
     */
    @PostMapping
    public ResponseEntity<?> createBooking(
            @Valid @RequestBody CreateBookingRequest request,
            @RequestHeader(value = "Authorization", required = false) String token,
            @RequestParam(value = "profileId", required = false) String profileId) {
        String accountId=sessions.account(token); profileId=null;
        try {
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(bookingService.createBooking(request, accountId, profileId));
        } catch (org.springframework.web.server.ResponseStatusException e) { throw e;
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /**
     * 2. Xem chi tiết thông tin cuộc hẹn
     */
    @GetMapping("/{id}")
    public ResponseEntity<?> getBookingDetail(
            @PathVariable String id,
            @RequestHeader(value = "Authorization", required = false) String token,
            @RequestParam(value = "profileId", required = false) String profileId) {
        String accountId=sessions.account(token); profileId=null;
        try {
            return ResponseEntity.ok(bookingService.getBookingById(id, accountId, profileId));
        } catch (org.springframework.web.server.ResponseStatusException e) { throw e;
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /**
     * 3. Lấy danh sách các cuộc hẹn của tôi (lọc theo role: BUYER/SELLER, status, phân trang)
     */
    @GetMapping("/my-bookings")
    public ResponseEntity<?> getMyBookings(
            @RequestHeader(value = "Authorization", required = false) String token,
            @RequestParam(value = "profileId", required = false) String profileId,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        String accountId=sessions.account(token); profileId=null;
        try {
            int safePage = Math.max(0, page);
            int safeSize = Math.min(Math.max(1, size), 50);
            Pageable pageable = org.springframework.data.domain.PageRequest.of(
                    safePage, safeSize, Sort.by("createdAt").descending()
            );
            return ResponseEntity.ok(bookingService.getMyBookings(accountId, profileId, role, status, pageable));
        } catch (org.springframework.web.server.ResponseStatusException e) { throw e;
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /**
     * 4. Cập nhật trạng thái cuộc hẹn:
     * - Người nhận (Seller) chấp nhận (CONFIRMED / ACCEPTED) hoặc từ chối (REJECTED)
     * - Hủy cuộc hẹn (CANCELLED)
     * - Đánh dấu hoàn thành gặp mặt (COMPLETED)
     */
    @PatchMapping("/{id}/status")
    public ResponseEntity<?> updateBookingStatus(
            @PathVariable String id,
            @Valid @RequestBody UpdateBookingStatusRequest request,
            @RequestHeader(value = "Authorization", required = false) String token,
            @RequestParam(value = "profileId", required = false) String profileId) {
        String accountId=sessions.account(token); profileId=null;
        try {
            return ResponseEntity.ok(bookingService.updateBookingStatus(id, request, accountId, profileId));
        } catch (org.springframework.web.server.ResponseStatusException e) { throw e;
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /**
     * 5. Kiểm tra điều kiện đánh giá (Review Eligibility API):
     * Sau khi người bán và người đăng tìm đã chấp nhận yêu cầu gặp mặt, người gửi mới có quyền đánh giá.
     * API này trả về canReview = true/false để Profile service hoặc Frontend kiểm tra trước khi hiển thị nút "+ Tạo đánh giá".
     */
    @GetMapping("/can-review")
    public ResponseEntity<?> checkCanReview(
            @RequestParam String reviewerProfileId,
            @RequestParam String targetProfileId,
            @RequestHeader(value = "Authorization", required = false) String token,
            @RequestHeader(value = "X-Internal-Key", required = false) String reqInternalKey) {
        if (!isValidInternalKey(reqInternalKey)) {
            String accountId = sessions.account(token);
            String callerProfileId = bookingService.profileIdForAccount(accountId);
            if (!callerProfileId.equals(reviewerProfileId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Không có quyền kiểm tra điều kiện đánh giá cho tài khoản khác.");
            }
        }
        try {
            return ResponseEntity.ok(bookingService.checkCanReview(reviewerProfileId, targetProfileId));
        } catch (ResponseStatusException e) { throw e;
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
