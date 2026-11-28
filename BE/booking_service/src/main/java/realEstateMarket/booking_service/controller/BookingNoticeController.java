package realEstateMarket.booking_service.controller;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import realEstateMarket.booking_service.repository.BookingNoticeRepository;
import realEstateMarket.booking_service.client.BookingSession;
@RestController @RequestMapping("/api/booking-notifications") @CrossOrigin(originPatterns="*") @RequiredArgsConstructor
public class BookingNoticeController {
 private final BookingNoticeRepository notices;private final BookingSession sessions;
 private final realEstateMarket.booking_service.repository.AppointmentRepository appointments;
 private final realEstateMarket.booking_service.service.BookingInboxSync inbox;
 @GetMapping public Object list(@RequestHeader(value="Authorization",required=false)String token,@RequestParam(defaultValue="0")int page,@RequestParam(defaultValue="30")int size){
  String account=sessions.account(token);if(page<0||size<1||size>100)throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
  inbox.pending(account);
  var result=notices.findByAccountIdOrderByCreatedAtDesc(account,PageRequest.of(page,size));
  var bookings=new java.util.HashMap<String,realEstateMarket.booking_service.entity.Appointment>();
  appointments.findAllById(result.getContent().stream().map(n->n.getBookingId()).toList()).forEach(a->bookings.put(a.getId(),a));
  return result.map(n->{var booking=bookings.get(n.getBookingId());return java.util.Map.of(
   "id",n.getId(),"title",n.getTitle(),"message",n.getMessage(),"relatedId",n.getBookingId(),"type",n.getType(),
   "read",n.isRead(),"createdAt",n.getCreatedAt(),"bookingStatus",booking==null?"":booking.getStatus(),
   "canRespond",booking!=null&&"PENDING".equals(booking.getStatus())&&"APPOINTMENT_REQUEST".equals(n.getType()));});
 }
 @GetMapping("/unread-count") public Object unread(@RequestHeader(value="Authorization",required=false)String token){String account=sessions.account(token);inbox.pending(account);return java.util.Map.of("count",notices.countByAccountIdAndReadFalse(account));}
 @PatchMapping("/{id}/read") @Transactional public Object read(@PathVariable String id,@RequestHeader(value="Authorization",required=false)String token){var n=notices.findByIdAndAccountId(id,sessions.account(token)).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));n.setRead(true);return notices.save(n);}
 @PatchMapping("/read-all") @Transactional public Object readAll(@RequestHeader(value="Authorization",required=false)String token){return java.util.Map.of("updated",notices.markAllRead(sessions.account(token)));}
}
