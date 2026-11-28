package realEstateMarket.booking_service.service;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.*;
import realEstateMarket.booking_service.client.ProfileClient;
import realEstateMarket.booking_service.entity.BookingNotice;
import realEstateMarket.booking_service.repository.*;
@Service @RequiredArgsConstructor public class BookingInboxSync {
 private final ProfileClient profiles;private final AppointmentRepository appointments;private final BookingNoticeRepository notices;
 // Repair only persisted incoming requests predating server notifications.
 // Lock the appointment and use a fresh read after the lock to avoid duplicate repairs.
 @Transactional(isolation=Isolation.READ_COMMITTED)
 public void pending(String accountId){
  var profile=profiles.getProfileByAccountId(accountId);
  if(profile==null||profile.getId()==null||!accountId.equals(profile.getAccountId()))throw new IllegalStateException("Không xác định được hồ sơ nhận thông báo.");
  for(var pending:appointments.findBySellerProfileIdAndStatus(profile.getId(),"PENDING")){
   var current=appointments.findForUpdate(pending.getId()).orElse(null);
   if(current!=null&&"PENDING".equals(current.getStatus())&&!notices.existsByAccountIdAndBookingIdAndType(accountId,current.getId(),"APPOINTMENT_REQUEST"))
    notices.save(BookingNotice.builder().accountId(accountId).bookingId(current.getId()).type("APPOINTMENT_REQUEST").title("Bạn có yêu cầu gặp mặt đang chờ")
     .message("Có yêu cầu hẹn gặp lúc "+current.getAppointmentTime()+" chưa phản hồi. Mở Cuộc hẹn để chấp nhận hoặc từ chối.")
     .createdAt(current.getCreatedAt()).read(false).build());
  }
 }
}
