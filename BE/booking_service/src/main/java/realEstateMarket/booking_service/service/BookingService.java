package realEstateMarket.booking_service.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import realEstateMarket.booking_service.client.ProfileClient;
import realEstateMarket.booking_service.dto.request.CreateBookingRequest;
import realEstateMarket.booking_service.dto.request.UpdateBookingStatusRequest;
import realEstateMarket.booking_service.dto.response.BookingResponse;
import realEstateMarket.booking_service.dto.response.CanReviewResponse;
import realEstateMarket.booking_service.dto.response.UserProfileResponse;
import realEstateMarket.booking_service.entity.Appointment;
import realEstateMarket.booking_service.repository.AppointmentRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class BookingService {

    private final AppointmentRepository appointmentRepository;
    private final ProfileClient profileClient;
    private final realEstateMarket.booking_service.repository.BookingNoticeRepository notices;
    private final realEstateMarket.booking_service.client.BookingListingClient listings;

    /**
     * 1. Tạo yêu cầu hẹn gặp mặt (từ bài đăng bán BĐS hoặc bài đăng tìm mua)
     */
    @Transactional
    public BookingResponse createBooking(CreateBookingRequest request, String accountId, String directProfileId) {
        String buyerProfileId = resolveProfileId(accountId, directProfileId);

        if (request.getRequestId()!=null && !request.getRequestId().isBlank()) {
            var existing=appointmentRepository.findByBuyerProfileIdAndClientRequestId(buyerProfileId,request.getRequestId());
            if(existing.isPresent()) {
                var item=existing.get();
                if(!java.util.Objects.equals(item.getPropertyId(),request.getPropertyId()) || !java.util.Objects.equals(item.getDemandId(),request.getDemandId()) || !item.getSellerProfileId().equals(request.getSellerProfileId()))
                    throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.CONFLICT,"Mã yêu cầu đã được sử dụng.");
                return mapToBookingResponse(item);
            }
        }
        listings.validate(request.getPropertyId(),request.getDemandId(),request.getSellerProfileId());
        var sender=profileClient.getProfileById(buyerProfileId);
        var recipient=profileClient.getProfileById(request.getSellerProfileId());
        if(recipient==null||recipient.getAccountId()==null||sender==null||sender.getAccountId()==null)throw new IllegalArgumentException("Không tải được hồ sơ hai bên.");
        if (buyerProfileId.equals(request.getSellerProfileId())) {
            throw new RuntimeException("Bạn không thể tự tạo lịch hẹn gặp mặt với chính mình!");
        }

        if (request.getAppointmentTime().isBefore(LocalDateTime.now())) {
            throw new RuntimeException("Thời gian hẹn gặp phải ở tương lai!");
        }

        Appointment appointment = Appointment.builder()
                .clientRequestId(request.getRequestId()==null||request.getRequestId().isBlank()?null:request.getRequestId())
                .propertyId(request.getPropertyId())
                .demandId(request.getDemandId())
                .buyerProfileId(buyerProfileId)
                .sellerProfileId(request.getSellerProfileId())
                .appointmentTime(request.getAppointmentTime())
                .meetingLocation(request.getMeetingLocation())
                .meetingLink(request.getMeetingLink())
                .notes(request.getNotes())
                .status("PENDING")
                .build();

        Appointment saved = appointmentRepository.save(appointment);
        notice(recipient.getAccountId(),saved,"APPOINTMENT_REQUEST","Bạn có yêu cầu gặp mặt mới",sender.getFullName()+" muốn hẹn gặp lúc "+request.getAppointmentTime()+". Mở Cuộc hẹn để chấp nhận hoặc từ chối.");
        return mapToBookingResponse(saved);
    }

    /**
     * 2. Xem chi tiết cuộc hẹn
     */
    @Transactional(readOnly = true)
    public BookingResponse getBookingById(String id, String accountId, String directProfileId) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy cuộc hẹn với ID: " + id));

        String callerProfileId = resolveProfileId(accountId, directProfileId);
        if (!callerProfileId.equals(appointment.getBuyerProfileId()) &&
                !callerProfileId.equals(appointment.getSellerProfileId())) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN,"Bạn không có quyền xem thông tin cuộc hẹn này!");
        }

        return mapToBookingResponse(appointment);
    }

    /**
     * 3. Lấy danh sách cuộc hẹn của tôi (lọc theo role BUYER/SELLER hoặc status)
     */
    @Transactional(readOnly = true)
    public Page<BookingResponse> getMyBookings(
            String accountId,
            String directProfileId,
            String role,
            String status,
            Pageable pageable) {

        String profileId = resolveProfileId(accountId, directProfileId);
        Page<Appointment> appointmentPage;

        String normalizedStatus = (status != null && !status.isBlank()) ? status.trim().toUpperCase() : null;
        if ("BUYER".equalsIgnoreCase(role)) {
            appointmentPage = normalizedStatus != null
                    ? appointmentRepository.findByBuyerProfileIdAndStatusOrderByCreatedAtDesc(profileId, normalizedStatus, pageable)
                    : appointmentRepository.findByBuyerProfileIdOrderByCreatedAtDesc(profileId, pageable);
        } else if ("SELLER".equalsIgnoreCase(role)) {
            appointmentPage = normalizedStatus != null
                    ? appointmentRepository.findBySellerProfileIdAndStatusOrderByCreatedAtDesc(profileId, normalizedStatus, pageable)
                    : appointmentRepository.findBySellerProfileIdOrderByCreatedAtDesc(profileId, pageable);
        } else if (normalizedStatus != null) {
            appointmentPage = appointmentRepository.findByProfileIdAndStatus(profileId, normalizedStatus, pageable);
        } else {
            appointmentPage = appointmentRepository.findByProfileId(profileId, pageable);
        }

        List<BookingResponse> responses = appointmentPage.getContent().stream()
                .map(this::mapToBookingResponse)
                .collect(Collectors.toList());

        return new PageImpl<>(responses, pageable, appointmentPage.getTotalElements());
    }

    /**
     * 4. Cập nhật trạng thái cuộc hẹn:
     * - CONFIRMED / ACCEPTED: Người nhận (seller) chấp nhận lời mời gặp
     * - REJECTED: Người nhận (seller) từ chối lời mời gặp
     * - CANCELLED: Người gửi hoặc người nhận hủy cuộc hẹn
     * - COMPLETED: Đánh dấu đã hoàn thành buổi gặp mặt
     */
    @Transactional
    public BookingResponse updateBookingStatus(
            String id,
            UpdateBookingStatusRequest request,
            String accountId,
            String directProfileId) {

        String callerProfileId = resolveProfileId(accountId, directProfileId);

        Appointment appointment = appointmentRepository.findForUpdate(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy cuộc hẹn với ID: " + id));
        boolean participant=callerProfileId.equals(appointment.getBuyerProfileId())||callerProfileId.equals(appointment.getSellerProfileId());
        if(!participant)throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN,"Bạn không tham gia cuộc hẹn này.");
        String rawStatus=request.getStatus().trim().toUpperCase(java.util.Locale.ROOT);
        String targetStatus="ACCEPTED".equals(rawStatus)?"CONFIRMED":rawStatus;
        if(!java.util.Set.of("CONFIRMED","REJECTED","CANCELLED","COMPLETED").contains(targetStatus))throw new IllegalArgumentException("Trạng thái không hợp lệ.");
        if(java.util.Set.of("CONFIRMED","REJECTED").contains(targetStatus)&&!callerProfileId.equals(appointment.getSellerProfileId()))
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN,"Chỉ người nhận mới có quyền chấp nhận hoặc từ chối.");
        if(targetStatus.equals(appointment.getStatus()))return mapToBookingResponse(appointment);
        boolean allowed=switch(targetStatus) {
            case "CONFIRMED","REJECTED" -> "PENDING".equals(appointment.getStatus());
            case "CANCELLED" -> java.util.Set.of("PENDING","CONFIRMED","ACCEPTED").contains(appointment.getStatus());
            case "COMPLETED" -> java.util.Set.of("CONFIRMED","ACCEPTED").contains(appointment.getStatus())&&!appointment.getAppointmentTime().isAfter(LocalDateTime.now());
            default -> false;
        };
        if(!allowed)throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.CONFLICT,"Cuộc hẹn đã được xử lý. Vui lòng tải lại.");
        var other=profileClient.getProfileById(callerProfileId.equals(appointment.getBuyerProfileId())?appointment.getSellerProfileId():appointment.getBuyerProfileId());
        if(other==null||other.getAccountId()==null)throw new IllegalArgumentException("Không tải được người nhận thông báo.");
        appointment.setStatus(targetStatus);
        if (request.getResultFeedback() != null && !request.getResultFeedback().isBlank()) {
            appointment.setResultFeedback(request.getResultFeedback());
        }

        Appointment updated = appointmentRepository.save(appointment);
        String label=java.util.Map.of("CONFIRMED","đã được chấp nhận","REJECTED","đã bị từ chối","CANCELLED","đã bị hủy","COMPLETED","đã hoàn thành").get(targetStatus);
        notice(other.getAccountId(),updated,"APPOINTMENT_"+targetStatus,"Cập nhật yêu cầu gặp mặt","Cuộc hẹn lúc "+updated.getAppointmentTime()+" "+label+"."+(request.getResultFeedback()==null?"":" "+request.getResultFeedback()));
        return mapToBookingResponse(updated);
    }

    /**
     * 5. Kiểm tra điều kiện đánh giá (Review Eligibility):
     * "Sau khi người bán và người đăng tìm đã chấp nhận yêu cầu gặp mặt thì người gửi lời mời mới có thể đánh giá người bán khi coi profile của người bán"
     */
    @Transactional(readOnly = true)
    public CanReviewResponse checkCanReview(String reviewerProfileId, String targetProfileId) {
        if (reviewerProfileId == null || reviewerProfileId.isBlank() ||
                targetProfileId == null || targetProfileId.isBlank()) {
            return CanReviewResponse.builder()
                    .canReview(false)
                    .message("Thiếu thông tin người đánh giá hoặc người được đánh giá!")
                    .build();
        }

        if (reviewerProfileId.equals(targetProfileId)) {
            return CanReviewResponse.builder()
                    .canReview(false)
                    .reviewerProfileId(reviewerProfileId)
                    .targetProfileId(targetProfileId)
                    .message("Không thể tự đánh giá chính mình!")
                    .build();
        }

        // Tìm cuộc hẹn do reviewer gửi đến target đã được chấp nhận (CONFIRMED, ACCEPTED, COMPLETED)
        List<Appointment> acceptedList = appointmentRepository.findAcceptedAppointmentsBetween(
                reviewerProfileId, targetProfileId
        );

        if (!acceptedList.isEmpty()) {
            Appointment latest = acceptedList.get(0);
            return CanReviewResponse.builder()
                    .canReview(true)
                    .appointmentId(latest.getId())
                    .reviewerProfileId(reviewerProfileId)
                    .targetProfileId(targetProfileId)
                    .appointmentStatus(latest.getStatus())
                    .appointmentTime(latest.getAppointmentTime())
                    .message("Đủ điều kiện đánh giá: Hai bên đã chấp thuận yêu cầu gặp mặt thành công.")
                    .build();
        }

        // Kiểm tra bổ sung: Hai bên đã có cuộc hẹn được chấp thuận hai chiều không
        List<Appointment> anyAcceptedList = appointmentRepository.findAllAcceptedAppointmentsBetween(
                reviewerProfileId, targetProfileId
        );

        if (!anyAcceptedList.isEmpty()) {
            Appointment latest = anyAcceptedList.get(0);
            return CanReviewResponse.builder()
                    .canReview(true)
                    .appointmentId(latest.getId())
                    .reviewerProfileId(reviewerProfileId)
                    .targetProfileId(targetProfileId)
                    .appointmentStatus(latest.getStatus())
                    .appointmentTime(latest.getAppointmentTime())
                    .message("Đủ điều kiện đánh giá: Hai bên đã có cuộc hẹn được chấp thuận.")
                    .build();
        }

        return CanReviewResponse.builder()
                .canReview(false)
                .reviewerProfileId(reviewerProfileId)
                .targetProfileId(targetProfileId)
                .message("Bạn chưa có yêu cầu gặp mặt nào được người này chấp nhận. Không thể đánh giá!")
                .build();
    }

    private void notice(String accountId,Appointment booking,String type,String title,String message) {
        notices.save(realEstateMarket.booking_service.entity.BookingNotice.builder().accountId(accountId).bookingId(booking.getId()).type(type).title(title).message(message).read(false).build());
    }
    // --- Helper Methods ---

    public String profileIdForAccount(String accountId) {
        return resolveProfileId(accountId, null);
    }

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
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_GATEWAY,"Không tải được hồ sơ tài khoản.");
        }
        if (directProfileId != null && !directProfileId.isBlank()) {
            return directProfileId;
        }
        throw new RuntimeException("Không xác định được danh tính người dùng (thiếu X-Account-Id hoặc profileId)!");
    }

    private BookingResponse mapToBookingResponse(Appointment appointment) {
        String buyerName = null;
        String buyerPhone = null;
        String buyerAvatar = null;
        try {
            UserProfileResponse buyerProfile = profileClient.getProfileById(appointment.getBuyerProfileId());
            if (buyerProfile != null) {
                buyerName = buyerProfile.getFullName();
                buyerAvatar = buyerProfile.getAvatarUrl();
                // Chỉ hiện sđt đầy đủ nếu cuộc hẹn đã CONFIRMED/COMPLETED
                if ("CONFIRMED".equalsIgnoreCase(appointment.getStatus()) ||
                        "COMPLETED".equalsIgnoreCase(appointment.getStatus())) {
                    buyerPhone = buyerProfile.getPhoneNumber();
                } else if (buyerProfile.getPhoneNumber() != null && buyerProfile.getPhoneNumber().length() >= 7) {
                    String p = buyerProfile.getPhoneNumber();
                    buyerPhone = p.substring(0, 4) + "***" + p.substring(p.length() - 3);
                }
            }
        } catch (Exception ignored) {}

        String sellerName = null;
        String sellerPhone = null;
        String sellerAvatar = null;
        try {
            UserProfileResponse sellerProfile = profileClient.getProfileById(appointment.getSellerProfileId());
            if (sellerProfile != null) {
                sellerName = sellerProfile.getFullName();
                sellerAvatar = sellerProfile.getAvatarUrl();
                if ("CONFIRMED".equalsIgnoreCase(appointment.getStatus()) ||
                        "COMPLETED".equalsIgnoreCase(appointment.getStatus())) {
                    sellerPhone = sellerProfile.getPhoneNumber();
                } else if (sellerProfile.getPhoneNumber() != null && sellerProfile.getPhoneNumber().length() >= 7) {
                    String p = sellerProfile.getPhoneNumber();
                    sellerPhone = p.substring(0, 4) + "***" + p.substring(p.length() - 3);
                }
            }
        } catch (Exception ignored) {}

        return BookingResponse.builder()
                .id(appointment.getId())
                .propertyId(appointment.getPropertyId())
                .demandId(appointment.getDemandId())
                .buyerProfileId(appointment.getBuyerProfileId())
                .buyerName(buyerName)
                .buyerPhoneNumber(buyerPhone)
                .buyerAvatar(buyerAvatar)
                .sellerProfileId(appointment.getSellerProfileId())
                .sellerName(sellerName)
                .sellerPhoneNumber(sellerPhone)
                .sellerAvatar(sellerAvatar)
                .appointmentTime(appointment.getAppointmentTime())
                .status(appointment.getStatus())
                .notes(appointment.getNotes())
                .meetingLink(appointment.getMeetingLink())
                .meetingLocation(appointment.getMeetingLocation())
                .resultFeedback(appointment.getResultFeedback())
                .createdAt(appointment.getCreatedAt())
                .updatedAt(appointment.getUpdatedAt())
                .build();
    }
}
