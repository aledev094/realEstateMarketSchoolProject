package realEstateMarket.booking_service;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.PageRequest;
import org.springframework.web.server.ResponseStatusException;
import realEstateMarket.booking_service.client.*;
import realEstateMarket.booking_service.controller.*;
import realEstateMarket.booking_service.dto.request.*;
import realEstateMarket.booking_service.dto.response.*;
import realEstateMarket.booking_service.repository.*;
import realEstateMarket.booking_service.service.BookingService;
import java.time.LocalDateTime;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
@SpringBootTest @Transactional
class BookingLifecycleTests {
 @Autowired BookingService service;@Autowired AppointmentRepository appointments;@Autowired BookingNoticeRepository notices;
 @Autowired BookingController controller;@Autowired BookingNoticeController noticeController;
 @MockitoBean ProfileClient profiles;@MockitoBean BookingListingClient listings;@MockitoBean BookingSession sessions;
 @BeforeEach void setup(){
  for(String who:new String[]{"sender","owner","outsider"}){
   var profile=new UserProfileResponse();profile.setId(who+"-profile");profile.setAccountId(who);profile.setFullName(who);
   when(profiles.getProfileByAccountId(who)).thenReturn(profile);when(profiles.getProfileById(who+"-profile")).thenReturn(profile);
   when(sessions.account("Bearer "+who)).thenReturn(who);
  }
 }
 CreateBookingRequest request(boolean demand){
  var r=new CreateBookingRequest();r.setRequestId(UUID.randomUUID().toString());r.setSellerProfileId("owner-profile");r.setAppointmentTime(LocalDateTime.now().plusDays(2));
  if(demand)r.setDemandId("test-demand");else r.setPropertyId("test-property");return r;
 }
 UpdateBookingStatusRequest status(String value){var r=new UpdateBookingStatusRequest();r.setStatus(value);return r;}
 @Test void oldPendingRequestGetsExactlyOneOwnerNotice(){
  var old=realEstateMarket.booking_service.entity.Appointment.builder().buyerProfileId("sender-profile").sellerProfileId("owner-profile").demandId("old-demand").appointmentTime(LocalDateTime.now().plusDays(1)).status("PENDING").build();
  appointments.saveAndFlush(old);assertEquals(0,notices.count());
  noticeController.list("Bearer owner",0,30);noticeController.unread("Bearer owner");noticeController.list("Bearer owner",0,30);
  assertEquals(1,notices.count());assertEquals(1,notices.countByAccountIdAndReadFalse("owner"));
  assertEquals(0,notices.countByAccountIdAndReadFalse("sender"));
 }
 @Test void propertyRequestVisibleToBothAndAcceptanceNotifiesSenderOnce(){
  var request=request(false);var response=controller.createBooking(request,"Bearer sender","outsider-profile");
  var created=(BookingResponse)response.getBody();assertNotNull(created);assertEquals("sender-profile",created.getBuyerProfileId());
  assertEquals("PENDING",created.getStatus());assertEquals(1,notices.countByAccountIdAndReadFalse("owner"));assertEquals(0,notices.countByAccountIdAndReadFalse("sender"));
  assertEquals(created.getId(),service.getMyBookings("sender",null,null,null,PageRequest.of(0,10)).getContent().get(0).getId());
  assertEquals(created.getId(),service.getMyBookings("owner",null,null,null,PageRequest.of(0,10)).getContent().get(0).getId());
  assertEquals(created.getId(),service.createBooking(request,"sender",null).getId());assertEquals(1,appointments.count());assertEquals(1,notices.count());
  assertThrows(ResponseStatusException.class,()->service.updateBookingStatus(created.getId(),status("CONFIRMED"),"sender",null));
  assertThrows(ResponseStatusException.class,()->service.getBookingById(created.getId(),"outsider",null));
  service.updateBookingStatus(created.getId(),status("CONFIRMED"),"owner",null);
  assertEquals("CONFIRMED",service.getBookingById(created.getId(),"sender",null).getStatus());
  assertEquals("CONFIRMED",service.getBookingById(created.getId(),"owner",null).getStatus());
  assertEquals(1,notices.countByAccountIdAndReadFalse("sender"));assertEquals(2,notices.count());
  service.updateBookingStatus(created.getId(),status("CONFIRMED"),"owner",null);assertEquals(2,notices.count());
  assertThrows(ResponseStatusException.class,()->service.updateBookingStatus(created.getId(),status("REJECTED"),"owner",null));
  var ownerNotice=notices.findByAccountIdOrderByCreatedAtDesc("owner",PageRequest.of(0,10)).getContent().get(0);
  assertThrows(ResponseStatusException.class,()->noticeController.read(ownerNotice.getId(),"Bearer outsider"));
  noticeController.read(ownerNotice.getId(),"Bearer owner");assertEquals(0,notices.countByAccountIdAndReadFalse("owner"));
 }
 @Test void demandRequestCanBeRejectedAndTerminalStateCannotReopen(){
  var r=request(true);var created=service.createBooking(r,"sender",null);var reject=status("REJECTED");reject.setResultFeedback("Không phù hợp lịch");
  service.updateBookingStatus(created.getId(),reject,"owner",null);
  for(String who:new String[]{"sender","owner"}){var visible=service.getMyBookings(who,null,null,null,PageRequest.of(0,10)).getContent().get(0);assertEquals("REJECTED",visible.getStatus());assertEquals("test-demand",visible.getDemandId());assertEquals("Không phù hợp lịch",visible.getResultFeedback());}
  assertEquals(1,notices.countByAccountIdAndReadFalse("sender"));assertEquals(2,notices.count());
  service.updateBookingStatus(created.getId(),reject,"owner",null);assertEquals(2,notices.count());
  assertThrows(ResponseStatusException.class,()->service.updateBookingStatus(created.getId(),status("CONFIRMED"),"owner",null));
  assertThrows(ResponseStatusException.class,()->service.updateBookingStatus(created.getId(),status("REJECTED"),"outsider",null));
 }
 @Test void selfRequestInvalidStateAndUnavailableProfilesCannotCreateOrMutate(){
  var r=request(false);r.setSellerProfileId("sender-profile");assertThrows(RuntimeException.class,()->service.createBooking(r,"sender",null));assertEquals(0,appointments.count());
  var next=request(false);var created=service.createBooking(next,"sender",null);
  assertThrows(IllegalArgumentException.class,()->service.updateBookingStatus(created.getId(),status("UNKNOWN"),"owner",null));
  assertThrows(ResponseStatusException.class,()->service.updateBookingStatus(created.getId(),status("COMPLETED"),"sender",null));
  assertThrows(ResponseStatusException.class,()->service.getMyBookings("missing",null,null,null,PageRequest.of(0,10)));
  assertEquals("PENDING",appointments.findById(created.getId()).orElseThrow().getStatus());assertEquals(1,notices.count());
 }
}
